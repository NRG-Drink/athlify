<#
.SYNOPSIS
Runs only the tests affected by uncommitted changes, frontend and backend in parallel.

.PARAMETER Base
Git ref to compare against. Defaults to HEAD (uncommitted changes only); use origin/develop for the whole branch.
#>
param([string]$Base = 'HEAD')

$root = Split-Path -Parent $PSScriptRoot
$changed = @(git -C $root diff --name-only $Base) + @(git -C $root ls-files --others --exclude-standard)
$frontend = $changed | Where-Object { $_ -like 'src/frontend/*' }
$backend = $changed | Where-Object { $_ -like 'src/backend/*' }

if (-not $frontend -and -not $backend) {
    Write-Host 'No frontend or backend changes; nothing to test.'
    return
}

$jobs = @()
if ($frontend) {
    $jobs += Start-Job -Name frontend -ScriptBlock {
        param($dir, $base)
        Set-Location $dir
        npx vitest run --changed $base --passWithNoTests 2>&1
        "EXITCODE=$LASTEXITCODE"
    } -ArgumentList (Join-Path $root 'src/frontend/athlify'), $Base
}
if ($backend) {
    $jobs += Start-Job -Name backend -ScriptBlock {
        param($dir)
        dotnet run --project $dir 2>&1
        "EXITCODE=$LASTEXITCODE"
    } -ArgumentList (Join-Path $root 'src/backend/Athlify.Api.Tests')
}

$failed = $false
foreach ($job in $jobs) {
    Write-Host "=== $($job.Name) ==="
    $output = @(Receive-Job $job -Wait)
    $output | Where-Object { $_ -notlike 'EXITCODE=*' } | Select-Object -Last 25
    if (($output | Select-Object -Last 1) -ne 'EXITCODE=0') { $failed = $true }
}
$jobs | Remove-Job
if ($failed) { exit 1 }
