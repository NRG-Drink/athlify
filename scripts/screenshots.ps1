#!/usr/bin/env pwsh
# Regenerates the screenshots of the help site from the help profile of the seed tool on a throwaway Compose stack.
# Needs Docker and the .NET SDK. Writes to help/src/assets/screenshots/.
# With names from src/e2e/screenshots/shots.ts it captures only those images.
param([Parameter(ValueFromRemainingArguments)] [string[]] $OnlyImages)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true

# The demo day of src/e2e/screenshots/demo.ts and the base of the random demo data.
$referenceDate = '2026-06-15'
$randomSeed = 354

$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

# One Compose project per checkout, apart from the developer's own stack and the end-to-end tests.
$hash = [System.Security.Cryptography.SHA256]::HashData([System.Text.Encoding]::UTF8.GetBytes($root))
$project = "athlify-screenshots-$([Convert]::ToHexString($hash, 0, 4).ToLowerInvariant())"

function New-Secret([int] $bytes) {
    [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes($bytes)).ToLowerInvariant()
}

$env:POSTGRES_PASSWORD = New-Secret 24
$env:JWT_SIGNING_KEY = New-Secret 32
# Without a key the settings page shows a warning instead of the Wahoo form.
$env:WAHOO_ENCRYPTION_KEY = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
foreach ($name in 'POSTGRES_DB', 'POSTGRES_USER', 'TRUST_FORWARDED_HEADERS') {
    Remove-Item "env:$name" -ErrorAction Ignore
}

# An empty environment file keeps the developer's .env out of the run.
$emptyEnvironment = New-TemporaryFile

function Invoke-Compose {
    docker compose --project-name $project --env-file $emptyEnvironment `
        --file compose.yaml --file compose.e2e.yaml --file compose.screenshots.yaml @args
}

function Invoke-Playwright([string] $playwrightProject) {
    Invoke-Compose run --rm --no-TTY --env E2E_SETUP_TOKEN="$token" e2e `
        --config playwright.screenshots.config.ts --project $playwrightProject @args
}

try {
    Invoke-Compose down --volumes --remove-orphans
    Invoke-Compose build
    Invoke-Compose up --detach --wait app

    $token = Invoke-Compose logs --no-color --no-log-prefix app |
        Select-String 'first Administrator: ([A-Za-z0-9_-]{43}) The token' |
        Select-Object -Last 1 |
        ForEach-Object { $_.Matches[0].Groups[1].Value }
    if (-not $token) { throw 'No setup token in the application log.' }

    Invoke-Playwright account

    $databasePort = ((Invoke-Compose port db 5432) -split ':')[-1]
    dotnet run --project src/backend/Athlify.Seed -- seed help `
        --user alex --seed $randomSeed --reference-date $referenceDate `
        --connection "Host=127.0.0.1;Port=$databasePort;Database=athlify;Username=athlify;Password=$env:POSTGRES_PASSWORD"

    if ($OnlyImages) { Invoke-Playwright capture --grep " ($($OnlyImages -join '|'))$" }
    else { Invoke-Playwright capture }
}
finally {
    Invoke-Compose down --volumes --remove-orphans
    Remove-Item $emptyEnvironment
}
