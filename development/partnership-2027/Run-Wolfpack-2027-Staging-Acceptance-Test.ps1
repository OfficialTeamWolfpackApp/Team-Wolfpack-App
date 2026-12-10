$ErrorActionPreference = 'Stop'
$project = 'demo-wolfpack-2027-rules'
$exitCode = 1
$oldProject = $env:GCLOUD_PROJECT
$oldGoogleProject = $env:GOOGLE_CLOUD_PROJECT
$oldHost = $env:FIREBASE_DATABASE_EMULATOR_HOST
$secureToken = $null
$ptr = [IntPtr]::Zero
$secretNames = @("WOLFPACK_TEST_ADMIN_BUNDLE","WOLFPACK_TEST_OWNER_BUNDLE","WOLFPACK_TEST_GOOGLE_ACCESS")
$setNames = @()
Push-Location $PSScriptRoot
try {
    foreach ($name in $secretNames) { if ([Environment]::GetEnvironmentVariable($name,'Process')) { throw 'A private credential is already set. Open a fresh PowerShell session.' } }
    if ($env:FIREBASE_AUTH_EMULATOR_HOST) { throw 'Auth emulator is configured; use a fresh PowerShell session.' }
    if ((node --version) -notmatch '^v24\.') { throw 'Node.js 24 is required.' }
    $firebase = Get-Command firebase.cmd -ErrorAction Stop
    foreach ($name in @('firebase-admin','firebase-functions','firebase','@firebase/rules-unit-testing')) {
        if (-not (Test-Path (Join-Path '..\node_modules' "$name\package.json"))) { throw "Missing local dependency: $name" }
    }
    $cfg = Get-Content firebase.api-only-emulator.json -Raw | ConvertFrom-Json
    if ($cfg.database.rules -ne 'rtdb-api-only-fixture.json' -or $cfg.emulators.database.host -ne '127.0.0.1' -or $cfg.emulators.database.port -ne 19012) { throw 'Unexpected emulator configuration' }
    foreach ($v in @($oldProject,$oldGoogleProject)) { if ($v -and $v -ne $project) { throw 'Different project environment detected. Stop.' } }
    if ($oldHost -and $oldHost -ne '127.0.0.1:19012') { throw 'Different emulator host detected. Stop.' }
    $listener = New-Object System.Net.Sockets.TcpListener -ArgumentList ([System.Net.IPAddress]::Loopback),19012
    try { $listener.Start() } finally { $listener.Stop() }
    $gcloud = Get-Command gcloud.cmd -ErrorAction Stop
    $staging = 'team-wolfpack-2027-staging'
    $identified = & $gcloud.Source projects describe $staging --format='value(projectId)'
    if ($LASTEXITCODE -ne 0 -or $identified -ne $staging) { throw 'Staging project access required.' }
    $access = & $gcloud.Source auth print-access-token --project=$staging
    if ($LASTEXITCODE -ne 0 -or -not $access) { throw 'Google Cloud CLI credential unavailable.' }
    [Environment]::SetEnvironmentVariable('WOLFPACK_TEST_GOOGLE_ACCESS', [string]$access, 'Process')
    $setNames += 'WOLFPACK_TEST_GOOGLE_ACCESS'
    $access = $null
    Write-Host 'Use two freshly generated private bundles from the staging identity test page. Never paste into chat.'
    foreach ($entry in @(@('WOLFPACK_TEST_ADMIN_BUNDLE','Paste ADMIN test account bundle'),@('WOLFPACK_TEST_OWNER_BUNDLE','Paste DIFFERENT OWNER test account bundle'))) {
        $secureToken = Read-Host $entry[1] -AsSecureString
        $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
        [Environment]::SetEnvironmentVariable($entry[0], [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr), 'Process')
        $setNames += $entry[0]
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $ptr = [IntPtr]::Zero
        $secureToken.Dispose(); $secureToken = $null
        Set-Clipboard -Value 'Team Wolfpack staging private bundle cleared'
    }
    $env:GCLOUD_PROJECT = $project
    $env:GOOGLE_CLOUD_PROJECT = $project
    $env:FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:19012'
    & $firebase.Source emulators:exec --config firebase.api-only-emulator.json --project $project --only database 'node staging-acceptance-genuine.test.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Genuine staging acceptance test did not pass.' }
    Write-Host 'PASS: Phase 14.7 genuine staging identity and isolated workflow acceptance completed.' -ForegroundColor Green
    $exitCode = 0
} catch {
    Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red
} finally {
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
    if ($secureToken) { $secureToken.Dispose() }
    foreach ($name in $setNames) { [Environment]::SetEnvironmentVariable($name, $null, 'Process') }
    $env:GCLOUD_PROJECT = $oldProject
    $env:GOOGLE_CLOUD_PROJECT = $oldGoogleProject
    $env:FIREBASE_DATABASE_EMULATOR_HOST = $oldHost
    Pop-Location
}
exit $exitCode
