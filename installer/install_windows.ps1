# AI.duino Local - Installer for Windows. Start it with install_windows.bat.
# Written for Windows PowerShell 5.1, which every Windows 10 and 11 has.
param(
    [string]$UserFolder = $env:USERPROFILE,
    [string]$Source = $PSScriptRoot,
    [string]$IdeFolder = (Join-Path (Join-Path $env:LOCALAPPDATA 'Programs') 'Arduino IDE'),
    [switch]$UndoLook
)
$ErrorActionPreference = 'Stop'

$ide = Join-Path $UserFolder '.arduinoIDE'
$plugins = Join-Path $ide 'plugins'
$old = Join-Path $ide 'old-aiduino'
$code = Join-Path (Join-Path $UserFolder '.vscode') 'extensions'
$mark = 'AI.duino Local'

function Stop-IfOpen {
    if (Get-Process -Name 'Arduino IDE' -ErrorAction SilentlyContinue) {
        Write-Host ' Arduino IDE is open. Close it, then run this again.' -ForegroundColor Yellow
        exit 1
    }
}

# ----- The look: three small changes in the program folder of Arduino IDE, each with a backup -----

function Get-LookChanges {
    $app = Join-Path (Join-Path $IdeFolder 'resources') 'app'
    $compat = [IO.File]::ReadAllText((Join-Path (Join-Path $Source 'look') 'webview-compat.js')) | ConvertTo-Json -Compress
    @(
        # The style sheet with the edges of the panels
        @{ File = [IO.Path]::Combine($app, 'lib', 'frontend', 'index.html'); Edits = @(
            , @('<title>Arduino IDE</title>', "<title>Arduino IDE</title><!-- $mark -->`n  <link rel=`"stylesheet`" href=`"./aiduino-look.css`">")) }
        # Colours that this version of the browser engine cannot calculate by itself
        @{ File = [IO.Path]::Combine($app, 'lib', 'webview', 'pre', 'main.js'); Edits = @(
            @('!function(){"use strict";const e=()=>document.getElementById("active-frame")', "/* $mark */window.AIDUINO_COMPAT=$compat;!function(){`"use strict`";const e=()=>document.getElementById(`"active-frame`")"),
            @('globalThis.acquireTheiaApi = acquireVsCodeApi;\n', 'globalThis.acquireTheiaApi = acquireVsCodeApi;\n${window.AIDUINO_COMPAT||""}\n')) }
        # A function of the browser engine that is finished but switched off
        @{ File = [IO.Path]::Combine($app, 'arduino-ide-electron-main.js'); Edits = @(
            , @("require('./lib/backend/electron-main');", "// $mark`nrequire('electron').app.commandLine.appendSwitch('enable-blink-features', 'CSSSteppedValueFunctions');`nrequire('./lib/backend/electron-main');")) }
    )
}

# The text as Arduino delivered it: from the backup if the file is already changed
function Get-Original($file) {
    $text = [IO.File]::ReadAllText($file)
    if ($text.Contains($mark)) { return [IO.File]::ReadAllText("$file.original") }
    return $text
}

function Install-Look {
    $first = [IO.Path]::Combine($IdeFolder, 'resources', 'app', 'package.json')
    if (-not (Test-Path -LiteralPath $first)) {
        Write-Host " [--] The look was left out: Arduino IDE is not in $IdeFolder" -ForegroundColor Yellow
        return
    }
    $results = @()
    foreach ($change in Get-LookChanges) {
        if (-not (Test-Path -LiteralPath $change.File)) { $results = $null; break }
        $original = Get-Original $change.File
        $text = $original
        foreach ($edit in $change.Edits) {
            # Exactly once, otherwise this is another version of Arduino IDE
            if (($text.Length - $text.Replace($edit[0], '').Length) -ne $edit[0].Length) { $results = $null; break }
            $text = $text.Replace($edit[0], $edit[1])
        }
        if ($null -eq $results) { break }
        $results += @{ File = $change.File; Original = $original; Text = $text }
    }
    if (-not $results) {
        Write-Host ' [--] The look was left out: it does not fit this version of Arduino IDE.' -ForegroundColor Yellow
        return
    }
    foreach ($result in $results) {
        [IO.File]::WriteAllText("$($result.File).original", $result.Original)
        [IO.File]::WriteAllText($result.File, $result.Text)
    }
    Copy-Item -LiteralPath (Join-Path (Join-Path $Source 'look') 'aiduino-look.css') -Destination ([IO.Path]::Combine($IdeFolder, 'resources', 'app', 'lib', 'frontend')) -Force
    Write-Host ' [OK] Look: panels with edges, new look of Claude Code' -ForegroundColor Green
}

function Remove-Look {
    foreach ($change in Get-LookChanges) {
        $backup = "$($change.File).original"
        if (-not (Test-Path -LiteralPath $backup)) { continue }
        # After an update of Arduino IDE the file is new, then the backup is outdated
        if ([IO.File]::ReadAllText($change.File).Contains($mark)) { Copy-Item -LiteralPath $backup -Destination $change.File -Force }
        Remove-Item -LiteralPath $backup
    }
    $css = [IO.Path]::Combine($IdeFolder, 'resources', 'app', 'lib', 'frontend', 'aiduino-look.css')
    if (Test-Path -LiteralPath $css) { Remove-Item -LiteralPath $css }
    Write-Host ' [OK] Arduino IDE has its own look again.' -ForegroundColor Green
}

Stop-IfOpen
if ($UndoLook) {
    Remove-Look
    exit 0
}

Write-Host ''
Write-Host ' This puts three things into Arduino IDE:'
Write-Host '   1. AI.duino Local  (themes, suggestions, ghost text)'
Write-Host '   2. Claude Code     (a copy of the official extension from your VS Code)'
Write-Host '   3. The look        (changes three files of Arduino IDE, undo_look.bat brings them back)'
Write-Host " An older AI.duino is moved to $old"
Write-Host ''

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

Install-Look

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
