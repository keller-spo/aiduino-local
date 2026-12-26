# AI.duino Plus - The portable copy on a real Windows: make it, use it, move it to another drive, use it again. Apache License 2.0
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
New-Item -ItemType Directory -Force pictures | Out-Null
. ([ScriptBlock]::Create(((Get-Content tools\release\windows-check.ps1 -Raw) -split "'--- A PC without Arduino IDE'")[0]))
# Everything that a normal Arduino IDE leaves in the folder of the user
$traces = "$home2\.arduinoIDE", "$home2\.aiduino", "$home2\.claude", "$home2\.claude.json", "$env:LOCALAPPDATA\Arduino15", "$env:LOCALAPPDATA\Programs\Arduino IDE", "$env:APPDATA\arduino-ide", "$env:APPDATA\Arduino IDE", "$([Environment]::GetFolderPath('MyDocuments'))\Arduino"
$before = @($traces | Where-Object { Test-Path $_ })
$first = "$([Environment]::GetFolderPath('Desktop'))\AI.duino Plus Portable"; $other = "$([IO.Path]::GetPathRoot($PWD))stick"

'--- Make it'
Open-Setup; $f = Ask 'facts'; "  places: $($f.places | ConvertTo-Json -Compress)"; Check 'the desktop is offered' (@($f.places | Where-Object name -eq 'Desktop').Count -eq 1)
Ask 'install' @{ portable = $first; useLocal = $false; start = $false; boards = $true; claude = $true; look = $true } | Out-Null
$s = Wait-Work; $s.steps | ForEach-Object { Check "$($_.name): $($_.text)" ($_.status -eq 'done') }; Close-Setup
$all = Get-ChildItem $first -Recurse -File -Force; "  $($all.Count) files, $([math]::Round(($all | Measure-Object Length -Sum).Sum / 1e9, 2)) GB, longest path $(($all | ForEach-Object { $_.FullName.Length } | Measure-Object -Maximum).Maximum)"
$long = @($all | Sort-Object { $_.FullName.Length } -Descending | Select-Object -First 5 | ForEach-Object { $_.FullName.Substring($first.Length + 1) }); $long | ForEach-Object { "  $($_.Length)  $_" }; Check 'no path in the folder is longer than 175' ($long[0].Length -le 175)
"  tools: $((Get-ChildItem "$first\data\Arduino15\packages\*\tools" -ErrorAction SilentlyContinue | Get-ChildItem).Name -join ', ')"

# What was running, what stood on the screen and what Arduino IDE itself said
function Show-Why($folder) {
    Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -like "$folder*" } | Select-Object -First 12 | ForEach-Object { "    $($_.ProcessId) < $($_.ParentProcessId) $("$($_.CommandLine)".Substring(0, [math]::Min(260, "$($_.CommandLine)".Length)))" }
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD\pictures\screen-$([IO.Path]::GetRandomFileName()).png")
    Get-Process 'Arduino IDE', 'arduino-cli' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 3
    $p = Start-Process "$folder\Arduino IDE\Arduino IDE.exe" -ArgumentList '--enable-logging' -RedirectStandardOutput out.txt -RedirectStandardError err.txt -PassThru; Start-Sleep 60; "    ended: $($p.HasExited) $($p.ExitCode)"
    Get-Content out.txt, err.txt -ErrorAction SilentlyContinue | Select-String 'daemon' | Select-Object -First 25 | ForEach-Object { "    $("$_".Substring(0, [math]::Min(300, "$_".Length)))" }
    Get-ChildItem "$folder\data" -Recurse -Depth 3 -Force -Directory | Select-Object -First 20 | ForEach-Object { "    $($_.FullName.Substring($folder.Length))" }
}
function Try-It($folder, $name) {
    node tools/release/windows-pictures.mjs portable "$folder\Start AI.duino Plus.cmd" $name; if ($LASTEXITCODE) { $script:bad++; Show-Why $folder }
    $yaml = Get-Content "$folder\data\.arduinoIDE\arduino-cli.yaml" -Raw; Check 'the paths belong to this folder' ($yaml.Contains("$folder\data\Arduino15") -and $yaml.Contains("$folder\Sketches")); if ($script:bad) { $yaml }
    Get-Process 'Arduino IDE', 'arduino-language-server', 'arduino-cli', 'clangd', 'serial-discovery', 'mdns-discovery', 'dfu-discovery' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 4
    New-Item -ItemType Directory -Force "$folder\Sketches\Blink" | Out-Null; Set-Content "$folder\Sketches\Blink\Blink.ino" 'void setup() { pinMode(LED_BUILTIN, OUTPUT); } void loop() { digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN)); delay(500); }'
    $ErrorActionPreference = 'Continue'; $out = & "$folder\Arduino IDE\resources\app\lib\backend\resources\arduino-cli.exe" compile --config-file "$folder\data\.arduinoIDE\arduino-cli.yaml" -b arduino:avr:uno "$folder\Sketches\Blink" 2>&1 | Out-String; $ErrorActionPreference = 'Stop'
    Check 'a sketch compiles for the Uno' ($out -match 'Sketch uses'); if ($out -notmatch 'Sketch uses') { $out }
}
'--- Use it'; Try-It $first 'first'
'--- Move it to another drive and use it again'
New-Item -ItemType Directory -Force $other | Out-Null; robocopy $first "$other\AI.duino Plus Portable" /E /MOVE /NFL /NDL /NJH /NJS /NP | Out-Null
Check 'the old place is empty' (-not (Test-Path $first)); Try-It "$other\AI.duino Plus Portable" 'moved'
'--- What is left on the PC'
$after = @($traces | Where-Object { Test-Path $_ } | Where-Object { $_ -notin $before }); Check "nothing: $($after -join ', ')" (-not $after)
"$bad wrong"; exit $bad
