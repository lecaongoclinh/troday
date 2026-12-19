$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$cachePath = Join-Path $repoRoot '.cache/share'
$statePath = Join-Path $cachePath 'state.json'
if (!(Test-Path -LiteralPath $statePath)) {
    Write-Output 'No Troday share session is recorded.'
    return
}
$state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json

function Get-OwnedProcess($processId, $executable, $startedAt) {
    if (!$processId -or !$executable -or !$startedAt) { return $null }
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($process -and $process.Path -eq $executable -and $process.StartTime.ToUniversalTime().ToString('o') -eq $startedAt) {
        return $process
    }
    return $null
}

$agent = Get-OwnedProcess $state.ngrokPid $state.ngrokExe $state.ngrokStartedAt
if ($agent) { Stop-Process -Id $agent.Id }
$server = Get-OwnedProcess $state.nginxPid $state.nginxExe $state.nginxStartedAt
if ($server) {
    $hashProvider = [System.Security.Cryptography.SHA256]::Create()
    $workspaceHash = [BitConverter]::ToString($hashProvider.ComputeHash([Text.Encoding]::UTF8.GetBytes($repoRoot.ToLowerInvariant()))).Replace('-', '').Substring(0, 12).ToLowerInvariant()
    $hashProvider.Dispose()
    $expectedPrefix = (Join-Path ([IO.Path]::GetTempPath()) "troday-share-$workspaceHash").Replace('\', '/') + '/'
    if ($state.prefix -ne $expectedPrefix) { throw 'Unexpected Nginx prefix; refusing to stop another instance.' }
    # A minimal signal config also works if a previous reload config was invalid.
    $signalConfig = Join-Path $expectedPrefix 'stop.conf'
    [System.IO.File]::WriteAllText($signalConfig, 'pid logs/nginx.pid; events { worker_connections 512; }', [Text.Encoding]::ASCII)
    & $state.nginxExe -p $expectedPrefix -c stop.conf -s quit
    if ($LASTEXITCODE -ne 0) { throw 'Nginx did not accept graceful shutdown.' }
    if (!$server.WaitForExit(30000)) { throw 'Nginx is still closing connections after 30 seconds. Wait a moment, then run npm run share again.' }
}
Remove-Item -LiteralPath $statePath
Write-Output 'Stopped the Troday tunnel and its Nginx instance. Backend and MySQL are unchanged.'
