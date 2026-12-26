<p align="center"><img src="docs/hero.webp" alt="AI.duino Plus: Arduino IDE 2 in several designs" width="100%"></p>

<p align="center">
<a href="https://github.com/keller-spo/aiduino-plus/releases/latest"><b>Download for Windows</b></a> &nbsp;·&nbsp;
<a href="#what-you-get">What you get</a> &nbsp;·&nbsp;
<a href="#27-designs">Designs</a> &nbsp;·&nbsp;
<a href="#install">Install</a> &nbsp;·&nbsp;
<a href="#how-models-are-ranked">Which model is best?</a>
</p>

AI.duino Plus adds to **Arduino IDE 2** what is missing there: an AI that runs on your own PC, Claude Code beside your sketch, a suggestion list that forgives typos, and a checker for pins. Arduino IDE keeps its own look until you pick another one.

Free, open source, no administrator rights needed. A fork of [AI.duino](https://github.com/NikolaiRadke/AI.duino) by Monster Maker (Nikolai Radke). Not made by Arduino or Anthropic.

![A compile error, explained and fixed by Local AI](docs/fix-this.png)

## What you get

| | | Needs |
| --- | --- | --- |
| **Better suggestions** | `digtalWr` still finds `digitalWrite`. Likely names come first, missing `#include` lines are added, and it works without a selected board. | nothing |
| **Pin checker** | Marks pins that are used twice, cannot dim or do not exist, before you upload. | nothing |
| **Themes** | The original look, VS Code Light and Dark, and 27 designs for the whole window. | nothing |
| **Local AI** | A chat that sees your sketch, reads photos of your wiring and puts code in the right place. Free, private, works offline. | about 16 GB of memory or a graphics card |
| **Ghost text** | Whole lines appear while you type, Tab accepts them. | about 8 GB of memory |
| **Fix this** | One click sends a compile error and your code to the AI you use. | an AI |
| **Claude Code** | The official extension by Anthropic as a tab on the right. | your own account with a paid plan, 18 or older |

Claude Code and Local AI sit on the right and take the colours of your theme. Put them aside with the arrow, your chats stay, and a small arrow at the edge brings them back.

## 27 designs

**File > Appearance > Themes.** Each one changes the whole window: frame, buttons, cursor, suggestion list, letters, and what happens while you upload. The pictures are built around your code, so it stays readable.

![All 27 designs](docs/designs.webp)

Every part can come from another design: mix them, change the colours, use your own picture, save it and send it to a friend. For a calm window there are Reduce motion and Performance mode.

![The Themes tab](docs/themes-tab.webp)

## Install

### Windows

1. Download **AI.duino-Plus-5.1.0.zip** from [Releases](https://github.com/keller-spo/aiduino-plus/releases/latest). Right-click it, "Extract All".
2. Close Arduino IDE, double-click **Setup.bat** in the folder and go through it with Next.

![The setup](docs/setup.webp)

It looks at your PC first. What is there already is not installed again, and Local AI is only offered if your PC can run it. Everything goes into your own user folder, or into one folder that you can [take with you](#portable-everything-in-one-folder).

Windows may say that it does not know this program, because it is not signed. Click "More info", then "Run anyway". If your school or company does not allow that, ask the IT team.

**Update or remove:** start the setup again.

<details>
<summary>What the setup can install, and how it is checked</summary>

- **Arduino IDE 2.3.11** from Arduino, if you do not have it. The themes are made for this version, everything else works with others too.
- **Files for Uno, Nano and Mega** without the USB drivers, which are what asks for an administrator password. Original boards normally work without them, some copies with a CH340 chip need a driver.
- **Claude Code** from Open VSX, or a copy from your VS Code.
- **Ollama** and the model you pick.

Arduino IDE and Claude Code are checked by their checksum, Ollama by its signature. The themes change three files of Arduino IDE, or four with the serial plotter, and keep a copy of the originals. After an update of Arduino IDE they are gone until you run the setup again.
</details>

### Portable: everything in one folder

For a USB stick, or a PC where you cannot install anything:

1. Start the setup and pick **Make a portable copy**. Nothing on this PC changes.
2. Zip the folder "AI.duino Plus Portable", copy the zip to the other PC and unpack it there, for example on the desktop.
3. Double-click **Start AI.duino Plus** in the folder.

Arduino IDE, the themes, the files for Uno, Nano and Mega, your settings, libraries and sketches are all inside, and it runs on 64 bit Windows. Only temporary files, like a sketch that you did not save, land on the other PC. Local AI is not, the models are too big. Claude Code is a choice: your sign-in is then kept in the folder, so do not give it to others and sign out on a stick that you could lose.

At a school or company, ask first if you may run your own programs. If they are blocked, only the IT team can allow it.

### Linux, or by hand

Copy `aiduino-plus-5.1.0.vsix` from [Releases](https://github.com/keller-spo/aiduino-plus/releases/latest) to `~/.arduinoIDE/plugins` (Windows: `C:\Users\<you>\.arduinoIDE\plugins`), create the folder if it is missing, and start Arduino IDE. If the original AI.duino is there, delete its `aiduino*.vsix` first. The setup window and the themes are only for Windows so far.

## Local AI

Click **Local AI** in the status bar. It works with Ollama, LM Studio and llama.cpp. It starts and ends with Arduino IDE, and **File > Local AI** stops it at any time, for example to free the memory for a game.

![A photo of a wiring in the chat](docs/two-models-and-pictures.png)

*Example: the picture and the answer were made for this page.*

- Two models can run side by side: a big one for the chat and a small one for ghost text.
- "Put in sketch" replaces the function you already have. It does not paste a second `loop()`.
- Pictures lose the place and time that phones write into them, and stay on your PC. Small models are weak at following wires, so check every pin yourself.
- You can search every `.gguf` model on Hugging Face, or use a file of your own.

### How models are ranked

By an exam with Arduino tasks, not by a list that somebody has picked by hand:

1. **Scan.** Every `.gguf` model on Hugging Face is looked at. Broken, copied, empty and special ones are left out. Published tests, size, age and the model it was made from give an estimate, and that decides who gets a place in the exam: the best for each size, by known and by unknown makers, with and without filters against certain questions.
2. **Exam.** Chat models write and repair whole sketches, suggestion models fill gaps in sketches. The code is compiled and run on a simulated Arduino, and only what it does counts. Hard tasks count double.
3. **Ranking.** The exam decides. If two models are nearly equal, published tests can turn them around. Less than about 8 of 100 points between two models can be luck.
4. **Your PC.** Setup compares the finished list with your PC: Does the model fit? Is a normal answer there within about 15 seconds? Do your filters allow it? Then the one with the most points wins.

The list is [ranking.json](ranking.json), and how all of this works is in [scan](scan/README.md). If the list has nothing for your filters, Hugging Face is searched directly, and published tests decide. Models with files above 12.5 GB were too big for the machines of the exam, they are marked.

Hugging Face only gets the words of the search and the names of the models, nothing about your PC. Ollama downloads the model straight from Hugging Face, no account needed.

<details>
<summary>Graphics cards</summary>

Nvidia cards work, Radeon and Intel Arc cards should. Nobody has tested this project on a real Radeon or Arc card so far. If you have one, please open an issue and tell how it went. On Radeon cards under Windows, Ollama keeps only one model in memory, so one model does both jobs.
</details>

## Claude Code

The setup installs it. Start Arduino IDE, trust the sketch folder and sign in with your own Claude account. It does not update itself here, run the setup again for a newer version. The extension belongs to Anthropic and is not part of this repository. Anthropic does not list Arduino IDE as a supported editor.

## More

<details>
<summary>All settings</summary>

Command palette (Ctrl+Shift+P), "Preferences: Open Settings (UI)", then search for `aiduino`.

| Setting | Default | Meaning |
| --- | --- | --- |
| `aiduino.pinChecker` | on | Mark mistakes with pins |
| `aiduino.fixThis` | on | Offer help when a sketch does not compile |
| `aiduino.localAiEnabled` | on | Use Local AI at all |
| `aiduino.localAiStartWithIde` | on | Start Local AI together with Arduino IDE |
| `aiduino.localChatUrl` | empty | Another OpenAI-compatible server for the chat |
| `aiduino.localCompletionEngine` | `auto` | `ollama`, `llamacpp`, or try both |
| `aiduino.localCompletionUrl` | empty | Server address, if not the default port |
| `aiduino.localCompletionModel` | empty | Ollama model for the suggestions. Empty: the one from Local AI > Models |
| `aiduino.localCompletionMaxLines` | 8 | Longest suggestion |
| `aiduino.smartSuggest` | on | Better suggestion list: likely names on top, typo correction, usual values, missing `#include` |
| `aiduino.localCompletionArduinoOnly` | on | Example sketches for the model, no desktop C++ |
| `aiduino.localCompletionUseLibraries` | on | Read the included libraries and remove invented functions |
| `aiduino.inlineCompletionDelay` | 200 | Typing break in ms before asking the model |
| `aiduino.openClaudeCodeOnStart` | on | Show the official Claude Code panel at start |
| `aiduino.claudeCodeLearningMode` | off | Claude Code explains its changes |
| `aiduino.claudeCodeFullAccess` | off | Claude Code may run any command without asking |
</details>

<details>
<summary>The menu of the original AI.duino</summary>

Explain code, improve code, add comments, online models from many makers: all of it is still there, in the AI menu on the left. See the [original README](docs/original/README.md) and its [help](docs/original/HELP.md).
</details>

<details>
<summary>Build it yourself</summary>

```
node --test aiduino/extension/test/*.test.js installer/look/test/*.test.js
tools/release/build.sh release
```

The second line makes the `.zip` and the `.vsix` (Linux, needs `node` and `zip`). [windows-check.yml](.github/workflows/windows-check.yml) tries the setup on a real Windows.

| Folder | What is in it |
| --- | --- |
| `aiduino/extension` | The extension: Local AI, suggestions, pin checker, and the original AI.duino |
| `installer/setup` | The setup window |
| `installer/look` | Themes, menu entries and the right side |
| `tools/themes` | [How a design is made](tools/themes/README.md) |
| `scan` | [The exam for the models](scan/README.md) |

Inside, names still start with `aiduino`, so that settings of older versions keep working.
</details>

[What changed](CHANGELOG.md) · [Security and privacy](SECURITY.md) · [Ideas for later](ROADMAP.md)

## Licence and thanks

Apache License 2.0, like the original. AI.duino is copyright 2025-2026 Monster Maker (Nikolai Radke), without whom this would not exist. Changed files are listed in the git history.

Icons of the chat: [Codicons](https://github.com/microsoft/vscode-codicons) by Microsoft, CC BY 4.0. Pictures and fonts of the designs: [CREDITS](installer/look/themes/CREDITS.md). Arduino is a trademark of Arduino SA, Claude of Anthropic. This project belongs to neither of them.
