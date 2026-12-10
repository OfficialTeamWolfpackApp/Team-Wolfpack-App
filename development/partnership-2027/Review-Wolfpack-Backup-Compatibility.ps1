$ErrorActionPreference='Stop'
$secret=$null
$ptr=[IntPtr]::Zero
$setSecret=$false
$exitCode=1
Push-Location $PSScriptRoot
try {
    if ($env:WOLFPACK_BACKUP_REVIEW_PASSPHRASE) {throw 'Private environment already set; use fresh shell.'}
    $folder=Join-Path $env:LOCALAPPDATA 'TeamWolfpackPrivateBackups'
    $backup=Get-ChildItem -LiteralPath $folder -Filter 'wolfpack-production-rtdb-*.encrypted.json' -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $backup) {throw 'No encrypted backup found.'}
    Write-Host ('Reviewing latest encrypted backup locally: '+$backup.Name)
    $secret=Read-Host 'Enter your existing private backup passphrase' -AsSecureString
    $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    [Environment]::SetEnvironmentVariable('WOLFPACK_BACKUP_REVIEW_PASSPHRASE',[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr),'Process')
    $setSecret=$true
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr);$ptr=[IntPtr]::Zero
    $secret.Dispose();$secret=$null
    & node review-existing-badge-paths.mjs $backup.FullName
    if ($LASTEXITCODE -ne 0) {throw 'Offline compatibility review did not pass.'}
    $exitCode=0
} catch {Write-Host ('STOPPED: '+$_.Exception.Message) -ForegroundColor Red}
finally {
    if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)}
    if($secret){$secret.Dispose()}
    if($setSecret){Remove-Item Env:\WOLFPACK_BACKUP_REVIEW_PASSPHRASE -ErrorAction SilentlyContinue}
    Pop-Location
}
exit $exitCode
