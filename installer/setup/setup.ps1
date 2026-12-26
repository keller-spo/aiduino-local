# AI.duino Plus - Setup window. Started by AI.duino Plus Setup.exe or Setup.bat. Apache License 2.0
# Written for Windows PowerShell 5.1, which every Windows 10 and 11 has.
#
# The window is a page that this script serves to this computer only (127.0.0.1) and that
# Edge shows without address bar. A random key in the address keeps other programs out.
param(
    [string]$UserFolder = $env:USERPROFILE,
    [string]$LocalData = $env:LOCALAPPDATA,
    [string]$Source = '',
    [string]$IdeFolder = '',
    [string]$Test = '',     # file with other addresses, for the tests
    [switch]$Quiet          # started by the .exe: there is no console, the .exe says what an exit code means
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Source) { $Source = Split-Path -Parent $here }

# Some schools allow only simple commands. Then the main part is still possible.
if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') {
    $plugins = "$UserFolder\.arduinoIDE\plugins"
    New-Item -ItemType Directory -Force -Path $plugins | Out-Null
    Remove-Item -Path "$plugins\aiduino*.vsix" -Force -ErrorAction SilentlyContinue
    Copy-Item -Path "$Source\aiduino-plus-*.vsix" -Destination $plugins -Force
    Write-Host ''
    Write-Host ' This PC limits what scripts may do, so only AI.duino Plus was installed.'
    Write-Host ' Restart Arduino IDE. For Claude Code and local AI, ask your IT team.'
    exit $(if ($Quiet) { 20 } else { 0 })
}

. (Join-Path $here 'steps.ps1')
$places = @{ Source = $Source; UserFolder = $UserFolder; LocalData = $LocalData; IdeFolder = $IdeFolder; Test = $null }
if ($Test) {
    $places.Test = @{}
    ([IO.File]::ReadAllText($Test) | ConvertFrom-Json).PSObject.Properties | ForEach-Object {
        $places.Test[$_.Name] = if ($_.Name -eq 'IdeFiles') { @{ exe = $_.Value.exe; zip = $_.Value.zip } } else { $_.Value }
    }
}
Set-Places $places

$package = Find-Package
if (-not $package) {
    Write-Host ' aiduino-plus-*.vsix is missing. Unpack the whole zip first, then start Setup again.' -ForegroundColor Yellow
    exit 1
}

# The page uses the same colours, icons, model list and rules as the chat in Arduino IDE
function Get-Page($key) {
    $zip = [IO.Compression.ZipFile]::OpenRead($package.FullName)
    $parts = @{ key = $key; nonce = [guid]::NewGuid().ToString('N') }
    try {
        foreach ($entry in @{ css = 'page/page.css'; icons = 'page/icons.json'; parts = 'page/parts.js'; models = 'models.json'; advisor = 'advisor.js'; smart = 'smart.js'; hub = 'hub.js'; ranking = 'ranking.js'; built = 'ranking.json' }.GetEnumerator()) {
            $file = $zip.GetEntry("extension/out/features/localAi/$($entry.Value)")
            $reader = New-Object IO.StreamReader $file.Open()
            $parts[$entry.Key] = $reader.ReadToEnd(); $reader.Close()
        }
    } finally { $zip.Dispose() }
    $page = [IO.File]::ReadAllText((Join-Path $here 'setup.html'))
    foreach ($name in $parts.Keys) { $page = $page.Replace("{{$name}}", $parts[$name]) }
    return $page
}

$State = [hashtable]::Synchronized(@{ log = [Collections.ArrayList]::Synchronized((New-Object Collections.ArrayList)); steps = [Collections.ArrayList]::Synchronized((New-Object Collections.ArrayList)); current = 0; running = $false; finished = $false; stop = $false; error = '' })
$key = -join ((1..2) | ForEach-Object { [guid]::NewGuid().ToString('N') })
$listener = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback), 0
$listener.Start()
$port = $listener.LocalEndpoint.Port
$worker = $null

function Start-Work($choices) {
    # A second thread, so that the window goes on showing the progress
    $space = [runspacefactory]::CreateRunspace()
    $space.ApartmentState = 'STA'; $space.Open()
    $script:worker = [powershell]::Create()
    $worker.Runspace = $space
    [void]$worker.AddScript({
        param($steps, $places, $State, $choices)
        try {
            . $steps
            Set-Places $places
            $script:State = $State
            if (-not $choices.ide -and -not $choices.portable) { $script:IdeFolder = Find-Ide }
            Invoke-Setup $choices
        } catch { $State.error = "$($_.Exception.Message)"; $State.running = $false; $State.finished = $true }
    }).AddArgument((Join-Path $here 'steps.ps1')).AddArgument($places).AddArgument($State).AddArgument($choices)
    [void]$worker.BeginInvoke()
}

function Select-ModelFile {
    Add-Type -AssemblyName System.Windows.Forms
    $front = New-Object Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }
    $dialog = New-Object Windows.Forms.OpenFileDialog -Property @{ Title = 'Pick a model file'; Filter = 'Model files (*.gguf)|*.gguf' }
    try { if ($dialog.ShowDialog($front) -eq 'OK') { return $dialog.FileName } } finally { $front.Dispose() }
}

function Select-Folder {
    Add-Type -AssemblyName System.Windows.Forms
    $front = New-Object Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }
    $dialog = New-Object Windows.Forms.FolderBrowserDialog -Property @{ Description = 'Where should the portable copy go?'; ShowNewFolderButton = $true }
    try { if ($dialog.ShowDialog($front) -eq 'OK') { return $dialog.SelectedPath } } finally { $front.Dispose() }
}

function Read-ModelFile($path) {
    if (-not $path) { return @{ none = $true } }
    $stream = [IO.File]::OpenRead($path)
    try { $start = New-Object byte[] 4; [void]$stream.Read($start, 0, 4); $size = $stream.Length } finally { $stream.Close() }
    if ([Text.Encoding]::ASCII.GetString($start) -ne 'GGUF') { return @{ error = 'This is not a .gguf model file.' } }
    if ($path -match '-\d{5}-of-\d{5}\.gguf$') { return @{ error = 'This model has several parts. Add it later in Arduino IDE: Local AI, Models, Pick a .gguf file.' } }
    return @{ path = $path; name = [IO.Path]::GetFileName($path); sizeGB = $size / 1e9 }
}

function Get-Answer($method, $route, $body) {
    switch ("$method $route") {
        'GET /' { return @{ type = 'text/html; charset=utf-8'; text = Get-Page $key } }
        'GET /facts' { $facts = Get-Facts; $facts.open = [bool](Get-Process -Name 'Arduino IDE' -ErrorAction SilentlyContinue); return @{ json = $facts } }
        # The window asks with the number of lines that it has already, and gets the newest of the others
        { $_ -in 'GET /state', 'POST /state' } {
            $count = $State.log.Count; $from = if ($body) { [int]($body | ConvertFrom-Json).after } else { $count }
            $log = @(for ($i = [math]::Max($from, $count - 120); $i -lt $count; $i++) { $State.log[$i] })
            return @{ json = @{ steps = @($State.steps | ForEach-Object { @{ id = $_.id; name = $_.name; status = $_.status; text = $_.text; done = $_.done; total = $_.total; file = $_.file; number = $_.number } }); running = $State.running; finished = $State.finished; error = $State.error; log = $log; logged = $count } }
        }
        'POST /install' {
            if ($State.running) { return @{ json = @{ ok = $true } } }
            $choices = $body | ConvertFrom-Json
            if (-not $choices.portable -and (Get-Process -Name 'Arduino IDE' -ErrorAction SilentlyContinue)) { return @{ json = @{ open = $true } } }
            $State.steps.Clear(); $State.log.Clear(); $State.finished = $false; $State.stop = $false; $State.error = ''; $State.running = $true
            Start-Work $choices
            return @{ json = @{ ok = $true } }
        }
        'POST /stop' { $State.stop = $true; return @{ json = @{ ok = $true } } }
        'POST /pick' {
            try { $picked = Read-ModelFile $(if ($places.Test) { $places.Test.ModelFile } else { Select-ModelFile }) } catch { $picked = @{ error = "$($_.Exception.Message)" } }
            return @{ json = $picked }
        }
        'POST /folder' {
            $folder = if ($places.Test) { $places.Test.PickFolder } else { Select-Folder }
            return @{ json = $(if ($folder) { Get-PlaceFacts $folder $folder } else { @{ none = $true } }) }
        }
        'POST /show' {
            $folder = "$(($body | ConvertFrom-Json).folder)"
            if ($folder -and (Test-Path -LiteralPath (Join-Path $folder 'Arduino IDE') -PathType Container)) { Start-Process -FilePath 'explorer.exe' -ArgumentList "`"$folder`"" }
            $script:done = $true
            return @{ json = @{ ok = $true } }
        }
        'POST /hub' {
            # The page asks Hugging Face itself. If the browser may not, for example because of a proxy, it is asked here.
            $path = "$(($body | ConvertFrom-Json).path)"
            if ($path -eq 'ranking') { try { return @{ type = 'application/json; charset=utf-8'; text = Get-WebText $RankingUrl } } catch { return @{ json = @{ error = Friendly $_.Exception } } } }
            if ($path -notmatch '^/api/(models[/?][\w\-./?=&%\[\]+]*|datasets/[\w\-.]+/[\w\-.]+/leaderboard\?base_model=false)$' -or $path.Contains('..')) { return @{ json = @{ error = 'Wrong address' } } }
            try { return @{ type = 'application/json; charset=utf-8'; text = Get-WebText "$HubSite$path" } }
            catch { return @{ json = @{ error = $(if ($_.Exception.GetBaseException().Message -match '\b40[14]\b') { 'This model does not exist or is not public.' } else { Friendly $_.Exception }) } } }
        }
        'POST /start' {
            $ide = Find-Ide
            if ($ide) { Start-Process -FilePath (Join-Path $ide 'Arduino IDE.exe') }
            $script:done = $true
            return @{ json = @{ ok = [bool]$ide } }
        }
        'POST /close' { $script:done = $true; return @{ json = @{ ok = $true } } }
        default { return $null }
    }
}

# One request of the page. Only what the page needs: no other host, no other origin, always with the key.
function Receive-Request($client) {
    $client.ReceiveTimeout = 400; $client.SendTimeout = 5000
    $stream = $client.GetStream()
    $bytes = New-Object IO.MemoryStream
    $buffer = New-Object byte[] 8192
    $headEnd = -1; $length = 0; $head = ''
    while ($true) {
        $count = $stream.Read($buffer, 0, $buffer.Length)
        if ($count -le 0) { break }
        $bytes.Write($buffer, 0, $count)
        if ($bytes.Length -gt 100000) { return }
        if ($headEnd -lt 0) {
            $text = [Text.Encoding]::ASCII.GetString($bytes.ToArray())
            $headEnd = $text.IndexOf("`r`n`r`n")
            if ($headEnd -ge 0) {
                $head = $text.Substring(0, $headEnd)
                $length = [int][regex]::Match($head, '(?im)^Content-Length:\s*(\d+)').Groups[1].Value.PadLeft(1, '0')
            }
        }
        if ($headEnd -ge 0 -and $bytes.Length -ge $headEnd + 4 + $length) { break }
    }
    if ($headEnd -lt 0) { return }
    $first = $head.Split("`n")[0].Trim().Split(' ')
    $address = [uri]"http://127.0.0.1$($first[1])"
    $fromHere = $head -match "(?im)^Host:\s*127\.0\.0\.1:$port\s*$"
    $origin = [regex]::Match($head, '(?im)^Origin:\s*(\S+)').Groups[1].Value
    $status = '200 OK'; $answer = $null
    if (-not $fromHere -or ($origin -and $origin -ne "http://127.0.0.1:$port") -or $address.Query -cne "?key=$key") {
        $status = '403 Forbidden'; $answer = @{ type = 'text/plain'; text = 'Start the setup again.' }
    } else {
        try { $answer = Get-Answer $first[0] $address.AbsolutePath ([Text.Encoding]::UTF8.GetString($bytes.ToArray(), $headEnd + 4, $length)) }
        catch { $status = '500 Error'; $answer = @{ json = @{ error = "$($_.Exception.Message)" } } }
        if (-not $answer) { $status = '404 Not Found'; $answer = @{ type = 'text/plain'; text = '' } }
    }
    $type = if ($answer.type) { $answer.type } else { 'application/json; charset=utf-8' }
    $content = [Text.Encoding]::UTF8.GetBytes([string]$(if ($answer.ContainsKey('json')) { $answer.json | ConvertTo-Json -Compress -Depth 6 } else { $answer.text }))
    $lines = "HTTP/1.1 $status", "Content-Type: $type", "Content-Length: $($content.Length)", 'Cache-Control: no-store', 'Referrer-Policy: no-referrer', 'X-Frame-Options: DENY', 'Connection: close', '', ''
    $start = [Text.Encoding]::ASCII.GetBytes($lines -join "`r`n")
    $stream.Write($start, 0, $start.Length); $stream.Write($content, 0, $content.Length); $stream.Flush()
}

$url = "http://127.0.0.1:$port/?key=$key"
Write-Host ''
Write-Host ' The setup is open in its own window. Leave this one open until you are done.'
if ($places.Test) { Write-Host "URL $url" } else {
    $edge = @("${env:ProgramFiles(x86)}", "$env:ProgramFiles", "$env:LOCALAPPDATA") | Where-Object { $_ } | ForEach-Object { "$_\Microsoft\Edge\Application\msedge.exe", "$_\Google\Chrome\Application\chrome.exe" } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if ($edge) { Start-Process -FilePath $edge -ArgumentList "--app=$url", '--window-size=760,760', '--no-first-run' } else { Start-Process $url }
}

$done = $false
$seen = [DateTime]::UtcNow
try {
    # Ends when the page says so, or when the window has been closed for a while
    while (-not $done -and ($State.running -or ([DateTime]::UtcNow - $seen).TotalSeconds -lt $(if ($places.Test) { 30 } else { 90 }))) {
        if (-not $listener.Pending()) { Start-Sleep -Milliseconds 40; continue }
        $client = $listener.AcceptTcpClient()
        try { Receive-Request $client; $seen = [DateTime]::UtcNow } catch { } finally { $client.Close() }
    }
} finally {
    $listener.Stop()
    if ($worker) { $worker.Dispose() }
}
