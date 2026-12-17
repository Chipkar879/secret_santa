function Need($command, $id, $name) {
  if (Get-Command $command -ErrorAction SilentlyContinue) {
    Write-Host "$name is already installed. Skipping." -ForegroundColor Yellow
    return
  }
  Write-Host "Installing $name..." -ForegroundColor Cyan
  winget install --exact --id $id --accept-package-agreements --accept-source-agreements
  if ($LASTEXITCODE -eq 0) { Write-Host "$name installed." -ForegroundColor Green }
  else { Write-Host "$name did not install. Copy the error above." -ForegroundColor Red }
}

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  Write-Host "winget is missing. Install 'App Installer' from the Microsoft Store, then run this again." -ForegroundColor Red
  exit
}
Need "node" "OpenJS.NodeJS.LTS" "Node.js"
Need "git" "Git.Git" "Git"
Write-Host "Done. Close VS Code completely and open it again." -ForegroundColor Green
