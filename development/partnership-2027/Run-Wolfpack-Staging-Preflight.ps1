# Read-only staging inventory. Never deploys, changes billing, creates resources or modifies IAM.
$ErrorActionPreference = 'Stop'
$project = 'team-wolfpack-2027-staging'
$expectedNumber = '201454842724'
try {
    $gcloud = Get-Command gcloud.cmd -ErrorAction Stop
    $firebase = Get-Command firebase.cmd -ErrorAction Stop
    $info = & $gcloud.Source projects describe $project --format='json(projectId,projectNumber,lifecycleState)'
    if ($LASTEXITCODE -ne 0) { throw 'Unable to verify staging project.' }
    $p = ($info -join "`n") | ConvertFrom-Json
    if ($p.projectId -cne $project -or [string]$p.projectNumber -cne $expectedNumber -or $p.lifecycleState -ne 'ACTIVE') { throw 'Unexpected staging project identity or state.' }
    Write-Host ('PASS: staging project identity verified: ' + $p.projectId)
    $billing = & $gcloud.Source billing projects describe $project --format='value(billingEnabled)'
    if ($LASTEXITCODE -ne 0) { Write-Host 'Billing status unavailable; do not infer a billing plan.' }
    else { Write-Host ('Staging billing enabled: ' + ($billing -join ' ')) }
    Write-Host 'Staging Realtime Database instance inventory (not database records):'
    & $firebase.Source database:instances:list --project $project --non-interactive
    if ($LASTEXITCODE -ne 0) { Write-Host 'Database inventory unavailable; inspect the staging console before proceeding.' }
    Write-Host 'READ ONLY: no deploy, database writes, permission changes or billing changes. No production project queried.'
} catch {
    Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
