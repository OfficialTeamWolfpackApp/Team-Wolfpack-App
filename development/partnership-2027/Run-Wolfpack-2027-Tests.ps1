$ErrorActionPreference = 'Stop'
$project = 'demo-wolfpack-2027-rules'
$log = Join-Path $PSScriptRoot ('Wolfpack-Test-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
$exitCode = 1
$oldProject = $env:GCLOUD_PROJECT
$oldGoogleProject = $env:GOOGLE_CLOUD_PROJECT
$oldHost = $env:FIREBASE_DATABASE_EMULATOR_HOST
Push-Location $PSScriptRoot
Start-Transcript -Path $log
try {
    if ((node --version) -notmatch '^v24\.') { throw 'Node.js 24 is required.' }
    $firebase = Get-Command firebase.cmd -ErrorAction SilentlyContinue
    if (-not $firebase) { $firebase = Get-Command firebase -ErrorAction Stop }
    if (-not (Test-Path '..\node_modules\@firebase\rules-unit-testing\package.json')) {
        throw 'Extract this folder directly inside your existing functions folder, with installed dependencies.'
    }
    if (-not (Test-Path '..\node_modules\firebase\package.json')) {
        throw 'The Firebase JS SDK is missing from the existing functions node_modules.'
    }
    Get-Content firebase.rules-emulator.json -Raw | ConvertFrom-Json | ForEach-Object {
        if ($_.database.rules -ne 'rtdb-rules-fixture.json' -or $_.emulators.database.host -ne '127.0.0.1' -or $_.emulators.database.port -ne 19012) {
            throw 'Unexpected emulator configuration; stopping.'
        }
    }
    foreach ($value in @($oldProject, $oldGoogleProject)) {
        if ($value -and $value -ne $project) { throw 'A different project is set in the environment. Use a fresh PowerShell session.' }
    }
    if ($oldHost -and $oldHost -ne '127.0.0.1:19012') { throw 'A different emulator host is set. Use a fresh PowerShell session.' }
    $listener = New-Object System.Net.Sockets.TcpListener -ArgumentList ([System.Net.IPAddress]::Loopback),19012
    try { $listener.Start() } finally { $listener.Stop() }
    foreach ($test in @('submission-handler.test.mjs','staging-guard.test.mjs','adapter.mock.test.mjs')) {
        & node $test
        if ($LASTEXITCODE -ne 0) { throw "Failed: $test" }
    }
    $env:GCLOUD_PROJECT = $project
    $env:GOOGLE_CLOUD_PROJECT = $project
    $env:FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:19012'
    & $firebase.Source emulators:exec --config firebase.rules-emulator.json --project $project --only database 'node rules-emulator.test.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'The database emulator test did not pass.' }
    & $firebase.Source emulators:exec --config firebase.rules-emulator.json --project $project --only database 'node persistence-emulator.test.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'The database persistence integration test did not pass.' }
    & $firebase.Source emulators:exec --config firebase.rules-emulator.json --project $project --only database 'node http-emulator.test.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'The loopback HTTP integration test did not pass.' }
    Write-Host 'PASS: all local, isolated database rules, persistence and HTTP integration tests completed.' -ForegroundColor Green
    $exitCode = 0
} catch {
    Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red
} finally {
    $env:GCLOUD_PROJECT = $oldProject
    $env:GOOGLE_CLOUD_PROJECT = $oldGoogleProject
    $env:FIREBASE_DATABASE_EMULATOR_HOST = $oldHost
    Write-Host "Test report: $log"
    Stop-Transcript
    Pop-Location
}
exit $exitCode
