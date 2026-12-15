const { openBucket } = require('../lib/tajweed-staging-pdfs');

const decoderErrors = new Map([
  ['token is not base64url', 'token_not_base64url'],
  ['token: unsupported format', 'token_format_unsupported'],
  ['token: malformed', 'token_payload_malformed'],
  ['new Bucket({ token }): token is required', 'token_missing'],
]);

function inputError(code) {
  return Object.assign(new TypeError('Invalid Blob credential input'), { code });
}

async function initializeBlob(input) {
  if (typeof input !== 'string') throw inputError('token_missing');
  let token = input.trim();
  if (token.startsWith('"') && token.endsWith('"') ||
      token.startsWith("'") && token.endsWith("'")) {
    token = token.slice(1, -1).trim();
  }
  if (!token) throw inputError('token_missing');
  if (/^(?:\$env:)?UPSTASH_BLOB_TOKEN\s*=/i.test(token)) throw inputError('token_assignment_pasted');
  if (/\s/.test(token)) throw inputError('token_contains_whitespace');
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(token)) throw inputError('token_not_base64url');
  return openBucket(token);
}

function describeInitializationError(error) {
  const exceptionType = error instanceof TypeError ? 'TypeError'
    : error instanceof SyntaxError ? 'SyntaxError' : 'Error';
  const inputCodes = ['token_missing', 'token_assignment_pasted', 'token_contains_whitespace', 'token_not_base64url'];
  let code = 'sdk_initialization_failed';
  if (inputCodes.includes(error?.code)) code = error.code;
  else if (error?.code === 'ERR_MODULE_NOT_FOUND' || error?.code === 'MODULE_NOT_FOUND') code = 'sdk_module_not_found';
  else if (exceptionType === 'SyntaxError') code = 'sdk_module_syntax_error';
  else if (exceptionType === 'TypeError') code = decoderErrors.get(error.message) ?? code;
  return { code, exceptionType, httpStatus: null };
}

if (require.main === module) {
  initializeBlob(process.env.UPSTASH_BLOB_TOKEN).then(() => {
    console.log(JSON.stringify({ phase: 'sdk_initialization', outcome: 'passed', node: process.version }));
  }, (error) => {
    console.log(JSON.stringify({
      phase: 'sdk_initialization', outcome: 'failed', node: process.version,
      ...describeInitializationError(error),
    }));
    process.exitCode = 1;
  });
}

module.exports = { initializeBlob, describeInitializationError };
