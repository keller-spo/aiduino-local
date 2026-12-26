# AI.duino Plus - The setup on a real Windows, with the real Arduino IDE. Runs in .github/workflows/windows-check.yml. Apache License 2.0
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
New-Item -ItemType Directory -Force pictures | Out-Null
Expand-Archive (Get-ChildItem release\*.zip)[0].FullName "$env:TEMP\unpacked" -Force; $setup = "$env:TEMP\unpacked\AI.duino Plus\Setup.bat"; if (-not (Test-Path -LiteralPath $setup)) { throw 'No Setup.bat in the zip' }; $home2 = $env:USERPROFILE; $ide = "$env:LOCALAPPDATA\Programs\Arduino IDE"; $bad = 0
function Check($what, $ok) { if ($ok) { "  ok      $what" } else { "  WRONG   $what"; $script:bad++ } }

# The setup window is a page on this computer. Its address stands in the command line of the browser that shows it.
function Open-Setup {
    Start-Process $setup
    for ($i = 0; $i -lt 90; $i++) {
        Start-Sleep 1
        $line = Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -match '--app=(http://127\.0\.0\.1:\d+/)\?key=(\w+)' } | Select-Object -First 1
        if ($line -and $line.CommandLine -match '--app="?(http://127\.0\.0\.1:\d+/)\?key=(\w+)') { $script:at = $Matches[1]; $script:key = $Matches[2]; return }
    }
    throw 'The setup window did not open'
}
function Ask($route, $body) { if ($null -eq $body) { Invoke-RestMethod "$at$route`?key=$key" } else { Invoke-RestMethod "$at$route`?key=$key" -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 5) } }
function Wait-Work { for ($i = 0; $i -lt 1200; $i++) { Start-Sleep -Milliseconds 500; $s = Ask 'state'; $now = $s.steps | Where-Object { $_.status -eq 'doing' }; $say = "$($now.name): $($now.text) $($now.file)"; if ($now -and $say -ne $last) { $last = $say; Write-Host "  ... $say $($now.done) / $($now.total)" }; if ($s.finished) { return $s } }; throw 'too long' }
function Close-Setup { Ask 'close' @{} | Out-Null; Start-Sleep 4; Get-Process msedge, chrome -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue }

'--- A PC without Arduino IDE'
Open-Setup; $f = Ask 'facts'
Check 'no Arduino IDE found' (-not $f.ide.found); Check 'nothing of ours found' (-not $f.addon.version)
"  hardware: $($f.hardware | ConvertTo-Json -Compress)"
node tools/release/windows-pictures.mjs setup "$at`?key=$key" fresh
Close-Setup

'--- Arduino IDE from Arduino, only for this user'
$file = "$env:TEMP\ide.exe"; Invoke-WebRequest 'https://github.com/arduino/arduino-ide/releases/download/2.3.11/arduino-ide_2.3.11_Windows_64bit.exe' -OutFile $file
$p = Start-Process $file -ArgumentList '/S', '/currentuser' -PassThru; $p.WaitForExit(300000) | Out-Null; Start-Sleep 5; "  installer ended with $($p.ExitCode)"
if (-not (Test-Path "$ide\Arduino IDE.exe")) {
    $there = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object { "$($_.DisplayName)" -like 'Arduino*' }
    "  entries: $($there | Select-Object DisplayName, InstallLocation, UninstallString | ConvertTo-Json -Compress)"; "  folders: $((Get-ChildItem "$env:LOCALAPPDATA\Programs", $env:ProgramFiles, ${env:ProgramFiles(x86)} -ErrorAction SilentlyContinue | Where-Object Name -match 'rduino').FullName -join ', ')"
    $found = @(Get-ChildItem "$env:LOCALAPPDATA\Programs", $env:ProgramFiles -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path "$($_.FullName)\Arduino IDE.exe" })[0]
    if ($found) { $ide = $found.FullName }
}
Check 'Arduino IDE is installed' (Test-Path "$ide\Arduino IDE.exe"); Get-Process 'Arduino IDE' -ErrorAction SilentlyContinue | Stop-Process -Force
$files = 'lib\frontend\index.html', 'lib\webview\pre\main.js', 'arduino-ide-electron-main.js'
$before = $files | ForEach-Object { (Get-FileHash "$ide\resources\app\$_").Hash }

'--- Install'
Open-Setup; $f = Ask 'facts'
Check 'Arduino IDE found' $f.ide.found; Check 'version 2.3.11' ($f.ide.version -eq '2.3.11'); Check 'can be changed without administrator' $f.ide.writable
node tools/release/windows-pictures.mjs setup "$at`?key=$key" have
Ask 'install' @{ useLocal = $true; start = $true; ide = $false; boards = $true; claude = $true; look = $true; model = $null; helper = $null; file = $null } | Out-Null
$s = Wait-Work; $s.steps | ForEach-Object { Check "$($_.name): $($_.text)" ($_.status -eq 'done') }
Close-Setup
Check 'temporary files are gone' (-not (Get-ChildItem $env:TEMP -Directory -Filter 'ns*.tmp' | Where-Object { Test-Path "$($_.FullName)\setup-files" }))

'--- First start of Arduino IDE'
node tools/release/windows-pictures.mjs ide "$ide\Arduino IDE.exe"; if ($LASTEXITCODE) {
    $bad++
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [Windows.Forms.SystemInformation]::VirtualScreen; $m = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($m).CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size); $m.Save("$PWD\pictures\desktop.png")
    Get-Process | Where-Object { $_.Name -match 'rduino' } | Select-Object Name, Id, MainWindowTitle | Format-Table | Out-String
    Get-ChildItem "$home2\.arduinoIDE", "$env:APPDATA\arduino-ide" -Recurse -Filter '*.log' -ErrorAction SilentlyContinue | ForEach-Object { "== $($_.FullName)"; Get-Content $_.FullName -Tail 40 }
}
Get-Process 'Arduino IDE', 'arduino-language-server', 'arduino-cli', 'clangd' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 3

'--- Remove'
Open-Setup; $f = Ask 'facts'; Check "our version is found: $($f.addon.version)" ($f.addon.version -eq $f.package)
node tools/release/windows-pictures.mjs setup "$at`?key=$key" again
Ask 'install' @{ remove = $true; claude = $true } | Out-Null; $s = Wait-Work; $s.steps | ForEach-Object { Check "$($_.name): $($_.text)" ($_.status -eq 'done') }
Close-Setup
$after = $files | ForEach-Object { (Get-FileHash "$ide\resources\app\$_").Hash }
Check 'Arduino IDE has its original files back' (-not (Compare-Object $before $after)); Check 'nothing of ours is left' (-not (Get-ChildItem "$home2\.arduinoIDE\plugins" -ErrorAction SilentlyContinue))
"$bad wrong"; exit $bad
