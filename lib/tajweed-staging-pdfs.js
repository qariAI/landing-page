const samplePaths = Object.freeze({
  guide: 'tajweed-staging/samples/tajweed-guide-sample.pdf',
  planner: 'tajweed-staging/samples/tajweed-planner-sample.pdf',
});
const releasePaths = Object.freeze({
  guide: 'tajweed-release/qariai-tajweed-checklist.pdf',
  planner: 'tajweed-release/qariai-7-day-challenge.pdf',
});
const pdfByteLimit = 4_000_000;

async function openBucket(token) {
  const { Bucket } = await import('@upstash/blob');
  return new Bucket({ token, enableTelemetry: false, retry: false });
}

async function readStagingPdf(bucket, file, paths = samplePaths) {
  const blob = await bucket.get(paths[file]);
  if (!blob?.body || typeof blob.body.getReader !== 'function') {
    throw Object.assign(new Error('Unexpected Blob download record'), { code: 'invalid_sdk_response' });
  }
  const invalidSample = () => Object.assign(new Error('Invalid private PDF'), { code: 'invalid_sample_object' });
  if (blob.url || blob.versionedUrl || !Number.isSafeInteger(blob.size) ||
      blob.size > pdfByteLimit || !/^application\/pdf(?:;|$)/i.test(blob.contentType || '')) {
    await blob.body.cancel();
    throw invalidSample();
  }

  const reader = blob.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > pdfByteLimit) throw invalidSample();
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
  if (length !== blob.size) throw invalidSample();
  return Buffer.concat(chunks, length);
}

module.exports = { openBucket, readStagingPdf, samplePaths, releasePaths };
