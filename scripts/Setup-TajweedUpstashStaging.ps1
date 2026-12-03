#Requires -Version 7.0
param([switch]$UploadSamples, [switch]$BlobInitOnly)

$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$manifest = Join-Path $repo 'node_modules/@upstash/blob/package.json'
$expectedVersion = (Get-Content (Join-Path $repo 'package.json') -Raw | ConvertFrom-Json).dependencies.'@upstash/blob'
if (-not (Test-Path -LiteralPath $manifest) -or
    (Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).version -ne $expectedVersion) {
    throw 'Run npm ci --ignore-scripts from the landing-page directory before entering credentials.'
}
$nodeVersion = & node --version
if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 20) {
    throw 'Node.js 20 or later is required before entering credentials.'
}

if ($BlobInitOnly -and $UploadSamples) { throw 'Choose Blob initialization or sample upload.' }
$names = if ($BlobInitOnly) { 'UPSTASH_BLOB_TOKEN' } else { 'UPSTASH_REDIS_REST_TOKEN', 'UPSTASH_BLOB_TOKEN' }
$previous = @{}
$nodeDebug = [Environment]::GetEnvironmentVariable('NODE_DEBUG', 'Process')
$nodeDebugNative = [Environment]::GetEnvironmentVariable('NODE_DEBUG_NATIVE', 'Process')
try {
    [Environment]::SetEnvironmentVariable('NODE_DEBUG', $null, 'Process')
    [Environment]::SetEnvironmentVariable('NODE_DEBUG_NATIVE', $null, 'Process')
    foreach ($name in $names) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        $masked = Read-Host "Enter $name for the QariAI staging resource" -AsSecureString
        try {
            if ($masked.Length -eq 0) { throw 'A staging token is required.' }
            [Environment]::SetEnvironmentVariable($name, [Net.NetworkCredential]::new('', $masked).Password, 'Process')
        } finally { $masked.Dispose() }
    }

    $script = if ($BlobInitOnly) { 'check-tajweed-blob-init.js' } else { 'check-tajweed-upstash.js' }
    $arguments = @((Join-Path $PSScriptRoot $script))
    if ($UploadSamples) { $arguments += '--upload-samples' }
    & node @arguments
    $result = $LASTEXITCODE
} finally {
    foreach ($name in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process')
    }
    [Environment]::SetEnvironmentVariable('NODE_DEBUG', $nodeDebug, 'Process')
    [Environment]::SetEnvironmentVariable('NODE_DEBUG_NATIVE', $nodeDebugNative, 'Process')
}
exit $result
