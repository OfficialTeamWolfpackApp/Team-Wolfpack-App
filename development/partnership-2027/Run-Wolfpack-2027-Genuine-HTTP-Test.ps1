$ErrorActionPreference = 'Stop'
$project = 'demo-wolfpack-2027-rules'
$exitCode = 1
$oldProject = $env:GCLOUD_PROJECT
$oldGoogleProject = $env:GOOGLE_CLOUD_PROJECT
$oldHost = $env:FIREBASE_DATABASE_EMULATOR_HOST
$secureToken = $null
$ptr = [IntPtr]::Zero
$tokenSet = $false
Push-Location $PSScriptRoot
try {
    if ($env:WOLFPACK_STAGING_APP_CHECK_TOKEN) { throw 'A token is already set. Open a fresh PowerShell window.' }
    if ((node --version) -notmatch '^v24\.') { throw 'Node.js 24 is required.' }
    $firebase = Get-Command firebase.cmd -ErrorAction Stop
    foreach ($name in @('firebase-admin','firebase-functions','firebase','@firebase/rules-unit-testing')) {
        if (-not (Test-Path (Join-Path '..\node_modules' "$name\package.json"))) { throw "Missing local dependency: $name" }
    }
    $cfg = Get-Content firebase.rules-emulator.json -Raw | ConvertFrom-Json
    if ($cfg.database.rules -ne 'rtdb-rules-fixture.json' -or $cfg.emulators.database.host -ne '127.0.0.1' -or $cfg.emulators.database.port -ne 19012) { throw 'Unexpected emulator configuration' }
    foreach ($v in @($oldProject,$oldGoogleProject)) { if ($v -and $v -ne $project) { throw 'Different project environment detected. Stop.' } }
    if ($oldHost -and $oldHost -ne '127.0.0.1:19012') { throw 'Different emulator host detected. Stop.' }
    $listener = New-Object System.Net.Sockets.TcpListener -ArgumentList ([System.Net.IPAddress]::Loopback),19012
    try { $listener.Start() } finally { $listener.Stop() }
    Write-Host 'Use a freshly copied token from the staging App Check page. Never paste it into chat.'
    $secureToken = Read-Host 'Paste staging App Check token' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
    $env:WOLFPACK_STAGING_APP_CHECK_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    $tokenSet = $true
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $ptr = [IntPtr]::Zero
    $secureToken.Dispose(); $secureToken = $null
    Set-Clipboard -Value 'Team Wolfpack - Token copied for local verification'
    $env:GCLOUD_PROJECT = $project
    $env:GOOGLE_CLOUD_PROJECT = $project
    $env:FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:19012'
    & $firebase.Source emulators:exec --config firebase.rules-emulator.json --project $project --only database 'node genuine-http-emulator.test.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Genuine HTTP emulator test did not pass.' }
    Write-Host 'PASS: genuine staging token and isolated HTTP submission integration completed.' -ForegroundColor Green
    $exitCode = 0
} catch {
    Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red
} finally {
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
    if ($secureToken) { $secureToken.Dispose() }
    if ($tokenSet) { Remove-Item Env:\WOLFPACK_STAGING_APP_CHECK_TOKEN -ErrorAction SilentlyContinue }
    $env:GCLOUD_PROJECT = $oldProject
    $env:GOOGLE_CLOUD_PROJECT = $oldGoogleProject
    $env:FIREBASE_DATABASE_EMULATOR_HOST = $oldHost
    Pop-Location
}
exit $exitCode
