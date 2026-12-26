# AI.duino Plus - What the setup does. Apache License 2.0
# Written for Windows PowerShell 5.1, which every Windows 10 and 11 has.
# Nothing here needs administrator rights: everything goes into the folders of the user.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$IdeVersion = '2.3.11'          # the version that the look fits to
$IdeFiles = @{
    exe = @{ Url = "https://github.com/arduino/arduino-ide/releases/download/$IdeVersion/arduino-ide_${IdeVersion}_Windows_64bit.exe"; Sha256 = '7a7f471522a1a278553bd5d233f0d7155c2ac5b3aa8f88dee2b4acb9a9bb56f0' }
    zip = @{ Url = "https://github.com/arduino/arduino-ide/releases/download/$IdeVersion/arduino-ide_${IdeVersion}_Windows_64bit.zip"; Sha256 = 'c52f6bb6ae8ca511875d28b76d552c835a2f8c4dc0ef823614e0a107021a0544' }
}
$ClaudeInfo = 'https://open-vsx.org/api/Anthropic/claude-code/{0}/latest'
$ClaudeTested = 'https://open-vsx.org/api/Anthropic/claude-code/{0}/2.1.355'
$CodeApi = [version]'1.96.0'    # what Arduino IDE offers to extensions
$HubSite = 'https://huggingface.co'
$RankingUrl = 'https://raw.githubusercontent.com/keller-spo/aiduino-plus/main/ranking.json'
$OllamaSetup = 'https://ollama.com/download/OllamaSetup.exe'
$OllamaUrl = 'http://127.0.0.1:11434'
$Mark = 'AI.duino Plus'
$OldMark = 'AI.duino Local'      # the name of this project before version 5

function Join-All { [IO.Path]::Combine([string[]]$args) }

function Set-Places([hashtable]$given) {
    $script:Source = $given.Source
    $script:UserFolder = $given.UserFolder
    $script:LocalData = $given.LocalData
    $script:IdeFolder = $given.IdeFolder
    $script:Settings = Join-All $UserFolder '.arduinoIDE'
    $script:Plugins = Join-All $Settings 'plugins'
    if ($given.Test) { foreach ($name in $given.Test.Keys) { Set-Variable -Scope Script -Name $name -Value $given.Test[$name] } }
}

# A portable copy: the same steps, but everything goes into one folder. See look/portable.js.
function Set-Portable($folder) {
    $script:Portable = $folder
    $script:IdeFolder = Join-All $folder 'Arduino IDE'
    $script:UserFolder = Join-All $folder 'data'
    $script:LocalData = $script:UserFolder
    $script:Settings = Join-All $script:UserFolder '.arduinoIDE'
    $script:Plugins = Join-All $script:Settings 'plugins'
}

# ----- Looking around -----

function Find-Ide {
    $places = @($IdeFolder, (Join-All $LocalData 'Programs' 'Arduino IDE'), (Join-All "$env:ProgramFiles" 'Arduino IDE'))
    foreach ($key in 'HKCU:', 'HKLM:') {
        Get-ItemProperty "$key\Software\Microsoft\Windows\CurrentVersion\Uninstall\*" -ErrorAction SilentlyContinue |
            Where-Object { $_.PSObject.Properties['DisplayName'] -and $_.DisplayName -like 'Arduino IDE*' -and $_.PSObject.Properties['InstallLocation'] } |
            ForEach-Object { $places += $_.InstallLocation }
    }
    foreach ($place in $places) {
        if ($place -and (Test-Path -LiteralPath (Join-All $place 'resources' 'app' 'package.json'))) { return $place }
    }
    # Unpacked from the .zip into any folder: then a shortcut or the running program knows where it is
    foreach ($program in @(Get-LinkTargets) + @(Get-Process -Name 'Arduino IDE' -ErrorAction SilentlyContinue | ForEach-Object { try { $_.Path } catch { } })) {
        if ("$program" -notmatch '[\\/]Arduino IDE\.exe$') { continue }
        $place = Split-Path -Parent $program
        if (Test-Path -LiteralPath (Join-All $place 'resources' 'app' 'package.json')) { return $place }
    }
}

# Where the shortcuts on the desktop, in the start menu and in the taskbar point to
function Get-LinkTargets {
    try {
        $shell = New-Object -ComObject WScript.Shell
        $folders = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('CommonDesktopDirectory'), [Environment]::GetFolderPath('StartMenu'), [Environment]::GetFolderPath('CommonStartMenu'), (Join-All "$env:APPDATA" 'Microsoft' 'Internet Explorer' 'Quick Launch')) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
        foreach ($link in Get-ChildItem -LiteralPath $folders -Recurse -Filter '*Arduino*.lnk' -ErrorAction SilentlyContinue) { $shell.CreateShortcut($link.FullName).TargetPath }
    } catch { }
}

# The old Arduino IDE 1. It cannot be extended, but the user should know why it does not count.
function Find-OldIde {
    foreach ($folder in "${env:ProgramFiles(x86)}", "$env:ProgramFiles") { if ($folder -and (Test-Path -LiteralPath (Join-All $folder 'Arduino' 'arduino.exe'))) { return $true } }
    return $false
}

# What is there of this project: the version, or if it is the original AI.duino, which uses the same commands
function Find-Addon {
    $files = @(foreach ($folder in $Plugins, (Join-All $Settings 'extensions')) { Get-ChildItem -LiteralPath $folder -Filter 'aiduino*.vsix' -ErrorAction SilentlyContinue })
    $own = $files | Where-Object { $_.Name -match '^aiduino-(plus|local)-\d' } | Sort-Object LastWriteTime | Select-Object -Last 1
    $other = $files | Where-Object { $_.Name -notmatch '^aiduino-(plus|local)-\d' } | Select-Object -First 1
    @{
        version = "$(if ($own) { [regex]::Match($own.BaseName, '\d+(\.\d+)+').Value })"
        name = "$(if ($own -and $own.Name -match '^aiduino-local-') { $OldMark } else { $Mark })"
        otherThere = [bool]$other
        original = "$(if ($other) { [regex]::Match($other.BaseName, '\d+(\.\d+)+').Value })"
    }
}

function Test-Writable($folder) {
    $file = Join-All $folder "aiduino-$([guid]::NewGuid().ToString('N')).tmp"
    try { [IO.File]::WriteAllText($file, ''); [IO.File]::Delete($file); return $true } catch { return $false }
}

function Find-Package { Get-ChildItem -LiteralPath $Source -Filter 'aiduino-plus-*.vsix' | Sort-Object LastWriteTime | Select-Object -Last 1 }

function Find-ClaudeInCode {
    $folder = Join-All $UserFolder '.vscode' 'extensions'
    if (-not (Test-Path -LiteralPath $folder)) { return }
    # The highest version that is complete
    Get-ChildItem -LiteralPath $folder -Directory -Filter 'anthropic.claude-code-*' |
        Where-Object { $_.Name -match '^anthropic\.claude-code-(\d+\.\d+\.\d+)' -and (Test-Path -LiteralPath (Join-All $_.FullName 'package.json')) } |
        Sort-Object { [version]([regex]::Match($_.Name, '\d+\.\d+\.\d+').Value) } | Select-Object -Last 1
}

function Get-ClaudeVersion($folder) {
    $file = Join-All $folder 'package.json'
    if (Test-Path -LiteralPath $file) { ([IO.File]::ReadAllText($file) | ConvertFrom-Json).version }
}

function Find-Ollama {
    foreach ($place in (Join-All $LocalData 'Programs' 'Ollama' 'ollama app.exe'), (Join-All "$env:ProgramFiles" 'Ollama' 'ollama app.exe')) {
        if (Test-Path -LiteralPath $place) { return $place }
    }
}

function Get-OllamaVersion {
    try {
        $request = [Net.HttpWebRequest]::Create("$OllamaUrl/api/version")
        $request.Proxy = $null; $request.Timeout = 1500
        $response = $request.GetResponse()
        try { return ((New-Object IO.StreamReader $response.GetResponseStream()).ReadToEnd() | ConvertFrom-Json).version } finally { $response.Close() }
    } catch { }
}

# Raw facts. advisor.js, the file that Arduino IDE uses too, decides what fits.
function Get-Hardware {
    if ($script:TestHardware) { return $TestHardware }
    $facts = @{ ramGB = 0; cores = 2; cpu = ''; nvidia = ''; cards = @(); diskGB = $null }
    try { $facts.ramGB = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB } catch { }
    try {
        $cpu = @(Get-CimInstance Win32_Processor)[0]
        $facts.cpu = "$($cpu.Name)"; $facts.cores = [int]$cpu.NumberOfCores
    } catch { }
    try { $facts.nvidia = (& nvidia-smi '--query-gpu=name,memory.total,driver_version' '--format=csv,noheader,nounits' 2>$null) -join "`n" } catch { }
    if (-not $facts.nvidia) {
        try {
            $class = 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\0*'
            $facts.cards = @(Get-ItemProperty $class -ErrorAction SilentlyContinue | Where-Object { $_.PSObject.Properties['HardwareInformation.qwMemorySize'] -and $_.PSObject.Properties['DriverDesc'] } |
                ForEach-Object { @{ name = "$($_.DriverDesc)"; vramGB = $_.'HardwareInformation.qwMemorySize' / 1GB } })
        } catch { }
    }
    try {
        $models = if ($env:OLLAMA_MODELS) { $env:OLLAMA_MODELS } else { $UserFolder }
        $facts.diskGB = (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($models))).AvailableFreeSpace / 1e9
    } catch { }
    return $facts
}

# Where a portable copy could go: sticks first, then the desktop
function Get-PortablePlaces {
    $places = @()
    if ($script:TestPlaces) { return @($TestPlaces) }
    try {
        foreach ($drive in [IO.DriveInfo]::GetDrives()) {
            if ($drive.DriveType -eq 'Removable' -and $drive.IsReady) { $places += @{ name = "USB stick $($drive.Name.TrimEnd('\'))"; folder = $drive.RootDirectory.FullName; freeGB = $drive.AvailableFreeSpace / 1e9 } }
        }
    } catch { }
    $desktop = [Environment]::GetFolderPath('Desktop')
    if ($desktop) { $places += Get-PlaceFacts $desktop 'Desktop' }
    return $places
}
function Get-PlaceFacts($folder, $name) {
    $free = try { (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($folder))).AvailableFreeSpace / 1e9 } catch { $null }
    return @{ name = $name; folder = $folder; freeGB = $free }
}

function Get-Facts {
    $ide = Find-Ide
    $version = if ($ide) { ([IO.File]::ReadAllText((Join-All $ide 'resources' 'app' 'package.json')) | ConvertFrom-Json).version }
    $code = Find-ClaudeInCode
    $groups = try { (& whoami /groups 2>$null) -join "`n" } catch { '' }
    @{
        package = (Find-Package).BaseName -replace '^aiduino-plus-', ''
        addon = Find-Addon
        ide = @{ old = Find-OldIde; found = [bool]$ide; folder = "$ide"; version = "$version"; writable = [bool]($ide -and (Test-Writable (Join-All $ide 'resources' 'app'))) }
        claude = @{ installed = "$(Get-ClaudeVersion (Join-All $Plugins 'anthropic.claude-code'))"; code = "$(if ($code) { [regex]::Match($code.Name, '\d+\.\d+\.\d+').Value })" }
        ollama = [bool]((Find-Ollama) -or (Get-OllamaVersion))
        boards = Test-Path -LiteralPath (Join-All $LocalData 'Arduino15' 'packages' 'arduino' 'hardware' 'avr')
        # The group is listed even when its rights are not in use at the moment
        admin = $groups -match 'S-1-5-32-544'
        lookVersion = $IdeVersion
        places = @(Get-PortablePlaces)
        hardware = Get-Hardware
    }
}

# ----- Tools -----

function Assert-Going { if ($State.stop) { throw 'Stopped.' } }

# What the window shows: what is done right now, how much of it, and with which file
function Say($text, $done = 0, $total = 0, $file = '') {
    $step = $State.steps[$State.current]
    if ("$text$file" -ne "$($step.text)$($step.file)") { Log "> $("$text $file".Trim())" }
    $step.text = $text; $step.done = $done; $step.total = $total; $step.file = $file
}

# The lines in the dark box: what really happens, one after the other. Each knows its step.
function Log($line) { [void]$State.log.Add("$($State.current)|$line") }

# One line about a big download, at most three in a second
function Log-Amount($done, $total) {
    $now = [DateTime]::UtcNow; $last = $script:Pace
    if ($last -and $last.total -eq $total -and $done -ge $last.done) {
        $seconds = ($now - $last.time).TotalSeconds
        if ($seconds -lt .33 -or $done -eq $last.done) { return }
        Log ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '  {0,8:0.0} MB of {1:0.0} MB  {2,3:0}%  {3,6:0.0} MB/s', $done / 1e6, $total / 1e6, [math]::Floor(100 * $done / [math]::Max([double]1, [double]$total)), ($done - $last.done) / 1e6 / $seconds))
    }
    $script:Pace = @{ time = $now; done = $done; total = $total }
}

function Open-Web($url) {
    $request = [Net.HttpWebRequest]::Create($url)
    $request.UserAgent = 'AI.duino-Plus-Setup'
    if (([uri]$url).IsLoopback) { $request.Proxy = $null }
    elseif ($request.Proxy) { $request.Proxy.Credentials = [Net.CredentialCache]::DefaultNetworkCredentials }    # networks of schools
    return $request
}

function Get-WebText($url) {
    $response = (Open-Web $url).GetResponse()
    try { return (New-Object IO.StreamReader $response.GetResponseStream()).ReadToEnd() } finally { $response.Close() }
}

function Copy-WithProgress($from, $to, $total, $text, $before = 0, $file = '') {
    $buffer = New-Object byte[] 1048576
    $done = 0; $shown = [DateTime]::MinValue
    while (($count = $from.Read($buffer, 0, $buffer.Length)) -gt 0) {
        Assert-Going
        $to.Write($buffer, 0, $count); $done += $count
        if (([DateTime]::UtcNow - $shown).TotalMilliseconds -gt 200) {
            $shown = [DateTime]::UtcNow; Say $text ($before + $done) $total $file; Log-Amount ($before + $done) $total
        }
    }
    return $done
}

# If the connection breaks or nothing arrives for half a minute, the download goes on where it was
function Save-Web($url, $file, $text, $sha256) {
    $name = [Uri]::UnescapeDataString(([uri]$url).Segments[-1]); $total = [long]0; $tries = 0
    Say $text 0 0 $name
    $target = [IO.File]::Create($file)
    try {
        while ($true) {
            $before = $target.Length; $response = $null
            try {
                $request = Open-Web $url; $request.Timeout = 30000; $request.ReadWriteTimeout = 30000
                if ($before) { $request.AddRange([long]$before) }
                Log "  GET $url$(if ($before) { " from byte $before" })"
                $response = $request.GetResponse()
                Log "  $([int]$response.StatusCode) $($response.StatusCode), $($response.ResponseUri.Host), $($response.ContentLength) bytes"
                if ($before -and [int]$response.StatusCode -ne 206) { $target.SetLength(0); $before = 0 }
                if ($response.ContentLength -gt 0) { $total = $before + $response.ContentLength }
                [void](Copy-WithProgress $response.GetResponseStream() $target $total $text $before $name)
                if ($total -gt 0 -and $target.Length -ne $total) { throw 'The download stopped too early. Try again.' }
                break
            } catch {
                Assert-Going
                $web = $_.Exception; while ($web -and -not ($web -is [Net.WebException])) { $web = $web.InnerException }
                if ($web -and $web.Response -or (Friendly $_.Exception) -eq 'The disk is full.') { throw }
                if ($target.Length -gt $before) { $tries = 0 }
                $tries++; Log "  $((Friendly $_.Exception))"
                if ($tries -gt $(if ($target.Length) { 6 } else { 2 })) { throw }
                Say 'Connection lost, trying again:' $target.Length $total $name
                for ($i = 0; $i -lt 4 * $tries; $i++) { Assert-Going; Start-Sleep -Milliseconds 500 }
            } finally { if ($response) { $response.Close() } }
        }
    } finally { $target.Close() }
    if ($sha256) {
        Say 'Checking' 0 0 $name
        $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash; Log "  SHA-256 expected $("$sha256".Trim().ToLower())"; Log "  SHA-256 found    $($hash.ToLower())"
        if ($hash -ne $sha256.Trim()) { throw 'The downloaded file is not the right one, so it was not used. Try again on another network.' }
    }
}

function New-TempFolder {
    $folder = Join-All ([IO.Path]::GetTempPath()) "aiduino-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
    [void][IO.Directory]::CreateDirectory($folder)
    return $folder
}

function Remove-Folder($folder) { if ($folder -and [IO.Directory]::Exists($folder)) { [IO.Directory]::Delete($folder, $true) } }

# Unpack a zip, or only one folder of it. Names that would leave the target are refused.
function Expand-Zip($file, $target, $folder, $text, $without) {
    $zip = [IO.Compression.ZipFile]::OpenRead($file)
    try {
        $root = [IO.Path]::GetFullPath($target).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
        $entries = @($zip.Entries | Where-Object { $_.FullName.StartsWith($folder) })
        $count = 0; $made = New-Object 'Collections.Generic.HashSet[string]'
        foreach ($entry in $entries) {
            if ($count++ % 25 -eq 0) { Assert-Going; Say $text $count $entries.Count }
            $name = $entry.FullName.Substring($folder.Length)
            if (-not $name -or ($without -and $name -match $without)) { continue }
            $path = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $name))
            if (-not $path.StartsWith($root)) { throw 'The downloaded file is broken.' }
            if ($name -match '[\\/]$') { [void][IO.Directory]::CreateDirectory($path); continue }
            $parent = [IO.Path]::GetDirectoryName($path)
            if ($made.Add($parent)) { [void][IO.Directory]::CreateDirectory($parent) }
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $path, $true); Log "  $name"
        }
    } finally { $zip.Dispose() }
}

# Copy a folder and say how far it is
function Copy-Folder($from, $to, $text) {
    $root = (Get-Item -LiteralPath $from).FullName.TrimEnd('\', '/'); $files = @(Get-ChildItem -LiteralPath $root -Recurse -File -Force)
    $total = [long]($files | Measure-Object Length -Sum).Sum; $done = [long]0; $shown = [DateTime]::MinValue
    [void][IO.Directory]::CreateDirectory($to)
    foreach ($file in $files) {
        Assert-Going
        if ($file.Length -gt 5e6 -or ([DateTime]::UtcNow - $shown).TotalMilliseconds -gt 200) { $shown = [DateTime]::UtcNow; Say $text $done $total $file.Name }
        $target = [IO.Path]::Combine($to, $file.FullName.Substring($root.Length + 1))
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
        [IO.File]::Copy($file.FullName, $target, $true); Log "  $($file.FullName.Substring($root.Length + 1))"; $done += $file.Length
    }
}

# Turn an error into a sentence that helps
function Friendly($problem) {
    $web = $problem
    while ($web -and -not ($web -is [Net.WebException])) { $web = $web.InnerException }
    $base = $problem.GetBaseException()
    if (($web -and -not $web.Response) -or $base -is [Net.Sockets.SocketException]) { return 'No connection. Check the internet. Some school networks block downloads like this one.' }
    if ($web -and [int]$web.Response.StatusCode -in 403, 407, 451) { return 'This network blocks the download.' }
    if ($web) { return "The download is not available right now ($([int]$web.Response.StatusCode)). Try again later." }
    if ($base -is [UnauthorizedAccessException]) { return 'This folder cannot be changed on this PC.' }
    $message = $base.Message
    if ($message -match 'no such host|dial tcp|lookup .* on ') { return 'Ollama has no connection for the download. Some school networks block Hugging Face and Ollama.' }
    if ($message -match 'sharded|split gguf') { return 'Ollama cannot use this model, because its file comes in several parts. Pick another one.' }
    if ($message -match 'unauthorized|gated|\b40[13]\b') { return 'This model needs an account at Hugging Face. Pick another one.' }
    if ($message -match 'not enough space|disk is full|No space left' -or $base.HResult -in -2147024784, -2147024857) { return 'The disk is full.' }
    if ($message -match 'group policy|blocked by|virus' -or $base.NativeErrorCode -in 1260, 225) { return 'This PC does not allow this program. Ask your IT team.' }
    return $message
}

# ----- Steps. Each returns the text that is shown when it is done. -----

function Install-Ide {
    $temp = New-TempFolder
    try {
        $exe = Join-All $temp 'arduino-ide.exe'
        Save-Web $IdeFiles.exe.Url $exe 'Downloading' $IdeFiles.exe.Sha256
        Say "Go through Arduino's own installer. Pick `"Only for me`"."
        $started = $false
        try {
            $process = Start-Process -FilePath $exe -PassThru
            $started = $true
            while (-not $process.HasExited) { Assert-Going; Start-Sleep -Milliseconds 400 }
        } catch { if ($started) { throw } }
        $folder = Find-Ide
        if ($folder) { $script:IdeFolder = $folder; return "Arduino IDE $IdeVersion" }
        if ($started) { throw 'The installer of Arduino was closed before it was done.' }

        # The installer may not start here, unpacking may still be allowed
        $zip = Join-All $temp 'arduino-ide.zip'
        Save-Web $IdeFiles.zip.Url $zip 'Downloading' $IdeFiles.zip.Sha256
        $new = Join-All $temp 'ide'
        Expand-Zip $zip $new '' 'Unpacking'
        $program = Get-ChildItem -LiteralPath $new -Recurse -Filter 'Arduino IDE.exe' | Select-Object -First 1
        if (-not $program) { throw 'The downloaded file is broken.' }
        $target = Join-All $LocalData 'Programs' 'Arduino IDE'
        [void][IO.Directory]::CreateDirectory((Split-Path $target))
        Copy-Item -LiteralPath $program.DirectoryName -Destination $target -Recurse -Force
        $script:IdeFolder = $target
        try {
            $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-All ([Environment]::GetFolderPath('Programs')) 'Arduino IDE.lnk'))
            $link.TargetPath = Join-All $target 'Arduino IDE.exe'; $link.Save()
        } catch { }
        return "Arduino IDE $IdeVersion, without its installer"
    } finally { Remove-Folder $temp }
}

# The program for a portable copy: the .zip of Arduino, next to a folder for all data
function Install-PortableIde {
    [void][IO.Directory]::CreateDirectory($Portable)
    if (-not (Test-Writable $Portable)) { throw 'This folder cannot be changed. Pick another one.' }
    foreach ($name in 'data', 'Sketches') { [void][IO.Directory]::CreateDirectory((Join-All $Portable $name)) }
    $about = Join-All $IdeFolder 'resources' 'app' 'package.json'
    $there = if (Test-Path -LiteralPath $about) { ([IO.File]::ReadAllText($about) | ConvertFrom-Json).version }
    if ($there -ne $IdeVersion -or -not (Test-Path -LiteralPath (Join-All $IdeFolder 'Arduino IDE.exe'))) {
        $temp = New-TempFolder; $new = "$IdeFolder.new"
        try {
            $zip = Join-All $temp 'arduino-ide.zip'
            Save-Web $IdeFiles.zip.Url $zip 'Downloading' $IdeFiles.zip.Sha256
            Remove-Folder $new
            # Files of a debugger for Linux, macOS and 32 bit have the longest paths of all. Without them the folder can be unpacked in more places, because Windows stops at 260 characters.
            Expand-Zip $zip $new '' 'Unpacking. A USB stick takes a while' '[\\/]binary_modules[\\/][^\\/]+[\\/](linux|darwin|win32[\\/]ia32)[\\/]|[\\/]binary_modules[\\/].+[\\/]tar-stream[\\/]|[\\/]@serialport[\\/]bindings[\\/]build[\\/]Release[\\/](\.deps|obj)[\\/]'
            $program = Get-ChildItem -LiteralPath $new -Recurse -Filter 'Arduino IDE.exe' | Select-Object -First 1
            if (-not $program) { throw 'The downloaded file is broken.' }
            Remove-Folder $IdeFolder
            [IO.Directory]::Move($program.DirectoryName, $IdeFolder)
        } finally { Remove-Folder $temp; Remove-Folder $new }
    }
    # Settings that only make sense here. What somebody has changed stays.
    [void][IO.Directory]::CreateDirectory($Settings)
    $file = Join-All $Settings 'settings.json'
    if (-not (Test-Path -LiteralPath $file)) { [IO.File]::WriteAllText($file, "{`n  `"arduino.checkForUpdates`": false`n}`n") }
    Write-BoardConfig
    [IO.File]::WriteAllText((Join-All $Portable 'Start AI.duino Plus.cmd'), "@start `"`" `"%~dp0Arduino IDE\Arduino IDE.exe`" %*`r`n")
    [IO.File]::WriteAllText((Join-All $Portable 'READ ME.txt'), (@(
        'AI.duino Plus, portable copy', '',
        'Start:   double-click "Start AI.duino Plus".',
        'Move:    close Arduino IDE, then copy this whole folder to a stick or another PC. Zip it first, that is much faster.',
        '         Unpack it in a short place like the desktop, because Windows stops at names of 260 characters.',
        'Sketches and libraries are in "Sketches", everything else is in "data".', '',
        'If you signed in to Claude Code here, your sign-in is in "data" too. Do not give this folder to others, and sign out if you lose sight of it.',
        'Some boards need a driver on the PC they are plugged into (many copies with a CH340 chip).',
        'Ask first if you may run your own programs on a PC of a school or a company.', '',
        'Remove:  delete this folder.') -join "`r`n") + "`r`n")
    return "Arduino IDE $IdeVersion"
}

# portable.js does the same at every start, because the drive letter changes
function Write-BoardConfig {
    $lines = 'directories:', "    data: '$((Join-All $UserFolder 'Arduino15').Replace("'", "''"))'", "    user: '$((Join-All $Portable 'Sketches').Replace("'", "''"))'"
    [IO.File]::WriteAllText((Join-All $Settings 'arduino-cli.yaml'), ($lines -join "`n") + "`n")
}

function Install-Addon {
    $package = Find-Package
    if (-not $package) { throw 'aiduino-plus-*.vsix is missing. Unpack the whole zip first, then start Setup again.' }
    $old = Join-All $Settings 'old-aiduino'
    New-Item -ItemType Directory -Force -Path $Plugins, $old | Out-Null
    foreach ($folder in (Join-All $Settings 'extensions'), $Plugins) {
        if (Test-Path -LiteralPath $folder) { Get-ChildItem -LiteralPath $folder -Filter 'aiduino*.vsix' | Move-Item -Destination $old -Force }
    }
    # Unpacked copies that Arduino IDE made itself
    $deployed = Join-All $Settings 'deployedPlugins'
    if (Test-Path -LiteralPath $deployed) { Get-ChildItem -LiteralPath $deployed -Directory -Filter 'aiduino*' | Remove-Item -Recurse -Force }
    Copy-Item -LiteralPath $package.FullName -Destination $Plugins
    return $package.BaseName -replace '^aiduino-plus-', 'Version '
}

# The board tool of Arduino writes how far each download is: "arduino:avr-gcc@7.3.0 12.00 MiB / 35.89 MiB   33.44%"
function Invoke-BoardTool($tool, $options) {
    $start = New-Object Diagnostics.ProcessStartInfo $tool, (($options | ForEach-Object { if ($_ -match '\s') { "`"$_`"" } else { $_ } }) -join ' ')
    $start.UseShellExecute = $false; $start.CreateNoWindow = $true; $start.RedirectStandardOutput = $true; $start.RedirectStandardError = $true
    Say 'Asking Arduino for the list of boards'
    Log "> arduino-cli $($start.Arguments)"; $process = [Diagnostics.Process]::Start($start); $step = $State.steps[$State.current]
    try {
        $errors = $process.StandardError.ReadToEndAsync(); $buffer = New-Object char[] 4096; $rest = ''; $all = ''; $unit = @{ B = 1; KiB = 1KB; MiB = 1MB; GiB = 1GB }
        while ($true) {
            $reading = $process.StandardOutput.ReadAsync($buffer, 0, $buffer.Length)
            while (-not $reading.Wait(300)) { Assert-Going }
            if (-not $reading.Result) { break }
            $lines = ($rest + (New-Object string $buffer, 0, $reading.Result)) -split '[\r\n]+'
            $rest = $lines[-1]
            # The last one may be cut off, but its numbers count if they are complete
            foreach ($line in $lines) {
                if ($line -match '\S' -and $line -ne $said) { $said = $line; Log "  $line" }
                if ($line -match '^(?:Downloading index: )?(\S+) ([\d.]+) ([KMG]?i?B) / ([\d.]+) ([KMG]?i?B) +[\d.]+%') {
                    $culture = [Globalization.CultureInfo]::InvariantCulture
                    if ($step.file -ne $Matches[1]) { $step.number++ }
                    Say 'Downloading' ([double]::Parse($Matches[2], $culture) * $unit[$Matches[3]]) ([double]::Parse($Matches[4], $culture) * $unit[$Matches[5]]) $Matches[1]
                } elseif ($line -match '^Installing (\S+?)(\.\.\.)?$') { Say 'Unpacking' 0 0 $Matches[1] }
                if ($line -match '\S') { $all = $line }
            }
        }
        $process.WaitForExit()
        if ($process.ExitCode) { $problem = "$($errors.Result)".Trim(); throw $(if ($problem) { ($problem -split "`n")[-1] } else { $all }) }
    } finally { if (-not $process.HasExited) { try { $process.Kill() } catch { } } }
}

function Install-Boards {
    $tool = Join-All $IdeFolder 'resources' 'app' 'lib' 'backend' 'resources' $(if ($script:BoardTool) { $BoardTool } else { 'arduino-cli.exe' })
    $config = Join-All $Settings 'arduino-cli.yaml'
    $options = if (Test-Path -LiteralPath $config) { @('--config-file', $config) } else { @() }
    Invoke-BoardTool $tool (@('core', 'update-index') + $options)
    Invoke-BoardTool $tool (@('core', 'install', 'arduino:avr', '--skip-post-install') + $options)
    return 'Uno, Nano and Mega are ready'
}

function Install-Claude {
    $target = Join-All $Plugins 'anthropic.claude-code'
    $new = "$target.new"
    Remove-Folder $new
    [void][IO.Directory]::CreateDirectory($Plugins)
    $own = Find-ClaudeInCode
    $temp = $null
    try {
        if ($own) {
            Copy-Folder $own.FullName $new 'Copying from your VS Code:'
        } else {
            Say 'Looking for the current version'
            $platform = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'win32-arm64' } else { 'win32-x64' }
            $info = Get-WebText ($ClaudeInfo -f $platform) | ConvertFrom-Json
            # A newer version may ask for more than Arduino IDE has
            $needs = [regex]::Match("$($info.engines.vscode)", '\d+\.\d+\.\d+').Value
            if ($needs -and [version]$needs -gt $CodeApi) { $info = Get-WebText ($ClaudeTested -f $platform) | ConvertFrom-Json }
            $hash = [regex]::Match((Get-WebText $info.files.sha256), '[0-9a-fA-F]{64}').Value
            if (-not $hash) { throw 'The download page of Claude Code did not answer as expected. Try again later.' }
            $temp = New-TempFolder
            $file = Join-All $temp 'claude.vsix'
            Save-Web $info.files.download $file 'Downloading' $hash
            Expand-Zip $file $new 'extension/' 'Unpacking Claude Code'
        }
        $version = Get-ClaudeVersion $new
        if (-not $version) { throw 'The copy of Claude Code is not complete. Try again.' }
        Remove-Folder $target
        [IO.Directory]::Move($new, $target)
        return "Version $version. Sign in with your own account in the tab on the right."
    } finally { Remove-Folder $new; Remove-Folder $temp }
}

function Start-Ollama {
    for ($i = 0; $i -lt 60; $i++) {
        Assert-Going
        if (Get-OllamaVersion) { return $true }
        if ($i -eq 0) { $program = Find-Ollama; if (-not $program) { return $false }; Start-Process -FilePath $program -WindowStyle Hidden }
        Start-Sleep -Milliseconds 700
    }
    return $false
}

# Ollama wants to start with Windows. If this setup has installed it, it only runs with Arduino IDE instead.
# An Ollama that was here before is left alone.
function Limit-Ollama {
    if (-not $script:OwnOllama) { return }
    $link = Join-All "$env:APPDATA" 'Microsoft' 'Windows' 'Start Menu' 'Programs' 'Startup' 'Ollama.lnk'
    if ($env:APPDATA -and (Test-Path -LiteralPath $link)) { Remove-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue }
    Get-Process -Name 'ollama app', 'ollama', 'llama-server' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
}

function Install-Ollama {
    if (Start-Ollama) { return }
    if (Find-Ollama) { throw 'Ollama is installed but does not start. Restart the PC, then start Setup again.' }
    $temp = New-TempFolder
    try {
        $file = Join-All $temp 'OllamaSetup.exe'
        Save-Web $OllamaSetup $file 'Downloading'
        Say 'Checking' 0 0 'OllamaSetup.exe'
        $signature = Get-AuthenticodeSignature -LiteralPath $file
        if ($signature.Status -ne 'Valid' -or "$($signature.SignerCertificate.Subject)" -notmatch '\bOllama\b') { throw 'The downloaded file is not signed by Ollama, so it was not started. Get it from ollama.com yourself.' }
        Say 'Installing Ollama'
        try { $process = Start-Process -FilePath $file -ArgumentList '/SILENT', '/NORESTART', '/SUPPRESSMSGBOXES' -PassThru } catch { throw 'This PC does not allow the Ollama installer to start.' }
        while (-not $process.HasExited) { Assert-Going; Start-Sleep -Milliseconds 400 }
    } finally { Remove-Folder $temp }
    $script:OwnOllama = $true
    Say 'Starting Ollama'
    if (-not (Start-Ollama)) { throw 'Ollama does not answer. Restart the PC, then start Setup again.' }
}

# Send JSON to Ollama and read the lines of the answer
function Send-Ollama($route, $body, [scriptblock]$onLine) {
    $request = [Net.HttpWebRequest]::Create("$OllamaUrl$route")
    $request.Proxy = $null; $request.Method = 'POST'; $request.ContentType = 'application/json'
    $request.Timeout = 60000; $request.ReadWriteTimeout = 600000
    $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress -Depth 5))
    $stream = $request.GetRequestStream(); $stream.Write($bytes, 0, $bytes.Length); $stream.Close()
    try { $response = $request.GetResponse() } catch {
        $web = $_.Exception
        while ($web -and -not ($web -is [Net.WebException])) { $web = $web.InnerException }
        if (-not $web -or -not $web.Response) { throw }
        $answer = (New-Object IO.StreamReader $web.Response.GetResponseStream()).ReadToEnd()
        throw "$(try { ($answer | ConvertFrom-Json).error } catch { $answer })"
    }
    try {
        $reader = New-Object IO.StreamReader $response.GetResponseStream()
        $last = ''
        while ($null -ne ($line = $reader.ReadLine())) {
            if ($State.stop) { $request.Abort(); throw 'Stopped.' }
            if (-not $line) { continue }
            $part = $line | ConvertFrom-Json
            if ($part.PSObject.Properties['error']) { throw $part.error }
            if ($part.status -ne $last -and $part.status) { Log "  ollama: $($part.status)" }
            $last = $part.status
            if ($onLine) { & $onLine $part }
        }
        if ($last -ne 'success') { throw 'It stopped before it was done. Try again, it goes on where it stopped.' }
    } finally { $response.Close() }
}

# Straight from Hugging Face into Ollama, without a second copy on the disk. If the connection breaks, it goes on where it stopped.
function Save-Direct($model) {
    $parts = @($model.parts); $total = [long]0; $done = [long]0; $files = @{}
    foreach ($part in $parts) { $total += [long]$part.bytes }
    foreach ($part in $parts) {
        $size = [long]$part.bytes; $digest = "sha256:$($part.sha)"; $files["$($part.path)"] = $digest
        $request = [Net.HttpWebRequest]::Create("$OllamaUrl/api/blobs/$digest"); $request.Proxy = $null; $request.Method = 'HEAD'
        try { $request.GetResponse().Close(); $done += $size; continue } catch { }
        $request = [Net.HttpWebRequest]::Create("$OllamaUrl/api/blobs/$digest")
        $request.Proxy = $null; $request.Method = 'POST'; $request.ContentType = 'application/octet-stream'
        $request.ContentLength = $size; $request.AllowWriteStreamBuffering = $false
        $request.Timeout = 600000; $request.ReadWriteTimeout = 600000
        $target = $request.GetRequestStream()
        $at = [long]0; $tries = 0; $shown = [DateTime]::MinValue; $buffer = New-Object byte[] 1048576
        while ($at -lt $size) {
            $before = $at; $answer = $null
            try {
                $source = Open-Web "$HubSite/$($model.repo)/resolve/main/$([Uri]::EscapeDataString($part.path))"
                $source.ReadWriteTimeout = 60000
                if ($at -gt 0) { $source.AddRange($at) }
                $answer = $source.GetResponse()
                if ($at -gt 0 -and [int]$answer.StatusCode -ne 206) { throw 'Hugging Face cannot go on with this download. Try again.' }
                $reading = $answer.GetResponseStream()
                while (($count = $reading.Read($buffer, 0, $buffer.Length)) -gt 0) {
                    Assert-Going
                    $target.Write($buffer, 0, $count); $at += $count
                    if (([DateTime]::UtcNow - $shown).TotalMilliseconds -gt 200) { $shown = [DateTime]::UtcNow; Say 'Downloading' ($done + $at) $total $part.path; Log-Amount ($done + $at) $total }
                }
            } catch {
                Assert-Going
                if ($at -gt $before) { $tries = 0 }
                $tries++
                if ($tries -gt 5) { $request.Abort(); throw }
                Start-Sleep -Seconds (2 * $tries)
            } finally { if ($answer) { $answer.Close() } }
        }
        $target.Close()
        # Ollama compares the checksum, so a damaged or exchanged file is refused
        $request.GetResponse().Close()
        $done += $size
    }
    Say 'Finishing'
    Send-Ollama '/api/create' @{ model = $model.id; files = $files; stream = $true } $null
}

function Get-Model($model) {
    Install-Ollama
    # The own download of Ollama fails if a repository has a LICENSE file (0.40), and with models that are also there in parts
    try { Get-ModelByOllama $model } catch {
        $bad = @($model.parts | Where-Object { "$($_.sha)" -notmatch '^[0-9a-f]{64}$' })
        if ($State.stop -or -not $model.parts -or $bad.Count -or "$_" -notmatch 'location header|sharded|split gguf|unexpected status code') { throw }
        Save-Direct $model
    }
}

function Get-ModelByOllama($model) {
    $layers = @{}
    Send-Ollama '/api/pull' @{ model = $model.id; stream = $true } {
        param($part)
        if ($part.PSObject.Properties['total'] -and $part.digest) {
            $layers[$part.digest] = @($(if ($part.PSObject.Properties['completed']) { $part.completed } else { 0 }), $part.total)
            $done = 0; $total = 0
            foreach ($layer in $layers.Values) { $done += $layer[0]; $total += $layer[1] }
            Say 'Downloading' $done $total ($model.id -split ':')[-1]; Log-Amount $done $total
        } elseif ($part.status -match 'verif|writing') { Say 'Checking' 0 0 ($model.id -split ':')[-1] }
    }
}

function Install-Model($model) {
    Get-Model $model
    Save-Handover @{ model = $model.id; chat = [bool]$model.chat; suggest = [bool]$model.suggest }
    return "$($model.name) is ready"
}

# The small second one that writes the suggestions
function Install-Helper($model) {
    Get-Model $model
    Save-Handover @{ suggestModel = $model.id }
    return "$($model.name) is ready"
}

# A .gguf file of the user: Ollama gets a copy
function Install-ModelFile($file) {
    Install-Ollama
    $path = $file.path; $size = (Get-Item -LiteralPath $path).Length
    Say 'Reading' 0 $size ([IO.Path]::GetFileName($path))
    $sha = [Security.Cryptography.SHA256]::Create()
    $reading = [IO.File]::OpenRead($path)
    try {
        $hashing = New-Object Security.Cryptography.CryptoStream ([IO.Stream]::Null), $sha, ([Security.Cryptography.CryptoStreamMode]::Write)
        [void](Copy-WithProgress $reading $hashing ($size * 2) 'Reading' 0 ([IO.Path]::GetFileName($path)))
        $hashing.FlushFinalBlock()
    } finally { $reading.Close() }
    $digest = 'sha256:' + (-join ($sha.Hash | ForEach-Object { $_.ToString('x2') }))

    $there = $false
    $request = [Net.HttpWebRequest]::Create("$OllamaUrl/api/blobs/$digest"); $request.Proxy = $null; $request.Method = 'HEAD'
    try { $request.GetResponse().Close(); $there = $true } catch { }
    if (-not $there) {
        $request = [Net.HttpWebRequest]::Create("$OllamaUrl/api/blobs/$digest")
        $request.Proxy = $null; $request.Method = 'POST'; $request.ContentType = 'application/octet-stream'
        $request.ContentLength = $size; $request.AllowWriteStreamBuffering = $false
        $request.Timeout = 600000; $request.ReadWriteTimeout = 600000
        $reading = [IO.File]::OpenRead($path)
        try {
            $stream = $request.GetRequestStream()
            [void](Copy-WithProgress $reading $stream ($size * 2) 'Copying to Ollama:' $size ([IO.Path]::GetFileName($path)))
            $stream.Close()
            $request.GetResponse().Close()
        } finally { $reading.Close() }
    }
    Say 'Finishing'
    $id = [IO.Path]::GetFileNameWithoutExtension($path).ToLowerInvariant() -replace '[^a-z0-9._-]+', '-' -replace '^[^a-z0-9]+|[^a-z0-9]+$', ''
    if (-not $id) { $id = 'my-model' }
    if ($id.Length -gt 60) { $id = $id.Substring(0, 60) }
    Send-Ollama '/api/create' @{ model = $id; files = @{ ([IO.Path]::GetFileName($path)) = $digest }; stream = $true } $null
    Save-Handover @{ model = "${id}:latest"; chat = [bool]$file.chat; suggest = [bool]$file.suggest }
    return "$([IO.Path]::GetFileName($path)) is ready"
}

# Arduino IDE reads this when it starts. Each step adds what it has installed.
function Save-Handover([hashtable]$values) {
    [void][IO.Directory]::CreateDirectory($Settings)
    foreach ($name in $values.Keys) { $script:Handover[$name] = $values[$name] }
    [IO.File]::WriteAllText((Join-All $Settings 'aiduino-setup.json'), ($script:Handover | ConvertTo-Json -Compress))
}

# ----- The File menu, the look and the themes: four small changes in the program folder of Arduino IDE, each with a backup -----

function Get-LookChanges {
    $app = Join-All $IdeFolder 'resources' 'app'
    $compat = [IO.File]::ReadAllText((Join-All $Source 'look' 'webview-compat.js')) | ConvertTo-Json -Compress
    @(
        # The right side for Claude Code and Local AI, the edges of the panels (off at first) and the entries in the File menu
        @{ File = Join-All $app 'lib' 'frontend' 'index.html'; Edits = @(
            , @('<title>Arduino IDE</title>', "<title>Arduino IDE</title><!-- $Mark -->`n  <link rel=`"stylesheet`" href=`"./aiduino-look.css`" id=`"aiduino-look`"><link rel=`"stylesheet`" href=`"./aiduino-side.css`"><script src=`"./aiduino-menu.js`"></script>")) }
        # Colours that this version of the browser engine cannot calculate by itself
        @{ File = Join-All $app 'lib' 'webview' 'pre' 'main.js'; Edits = @(
            @('!function(){"use strict";const e=()=>document.getElementById("active-frame")', "/* $Mark */window.AIDUINO_COMPAT=$compat;!function(){`"use strict`";const e=()=>document.getElementById(`"active-frame`")"),
            @('globalThis.acquireTheiaApi = acquireVsCodeApi;\n', 'globalThis.acquireTheiaApi = acquireVsCodeApi;\n${window.AIDUINO_COMPAT||""}\n')) }
        # A function of the browser engine that is finished but switched off
        @{ File = Join-All $app 'arduino-ide-electron-main.js'; Edits = @(
            @("const os = require('os');", "$(if ($script:Portable) { "require('./aiduino-portable');`n" })const os = require('os');"),
            @("require('./lib/backend/electron-main');", "// $Mark`nrequire('electron').app.commandLine.appendSwitch('enable-blink-features', 'CSSSteppedValueFunctions');`nrequire('./lib/backend/electron-main');")) }
        # The serial plotter wears the theme too. It is a page of its own, everything else works without it.
        @{ File = Join-All (Get-PlotterFolder) 'index.html'; Optional = $true; Edits = @(
            , @('</head>', "<!-- $Mark --><script src=`"/aiduino-themes/plotter.js`"></script></head>")) }
    )
}

function Get-PlotterFolder { Join-All $IdeFolder 'resources' 'app' 'lib' 'backend' 'resources' 'arduino-serial-plotter-webapp' }
function Get-ThemeFolders { (Join-All $IdeFolder 'resources' 'app' 'lib' 'frontend' 'aiduino-themes'), (Join-All (Get-PlotterFolder) 'aiduino-themes') }

# All themes for the window, and what the plotter needs of them: colours, pictures and fonts
function Copy-Themes {
    $from = Join-All $Source 'look' 'themes'
    if (-not (Test-Path -LiteralPath $from)) { return }
    $window, $plotter = Get-ThemeFolders
    foreach ($folder in $window, $plotter) { Remove-Folder $folder }
    Copy-Item -LiteralPath $from -Destination $window -Recurse -Force
    if (-not (Test-Path -LiteralPath (Get-PlotterFolder))) { return }
    [void][IO.Directory]::CreateDirectory($plotter)
    Copy-Item -LiteralPath (Join-All $from 'plotter.js') -Destination $plotter -Force
    Copy-Item -LiteralPath (Join-All $from 'fonts') -Destination $plotter -Recurse -Force
    foreach ($theme in Get-ChildItem -LiteralPath $from -Directory) {
        $style = Join-All $theme.FullName 'plotter.css'
        if (-not (Test-Path -LiteralPath $style)) { continue }
        $to = Join-All $plotter $theme.Name
        [void][IO.Directory]::CreateDirectory($to)
        Copy-Item -LiteralPath $style -Destination $to -Force
        Get-ChildItem -LiteralPath $theme.FullName -Filter '*.webp' | Copy-Item -Destination $to -Force
    }
}

function Test-Changed($text) { return $text.Contains($Mark) -or $text.Contains($OldMark) }

# The text as Arduino delivered it: from the backup if the file is already changed
function Get-Original($file) {
    $text = [IO.File]::ReadAllText($file)
    if (Test-Changed $text) { return [IO.File]::ReadAllText("$file.original") }
    return $text
}

# Arduino IDE keeps its own look. All others wait in File > Appearance.
function Install-Look {
    $results = @()
    foreach ($change in Get-LookChanges) {
        if (-not (Test-Path -LiteralPath $change.File)) {
            if ($change.Optional) { continue }
            throw 'It does not fit this version of Arduino IDE. Everything else works without it.'
        }
        $original = Get-Original $change.File
        $text = $original
        $fits = $true
        foreach ($edit in $change.Edits) {
            # Exactly once, otherwise this is another version of Arduino IDE
            if (($text.Length - $text.Replace($edit[0], '').Length) -ne $edit[0].Length) {
                if ($change.Optional) { $fits = $false; break }
                throw 'It does not fit this version of Arduino IDE. Everything else works without it.'
            }
            $text = $text.Replace($edit[0], $edit[1])
        }
        if (-not $fits) { continue }
        $results += @{ File = $change.File; Original = $original; Text = $text }
    }
    foreach ($result in $results) {
        [IO.File]::WriteAllText("$($result.File).original", $result.Original)
        [IO.File]::WriteAllText($result.File, $result.Text)
    }
    foreach ($name in 'aiduino-look.css', 'aiduino-side.css', 'aiduino-menu.js') { Copy-Item -LiteralPath (Join-All $Source 'look' $name) -Destination (Join-All $IdeFolder 'resources' 'app' 'lib' 'frontend') -Force }
    if ($script:Portable) { Copy-Item -LiteralPath (Join-All $Source 'look' 'portable.js') -Destination (Join-All $IdeFolder 'resources' 'app' 'aiduino-portable.js') -Force }
    Copy-Themes
    return 'In the File menu: Appearance'
}

function Remove-Look {
    foreach ($change in Get-LookChanges) {
        $backup = "$($change.File).original"
        if (-not (Test-Path -LiteralPath $backup)) { continue }
        # After an update of Arduino IDE the file is new, then the backup is outdated
        if (Test-Changed ([IO.File]::ReadAllText($change.File))) { Copy-Item -LiteralPath $backup -Destination $change.File -Force }
        Remove-Item -LiteralPath $backup
    }
    foreach ($name in 'aiduino-look.css', 'aiduino-side.css', 'aiduino-menu.js') {
        $file = Join-All $IdeFolder 'resources' 'app' 'lib' 'frontend' $name
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
    foreach ($folder in Get-ThemeFolders) { Remove-Folder $folder }
}

# ----- Taking it away again. Sketches, Arduino IDE, Ollama and its models stay. -----

function Remove-Addon {
    foreach ($folder in (Join-All $Settings 'extensions'), $Plugins) {
        if (Test-Path -LiteralPath $folder) { Get-ChildItem -LiteralPath $folder -Filter 'aiduino*.vsix' | Remove-Item -Force }
    }
    foreach ($entry in (Join-All $Settings 'deployedPlugins'), $Settings) {
        if (Test-Path -LiteralPath $entry) { Get-ChildItem -LiteralPath $entry -Directory | Where-Object { $_.Name -match '^aiduino-(plus|local)' } | Remove-Item -Recurse -Force }
    }
    return 'Removed'
}

function Remove-Claude {
    Remove-Folder (Join-All $Plugins 'anthropic.claude-code')
    $deployed = Join-All $Settings 'deployedPlugins'
    if (Test-Path -LiteralPath $deployed) { Get-ChildItem -LiteralPath $deployed -Directory -Filter 'anthropic.claude-code*' | Remove-Item -Recurse -Force }
    return 'Removed from Arduino IDE'
}

# ----- All together -----

function Invoke-Setup($choices) {
    $script:Handover = @{}
    $script:OwnOllama = $false
    $plan = @()
    if ($choices.portable) {
        Set-Portable "$($choices.portable)"
        $plan += , @('ide', 'Arduino IDE', { Install-PortableIde })
    }
    if ($choices.remove) {
        $plan += , @('look', 'Themes', { if ($IdeFolder) { Remove-Look }; 'Arduino IDE is as before' })
        if ($choices.claude) { $plan += , @('claude', 'Claude Code', { Remove-Claude }) }
        $plan += , @('addon', 'AI.duino Plus', { Remove-Addon })
        $choices = @{}
    }
    if ($choices.ide) { $plan += , @('ide', 'Arduino IDE', { Install-Ide }) }
    if ($choices.Count -or $choices -isnot [hashtable]) { $plan += , @('addon', 'AI.duino Plus', { $text = Install-Addon; if ($null -ne $choices.useLocal) { Save-Handover @{ enabled = [bool]$choices.useLocal; start = [bool]$choices.start } }; $text }) }
    if ($choices.boards) { $plan += , @('boards', 'Board files', { Install-Boards }) }
    if ($choices.look) { $plan += , @('look', 'Themes', { Install-Look }) }
    if ($choices.claude) { $plan += , @('claude', 'Claude Code', { Install-Claude }) }
    if ($choices.model) { $plan += , @('model', "Local AI: $($choices.model.name)", { Install-Model $choices.model }) }
    if ($choices.helper) { $plan += , @('helper', "Suggestions while you type: $($choices.helper.name)", { Install-Helper $choices.helper }) }
    if ($choices.file) { $plan += , @('model', "Local AI: $([IO.Path]::GetFileName($choices.file.path))", { Install-ModelFile $choices.file }) }
    foreach ($entry in $plan) { [void]$State.steps.Add([hashtable]::Synchronized(@{ id = $entry[0]; name = $entry[1]; status = 'waiting'; text = ''; done = 0; total = 0; file = ''; number = 0 })) }
    $State.running = $true
    $missing = $false
    for ($i = 0; $i -lt $plan.Count; $i++) {
        $State.current = $i
        $step = $State.steps[$i]
        if ($State.stop) { $step.status = 'skipped'; $step.text = 'Stopped'; continue }
        # These two change the program folder, which is not there if step one failed
        if ($missing -and ($script:Portable -or $step.id -in 'boards', 'look')) { $step.status = 'skipped'; $step.text = 'Needs Arduino IDE'; continue }
        $step.status = 'doing'
        try {
            $text = & $plan[$i][2]
            $step.text = "$(@($text)[-1])"; Log "  $($step.text)"; $step.status = 'done'
        } catch {
            $step.text = Friendly $_.Exception; Log "! $($step.text)"
            $step.status = if ($State.stop) { 'skipped' } else { 'failed' }
            if ($step.id -eq 'ide') { $missing = $true }
        }
    }
    Limit-Ollama
    $State.running = $false
    $State.finished = $true
}
