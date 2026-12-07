$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw 'Java 21 or newer is required. Install a JDK and add java to PATH.'
}
if (-not (Get-Command mvn.cmd -ErrorAction SilentlyContinue)) {
    throw 'Apache Maven is required. Install Maven and add mvn.cmd to PATH.'
}

Set-Location (Join-Path $repoRoot 'backend')
& mvn.cmd spring-boot:run
exit $LASTEXITCODE
