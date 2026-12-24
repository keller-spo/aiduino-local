# AI.duino Local

An AI workspace for **Arduino IDE 2**: a chat with models that run on your own PC, Claude Code next to it, suggestions that survive typos, and a checker for pins. A fork of [AI.duino](https://github.com/NikolaiRadke/AI.duino) by Monster Maker (Nikolai Radke).

Works with Claude Code. Not made by Anthropic or Arduino.

![Fix this with Local AI](docs/fix-this.png)

## What it does

**Without AI and without an account**

- **Suggestions that survive typos.** `digtalWr` still finds `digitalWrite`. Works without a selected board and with errors in the sketch.
- **Pin checker.** Marks pins that are used twice, cannot dim, are needed for Serial, I2C or SPI, or do not exist. Knows Uno, Nano, Mega, Leonardo, Micro, ESP32 and ESP8266. On other boards it only looks for pins that are used twice.
- **Five themes** and, on Windows, a look with clear panel edges.

**With a model on your PC** (free, private, works offline after the download)

- **It finds the smartest model for your PC.** It reads memory, graphics card and disk, asks the public search of Hugging Face, and recommends up to three models that fit with room to spare. Green means it fits easily and is fast, orange means it fits with less room or slower answers, red means it is very tight. If nothing fits, it says so.
- **Two models at once.** A big one for the chat and a small one (about 1 GB) that writes the suggestions while you type. Both count in the memory check, so they stay loaded together. On a small PC one model does both.
- **Pictures.** Paste a screenshot, or add a photo of your wiring. Works with models that can see pictures; if yours cannot, it offers one that can.
- **Search every `.gguf` model on Hugging Face**, by name or link, with the same colours. Three filters count for the recommendations too: *Show known makers only*, *Can see pictures*, *Show uncensored versions*.
- **A real chat window.** As a tab on the right, or in its own window next to the IDE. Answers appear word by word, chats are sorted by sketch.
- **It sees your sketch:** the open file with unsaved changes, other tabs, the board, the functions of your libraries and what the pin checker found.
- **Put in sketch** replaces the function you already have instead of pasting a second `loop()`. Code that leaves parts out with "..." is refused, because it would delete yours.
- **Ghost text** while you type, Tab accepts it. Desktop C++ and invented library functions are removed.
- **Your own `.gguf` files**, Ollama, LM Studio and llama.cpp.

**With Claude Code** (your own account, from 18 on, paid plan)

- Anthropic's official extension as a tab on the right.

**Fix this.** When a sketch does not compile, one click sends the error and your code to the helper you use.

The other functions of AI.duino (explain, improve, comments, online models) are in the AI.duino menu on the left, see the [original README](docs/README-original.md).

## Install

### Windows

1. Unpack `aiduino-local-install.zip` ("Extract All").
2. Double-click `Setup.bat`, pick what you want, click Install.

![Setup](docs/setup.png)

Everything goes into your own user folder, so no administrator rights are needed. The setup can also:

- install Arduino IDE from Arduino if it is missing,
- get the board files for Uno, Nano and Mega without the USB drivers, which are what asks for an administrator password. Original boards normally work without them, some copies with a CH340 chip need a driver,
- download Claude Code from Open VSX or copy it from your VS Code,
- install Ollama and the model you pick.

Downloads are checked: Arduino IDE and Claude Code by their checksum, Ollama by its signature. If a school or company blocks unknown programs, ask the IT team. By hand, only one file is needed, see below.

The look changes three files of Arduino IDE 2.3.11 and keeps a backup. `undo_look.bat` brings them back. After an update of Arduino IDE it is gone until you run the setup again; everything else stays.

### By hand, Linux and macOS

1. Close Arduino IDE. If the original AI.duino is installed, delete its `aiduino*.vsix` first: both use the same commands.
2. Copy `aiduino-local-4.1.1.vsix` to the `plugins` folder. Create the folder if it is missing.
   - Windows: `C:\Users\<you>\.arduinoIDE\plugins`
   - Linux and macOS: `~/.arduinoIDE/plugins`
3. Start Arduino IDE and open Local AI on the right to pick a model.

## Use

### Local AI

Click "Local AI" in the status bar. The arrow button at the top right opens the chat in its own window. It is shown by Edge or Chrome without address bar and still runs in Arduino IDE: when the IDE closes, the window says so. Without such a browser it opens as a tab above the sketch.

LM Studio: start its server, and its models show up in the list. For a server on another computer, set `aiduino.localChatUrl`.

![Search](docs/search.png)

**How models are ranked.** By published test scores. Hugging Face collects them, and six tests are used: SWE-bench Verified and SWE-bench Pro (fixing bugs), Terminal-Bench 2.0 and 2.1 (working on its own), GPQA (science questions) and MMLU-Pro (knowledge). Nearly all scores come from the makers themselves and nobody has checked them, so they are never used as they are (`out/features/localAi/smart.js`):

1. All tests are put on one scale. Models that took part in several of them connect the tests, like players who have met in several tournaments.
2. A model starts at what its size lets expect, and its scores move it from there. Several tests that agree move it far, a single claim less.
3. Claims of accounts that few people follow count less. Scores from voting over many tries do not count.
4. A remix without tests of its own stays a little behind the model it was made from. A model without any tests is ranked by size and age, and stays behind comparable ones with tests.

Then the PC decides: slow answers, little memory left and strong compression cost points. Without the filter for known makers, everybody is ranked by the same rules. Tests say something about code and thinking in general, there is none for Arduino.

Hugging Face only gets the words of the search, nothing about your PC. Ollama downloads the model straight from Hugging Face, no account needed. If Hugging Face is blocked or offline, a short built-in list from Ollama's own library is used.

![Two models and pictures](docs/two-models-and-pictures.png)

*Example: the picture and the answer were made for this page.*

**Pictures** are made smaller, lose the place and time that phones write into photos, and stay in a folder of the extension until you delete the chat. Small models read error messages and recognise parts quite well. They are weak at following wires, so check every pin yourself.

**Radeon cards under Windows:** Ollama keeps only one model in memory there, so one model does both jobs.

### Ghost text

It uses the model that the setup picked for suggestions. Change it in Local AI > Models. The status bar shows the response time, click it if something is wrong. The model must be able to complete code (fill-in-the-middle, Qwen2.5-Coder family), for example `hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M` for Ollama.

With llama.cpp instead: `llama-server -hf KvcHub/Ki-Complete-1.5B:Q4_K_M --port 8012`

### Suggestion list

Choose "Turn on" when the IDE asks, or tick File > Preferences > Editor Quick Suggestions. Tab or Enter accepts an entry. The ★ line needs the local model; the typo correction works without it.

### Theme

File > Preferences > Theme, then pick one that starts with "AI.duino".

### Claude Code

**The official panel.** `Setup.bat` installs it. By hand: copy the folder `anthropic.claude-code-...` from `.vscode/extensions` to `.arduinoIDE/plugins`. Start Arduino IDE, trust the sketch folder and sign in with your Claude account. It does not update itself here, run the setup again for a newer version. The extension belongs to Anthropic and is not part of this repository. Anthropic does not list Arduino IDE as a supported editor.

**The AI.duino chat.** Install [Claude Code](https://code.claude.com/docs), log in once in a terminal, then choose Claude Code as the model in the AI.duino panel. In the chat, switch on agentic mode to let it edit the sketch.

## Settings

Open the command palette (Ctrl+Shift+P), "Preferences: Open Settings (UI)", and search for `aiduino`.

| Setting | Default | Meaning |
| --- | --- | --- |
| `aiduino.pinChecker` | on | Mark mistakes with pins |
| `aiduino.fixThis` | on | Offer help when a sketch does not compile |
| `aiduino.localChatUrl` | empty | Another OpenAI-compatible server for the chat |
| `aiduino.localCompletionEngine` | `auto` | `ollama`, `llamacpp`, or try both |
| `aiduino.localCompletionUrl` | empty | Server address, if not the default port |
| `aiduino.localCompletionModel` | Ki Complete 1.5B | Ollama model name |
| `aiduino.localCompletionMaxLines` | 8 | Longest suggestion |
| `aiduino.smartSuggest` | on | Typo correction and ★ line in the suggestion list |
| `aiduino.localCompletionArduinoOnly` | on | Example sketches for the model, no desktop C++ |
| `aiduino.localCompletionUseLibraries` | on | Read the included libraries and remove invented functions |
| `aiduino.inlineCompletionDelay` | 200 | Typing break in ms before asking the model |
| `aiduino.openClaudeCodeOnStart` | on | Show the official Claude Code panel at start |
| `aiduino.claudeCodeLearningMode` | off | Claude Code explains its changes |
| `aiduino.claudeCodeFullAccess` | off | Claude Code may run any command without asking |

## Development

```
cd aiduino/extension
node --test test/*.test.js
node themes/build-themes.js
npx @vscode/vsce package --allow-missing-repository --no-dependencies
```

The setup window is `installer/setup`: `steps.ps1` does the work, `setup.ps1` serves the page to this computer only, and `setup.html` takes its rules and model list from the `.vsix`. To add a maker that should count as known, edit `MAKERS` in `out/features/localAi/hub.js`. The built-in list for PCs without a connection is `out/features/localAi/models.json`. To add a board to the pin checker, edit `out/features/pinChecker/boards.js`.

To add a theme, copy a palette in `themes/build-themes.js`. To get update notices from your own releases, add your `repository` to `package.json`.

## License

Apache License 2.0, like the original. AI.duino is copyright 2025-2026 Monster Maker. Changed files are listed in the git history and in [CHANGELOG.md](CHANGELOG.md). Icons of the chat: [Codicons](https://github.com/microsoft/vscode-codicons) by Microsoft, CC BY 4.0.
