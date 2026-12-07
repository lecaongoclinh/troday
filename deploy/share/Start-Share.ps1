param(
    [ValidateRange(1024, 65535)][int]$Port = 8088,
    [ValidateRange(1, 65535)][int]$ApiPort = 8081,
    [ValidateRange(1024, 65535)][int]$AgentPort = 4048,
    [switch]$NoBuild
)
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$cachePath = Join-Path $repoRoot '.cache/share'
$toolsPath = Join-Path $cachePath 'tools'
$hashProvider = [System.Security.Cryptography.SHA256]::Create()
$workspaceHash = [BitConverter]::ToString($hashProvider.ComputeHash([Text.Encoding]::UTF8.GetBytes($repoRoot.ToLowerInvariant()))).Replace('-', '').Substring(0, 12).ToLowerInvariant()
$hashProvider.Dispose()
# Native Nginx command-line paths must be ASCII on Windows.
$runtimePath = Join-Path ([IO.Path]::GetTempPath()) "troday-share-$workspaceHash"
if ($runtimePath -match '[^\x00-\x7F]') { throw 'Nginx needs an ASCII Windows TEMP directory.' }
$servedPath = Join-Path $runtimePath 'html'
$distPath = Join-Path $cachePath 'mobile-dist'
$statePath = Join-Path $cachePath 'state.json'
$nginxVersion = '1.31.10'
$nginxSource = Join-Path $toolsPath "nginx-$nginxVersion/nginx.exe"
$nginxExe = Join-Path $runtimePath 'nginx.exe'
$ngrokExe = Join-Path $toolsPath 'ngrok/ngrok.exe'
$ngrokConfig = Join-Path $env:LOCALAPPDATA 'ngrok/ngrok.yml'
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Run-Native([string]$File, [string[]]$Arguments) {
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $File (exit $LASTEXITCODE)" }
}
function Write-Utf8([string]$File, [string]$Text) {
    [System.IO.File]::WriteAllText($File, $Text, $utf8)
}
function Write-State($State) {
    Write-Utf8 $statePath ($State | ConvertTo-Json)
}

if ($Port -eq $ApiPort -or $Port -eq $AgentPort -or $ApiPort -eq $AgentPort) { throw 'App, backend and agent ports must be different.' }
New-Item -ItemType Directory -Path (Join-Path $cachePath 'downloads'), (Join-Path $runtimePath 'logs'), (Join-Path $runtimePath 'temp'), $servedPath, $toolsPath -Force | Out-Null
$probe = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$ApiPort/api/v1/posts?pageSize=1" -TimeoutSec 8
if ($probe.StatusCode -ne 200) { throw "Start the existing backend on port $ApiPort first." }
if (!(Test-Path -LiteralPath $ngrokConfig)) { throw 'Configure your ngrok account first; see the Share app section in README.md.' }

if (!(Test-Path -LiteralPath $nginxSource)) {
    $archive = Join-Path $cachePath 'downloads/nginx.zip'
    Run-Native 'curl.exe' @('--fail', '--location', '--silent', '--show-error', '--max-time', '60', "https://nginx.org/download/nginx-$nginxVersion.zip", '--output', $archive)
    Expand-Archive -LiteralPath $archive -DestinationPath $toolsPath -Force
}
if (!(Test-Path -LiteralPath $ngrokExe)) {
    $archive = Join-Path $cachePath 'downloads/ngrok.zip'
    Run-Native 'curl.exe' @('--fail', '--location', '--silent', '--show-error', '--max-time', '60', 'https://bin.ngrok.com/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip', '--output', $archive)
    Expand-Archive -LiteralPath $archive -DestinationPath (Join-Path $toolsPath 'ngrok') -Force
}
$signature = Get-AuthenticodeSignature -LiteralPath $ngrokExe
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'ngrok') { throw 'The ngrok executable does not have a valid ngrok signature.' }
Run-Native $ngrokExe @('config', 'check', '--config', $ngrokConfig)
if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules/qrcode'))) {
    Run-Native 'npm.cmd' @('--prefix', $PSScriptRoot, 'ci', '--no-audit', '--no-fund')
}

if (!$NoBuild) {
    $previousApiUrl = $env:EXPO_PUBLIC_API_BASE_URL
    try {
        $env:EXPO_PUBLIC_API_BASE_URL = '/api/v1'
        Run-Native 'npm.cmd' @('--prefix', (Join-Path $repoRoot 'FE_Mobile'), 'run', 'build:web', '--', '--output-dir', $distPath)
    } finally { $env:EXPO_PUBLIC_API_BASE_URL = $previousApiUrl }
}
if (!(Test-Path -LiteralPath (Join-Path $distPath 'index.html'))) { throw 'The shared web export is missing. Run without -NoBuild.' }
if (Test-Path -LiteralPath $statePath) { & (Join-Path $PSScriptRoot 'Stop-Share.ps1') }
Copy-Item -LiteralPath $nginxSource -Destination $nginxExe -Force
Get-ChildItem -LiteralPath $distPath | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $servedPath -Recurse -Force }

$prefix = $runtimePath.Replace('\', '/') + '/'
Copy-Item -LiteralPath (Join-Path $toolsPath "nginx-$nginxVersion/conf/mime.types") -Destination (Join-Path $runtimePath 'mime.types')
$template = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'nginx.conf.template') -Raw
function Write-NginxConfig([string]$PublicOrigin) {
    $entry = if ($PublicOrigin) { '"' + $PublicOrigin + '" 1;' } else { '# Tunnel origin will be added after ngrok starts.' }
    $config = $template.Replace('__PORT__', [string]$Port).Replace('__API_PORT__', [string]$ApiPort).Replace('__APP_ROOT__', $servedPath.Replace('\', '/')).Replace('__PUBLIC_ORIGIN_ENTRY__', $entry)
    Write-Utf8 (Join-Path $runtimePath 'nginx.conf') $config
    Run-Native $nginxExe @('-p', $prefix, '-c', 'nginx.conf', '-t')
}
Write-NginxConfig ''
$nginx = Start-Process -FilePath $nginxExe -ArgumentList @('-p', ('"' + $prefix + '"'), '-c', 'nginx.conf') -WorkingDirectory $runtimePath -WindowStyle Hidden -PassThru
$state = [ordered]@{ nginxPid = $nginx.Id; nginxExe = $nginxExe; nginxStartedAt = $nginx.StartTime.ToUniversalTime().ToString('o'); prefix = $prefix; ngrokPid = $null; ngrokExe = $ngrokExe; ngrokStartedAt = $null; publicUrl = $null }
Write-State $state
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try { $null = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/v1/posts?pageSize=1" -TimeoutSec 2; break }
    catch { if ($attempt -eq 19) { throw "Nginx could not reach the backend. Check $runtimePath/logs/error.log." }; Start-Sleep -Milliseconds 200 }
}

$versionMatch = [regex]::Match((Get-Content -LiteralPath $ngrokConfig -Raw), '(?m)^version:\s*["'']?(\d+)')
$override = if ($versionMatch.Groups[1].Value -eq '3') { "version: `"3`"`nagent:`n  web_addr: 127.0.0.1:$AgentPort`n" } else { "version: `"2`"`nweb_addr: 127.0.0.1:$AgentPort`n" }
$overridePath = Join-Path $cachePath 'agent-local.yml'
Write-Utf8 $overridePath $override
$agent = Start-Process -FilePath $ngrokExe -ArgumentList @('http', "http://127.0.0.1:$Port", ('--config="' + $ngrokConfig + '"'), ('--config="' + $overridePath + '"'), '--log=stdout', '--log-format=json', '--inspect=false') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $cachePath 'ngrok.stdout.log') -RedirectStandardError (Join-Path $cachePath 'ngrok.stderr.log')
$state.ngrokPid = $agent.Id
$state.ngrokStartedAt = $agent.StartTime.ToUniversalTime().ToString('o')
Write-State $state
$publicUrl = $null
for ($attempt = 0; $attempt -lt 60; $attempt++) {
    $agent.Refresh()
    if ($agent.HasExited) { throw 'ngrok exited. Check .cache/share/ngrok.stderr.log and .cache/share/ngrok.stdout.log.' }
    try {
        $tunnels = Invoke-RestMethod -Uri "http://127.0.0.1:$AgentPort/api/tunnels" -TimeoutSec 2
        $publicUrl = $tunnels.tunnels | Where-Object { $_.proto -eq 'https' -and $_.config.addr -match ":$Port/?$" } | Select-Object -First 1 -ExpandProperty public_url
        if ($publicUrl) { break }
    } catch { }
    Start-Sleep -Milliseconds 500
}
if (!$publicUrl) { throw 'ngrok did not provide an HTTPS URL. Check .cache/share/ngrok.stdout.log.' }
$address = [Uri]$publicUrl
if ($address.Scheme -ne 'https' -or $address.UserInfo -or $address.Host -notmatch '^[a-zA-Z0-9.-]+$') { throw 'Unexpected ngrok public URL.' }
Write-NginxConfig $address.GetLeftPart([UriPartial]::Authority)
Run-Native $nginxExe @('-p', $prefix, '-c', 'nginx.conf', '-s', 'reload')
# Reload is asynchronous: wait until the new worker accepts the tunnel origin.
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try {
        $null = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/v1/posts?pageSize=1" -Headers @{ Origin = $publicUrl } -TimeoutSec 3
        break
    } catch { if ($attempt -eq 19) { throw }; Start-Sleep -Milliseconds 200 }
}
for ($attempt = 0; $attempt -lt 3; $attempt++) {
    try {
        $publicProbe = Invoke-WebRequest -UseBasicParsing -Uri ($publicUrl + '/api/v1/posts?pageSize=1') -Headers @{ 'ngrok-skip-browser-warning' = '1'; Origin = $publicUrl } -TimeoutSec 15
        if ($publicProbe.StatusCode -ne 200) { throw 'Public API verification failed.' }
        break
    } catch { if ($attempt -eq 2) { throw }; Start-Sleep -Milliseconds 500 }
}
Run-Native 'node.exe' @((Join-Path $PSScriptRoot 'qr.cjs'), $publicUrl, $cachePath)
$state.publicUrl = $publicUrl
Write-State $state
Write-Output 'Sharing is running in the background. Keep this computer and backend on.'
Write-Output 'Open .cache/share/share.html to show the QR. Stop with: npm run share:stop'
