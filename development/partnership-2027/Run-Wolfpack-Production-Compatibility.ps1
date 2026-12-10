$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$secret = $null
$ptr = [IntPtr]::Zero
$plain = $null
$exitCode = 1
try {
    & node production-compatibility.test.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Offline fixture test failed.' }
    $dir = Join-Path $env:LOCALAPPDATA 'TeamWolfpackPrivateBackups'
    $file = Get-ChildItem -LiteralPath $dir -Filter 'wolfpack-production-rtdb-*.encrypted.json' -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $file) { throw 'No encrypted backup found.' }
    Write-Host ('Offline snapshot: ' + $file.Name)
    $secret = Read-Host 'Enter the existing private backup passphrase' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    $oldEncoding = $OutputEncoding
    try {
        $OutputEncoding = New-Object System.Text.UTF8Encoding -ArgumentList $false
        $plain | & node production-compatibility-read.mjs $file.FullName
        if ($LASTEXITCODE -ne 0) { throw 'Offline verification did not pass.' }
    } finally { $OutputEncoding = $oldEncoding }
    $exitCode = 0
} catch { Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red }
finally {
    $plain = $null
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
    if ($secret) { $secret.Dispose() }
    Pop-Location
}
exit $exitCode
