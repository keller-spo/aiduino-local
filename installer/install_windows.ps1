# AI.duino Local - Installer for Windows. Start it with install_windows.bat.
# Written for Windows PowerShell 5.1, which every Windows 10 and 11 has.
param(
    [string]$UserFolder = $env:USERPROFILE,
    [string]$Source = $PSScriptRoot
)
$ErrorActionPreference = 'Stop'

$ide = Join-Path $UserFolder '.arduinoIDE'
$plugins = Join-Path $ide 'plugins'
$old = Join-Path $ide 'old-aiduino'
$code = Join-Path (Join-Path $UserFolder '.vscode') 'extensions'

Write-Host ''
Write-Host ' This puts two things into Arduino IDE:'
Write-Host '   1. AI.duino Local  (themes, suggestions, ghost text)'
Write-Host '   2. Claude Code     (a copy of the official extension from your VS Code)'
Write-Host " An older AI.duino is moved to $old"
Write-Host ''

if (Get-Process -Name 'Arduino IDE' -ErrorAction SilentlyContinue) {
    Write-Host ' Arduino IDE is open. Close it, then run this again.' -ForegroundColor Yellow
    exit 1
}
$package = Get-ChildItem -LiteralPath $Source -Filter 'aiduino-local-*.vsix' | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $package) {
    Write-Host ' aiduino-local-*.vsix is missing. Unpack the whole zip first, then run this again.' -ForegroundColor Yellow
    exit 1
}

New-Item -ItemType Directory -Force -Path $plugins, $old | Out-Null
foreach ($folder in @((Join-Path $ide 'extensions'), $plugins)) {
    if (Test-Path -LiteralPath $folder) {
        Get-ChildItem -LiteralPath $folder -Filter 'aiduino*.vsix' | Move-Item -Destination $old -Force
    }
}
# Unpacked copies that Arduino IDE made itself
$deployed = Join-Path $ide 'deployedPlugins'
if (Test-Path -LiteralPath $deployed) {
    Get-ChildItem -LiteralPath $deployed -Directory -Filter 'aiduino*' | Remove-Item -Recurse -Force
}
Copy-Item -LiteralPath $package.FullName -Destination $plugins
Write-Host " [OK] $($package.BaseName)" -ForegroundColor Green

$claude = $null
if (Test-Path -LiteralPath $code) {
    # The highest version that is complete
    $claude = Get-ChildItem -LiteralPath $code -Directory -Filter 'anthropic.claude-code-*' |
        Where-Object { $_.Name -match '^anthropic\.claude-code-(\d+\.\d+\.\d+)' -and (Test-Path -LiteralPath (Join-Path $_.FullName 'package.json')) } |
        Sort-Object { [version]([regex]::Match($_.Name, '\d+\.\d+\.\d+').Value) } | Select-Object -Last 1
}
if (-not $claude) {
    Write-Host ' [--] Claude Code was not found in VS Code. Install it there, then run this again.' -ForegroundColor Yellow
    exit 0
}
Write-Host ' Copying Claude Code, about 350 MB ...'
$target = Join-Path $plugins 'anthropic.claude-code'
if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
Copy-Item -LiteralPath $claude.FullName -Destination $target -Recurse
Write-Host " [OK] $($claude.Name)" -ForegroundColor Green
Write-Host ''
Write-Host ' Done. Start Arduino IDE.'
