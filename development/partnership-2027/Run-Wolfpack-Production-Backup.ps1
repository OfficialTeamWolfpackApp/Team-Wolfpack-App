$ErrorActionPreference = 'Stop'
$project = 'team-wolfpack-app'
$exitCode = 1
$privateNames = @('WOLFPACK_BACKUP_ACCESS','WOLFPACK_BACKUP_PASSPHRASE','WOLFPACK_BACKUP_CONFIRM')
$setNames = @()
$first = $null
$second = $null
$p1 = [IntPtr]::Zero
$p2 = [IntPtr]::Zero
Push-Location $PSScriptRoot
try {
    foreach ($name in $privateNames) {
        if ([Environment]::GetEnvironmentVariable($name,'Process')) { throw 'Private backup environment already set; use fresh PowerShell.' }
    }
    if ($env:FIREBASE_DATABASE_EMULATOR_HOST -or $env:FIREBASE_AUTH_EMULATOR_HOST) { throw 'Emulator environment is configured. Open a fresh PowerShell window.' }
    if ((node --version) -notmatch '^v24\.') { throw 'Node.js 24 required for this reader.' }
    & node production-backup-crypto.test.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Backup encryption unit test failed.' }
    Write-Host 'READ ONLY: production RTDB data and rules will be downloaded once, encrypted locally and verified. No write/deploy. Download uses existing project quota.'
    $confirm = Read-Host 'Type team-wolfpack-app to explicitly confirm the production read-only backup'
    if ($confirm -cne $project) { throw 'Production read not confirmed.' }
    $first = Read-Host 'Choose a private backup passphrase (at least 16 characters; keep it safely)' -AsSecureString
    $second = Read-Host 'Repeat the backup passphrase' -AsSecureString
    $p1=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($first)
    $p2=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($second)
    $plain1=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p1)
    $plain2=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p2)
    if ($plain1.Length -lt 16 -or $plain1 -cne $plain2) { throw 'Passphrase mismatch or too short.' }
    [Environment]::SetEnvironmentVariable('WOLFPACK_BACKUP_PASSPHRASE',$plain1,'Process')
    $setNames += 'WOLFPACK_BACKUP_PASSPHRASE'
    $plain1=$null
    $plain2=$null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p1);$p1=[IntPtr]::Zero
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p2);$p2=[IntPtr]::Zero
    $first.Dispose();$first=$null;$second.Dispose();$second=$null
    $gcloud=Get-Command gcloud.cmd -ErrorAction Stop
    $identified=& $gcloud.Source projects describe $project --format='value(projectId)'
    if ($LASTEXITCODE -ne 0 -or $identified -ne $project) { throw 'Production project read access not confirmed.' }
    $access=& $gcloud.Source auth print-access-token --project=$project
    if ($LASTEXITCODE -ne 0 -or -not $access) { throw 'Google Cloud CLI credential unavailable.' }
    [Environment]::SetEnvironmentVariable('WOLFPACK_BACKUP_ACCESS',[string]$access,'Process')
    $setNames += 'WOLFPACK_BACKUP_ACCESS'
    $access=$null
    [Environment]::SetEnvironmentVariable('WOLFPACK_BACKUP_CONFIRM',$project,'Process')
    $setNames += 'WOLFPACK_BACKUP_CONFIRM'
    $destination=Join-Path $env:LOCALAPPDATA 'TeamWolfpackPrivateBackups'
    & node production-backup-read.mjs $destination
    if ($LASTEXITCODE -ne 0) { throw 'Read-only backup did not complete. Do not deploy or restore anything.' }
    Write-Host 'PASS: encrypted local RTDB backup verified. Keep passphrase separately; never upload backup to GitHub/chat.' -ForegroundColor Green
    $exitCode=0
} catch {
    Write-Host ('STOPPED: '+$_.Exception.Message) -ForegroundColor Red
} finally {
    $plain1=$null;$plain2=$null;$access=$null
    if ($p1 -ne [IntPtr]::Zero) {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p1)}
    if ($p2 -ne [IntPtr]::Zero) {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p2)}
    if ($first) {$first.Dispose()}
    if ($second) {$second.Dispose()}
    foreach ($name in $setNames) {[Environment]::SetEnvironmentVariable($name,$null,'Process')}
    Pop-Location
}
exit $exitCode
