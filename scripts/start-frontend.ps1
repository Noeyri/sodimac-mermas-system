$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 20.19+ or 22.12+ is required. Install Node.js and add node to PATH.'
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw 'npm is required. Install Node.js with npm and add npm.cmd to PATH.'
}

$frontendPath = Join-Path $repoRoot 'frontend'
Set-Location $frontendPath
if (-not (Test-Path (Join-Path $frontendPath 'node_modules'))) {
    & npm.cmd ci
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
& npm.cmd run dev
exit $LASTEXITCODE
