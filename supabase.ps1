$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocol]::Tls12
Set-Location "C:\dev\secret_santa"
if (-not (Test-Path ".env.local") -or -not (Test-Path "supabase.sql")) {
  Write-Host "Run setup.ps1 first." -ForegroundColor Red; exit
}
$envPath = Join-Path $PWD ".env.local"
$lines = [IO.File]::ReadAllLines($envPath)
if (($lines -match '^SUPABASE_URL=https') -and ($lines -match '^SUPABASE_KEY=.+')) {
  Write-Host "Supabase is already set up. Nothing to do." -ForegroundColor Yellow; exit
}

$token = (Read-Host "Paste your Supabase access token").Trim()
$head = @{ Authorization = "Bearer $token" }
$api = "https://api.supabase.com/v1"
function Get-Api($path) { Invoke-RestMethod "$api$path" -Headers $head }
function Send-Api($path, $body) {
  Invoke-RestMethod "$api$path" -Method Post -Headers $head -ContentType "application/json" -Body ($body | ConvertTo-Json)
}

$projects = Get-Api "/projects"
$project = $projects | Where-Object { $_.name -eq "secret-santa" } | Select-Object -First 1
if ($project) {
  Write-Host "Project 'secret-santa' already exists. Using it." -ForegroundColor Yellow
} else {
  $orgs = Get-Api "/organizations"
  $orgs | ForEach-Object { Write-Host "$($_.id)  $($_.name)" }
  $org = @($orgs | ForEach-Object { $_.id })
  if ($org.Count -eq 1) { $orgId = $org[0] } else { $orgId = (Read-Host "Type the organization id to use").Trim() }
  $dbPass = [guid]::NewGuid().ToString("N") + "Aa1"
  Write-Host "Creating the project..." -ForegroundColor Cyan
  $project = Send-Api "/projects" @{ name = "secret-santa"; organization_id = $orgId; db_pass = $dbPass; region = "ap-south-1" }
}
$ref = $project.id

Write-Host "Waiting for the project to wake up (a few minutes)..."
for ($i = 0; $i -lt 60; $i++) {
  if ((Get-Api "/projects/$ref").status -eq "ACTIVE_HEALTHY") { break }
  Start-Sleep -Seconds 10
}
Start-Sleep -Seconds 20

$check = Send-Api "/projects/$ref/database/query" @{ query = "select to_regclass('public.writers') is not null as found" }
if ($check.found) {
  Write-Host "Tables already exist. Skipping." -ForegroundColor Yellow
} else {
  $sql = [IO.File]::ReadAllText((Join-Path $PWD "supabase.sql"))
  Send-Api "/projects/$ref/database/query" @{ query = $sql } | Out-Null
  Write-Host "Tables created." -ForegroundColor Green
}

$keys = Get-Api "/projects/$ref/api-keys?reveal=true"
$key = $keys | Where-Object { $_.type -eq "secret" } | Select-Object -First 1
if (-not $key) { $key = $keys | Where-Object { $_.name -eq "service_role" } | Select-Object -First 1 }
if (-not $key.api_key) { Write-Host "Could not read the secret key. Run this again in a minute." -ForegroundColor Red; exit }

$lines = $lines | ForEach-Object {
  if ($_ -like "SUPABASE_URL=*") { "SUPABASE_URL=https://$ref.supabase.co" }
  elseif ($_ -like "SUPABASE_KEY=*") { "SUPABASE_KEY=$($key.api_key)" }
  else { $_ }
}
[IO.File]::WriteAllLines($envPath, [string[]]$lines)
Write-Host "Supabase is ready and .env.local is filled in." -ForegroundColor Green
