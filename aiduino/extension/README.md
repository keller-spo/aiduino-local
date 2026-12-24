# AI.duino Local

A fork of [AI.duino](https://github.com/NikolaiRadke/AI.duino) by Monster Maker (Nikolai Radke) for **Arduino IDE 2**. It adds ghost text from a code model on your own computer, safer Claude Code defaults and five themes.

## What is different from AI.duino

- **Smarter suggestion list.** The list that opens while you type finds names despite typos (`pimM` finds `pinMode`), works without a selected board or with errors in the sketch, and gets a finished line from the local model at the top (★).
- **Only Arduino code.** The model gets a similar example sketch from the IDE or your libraries with every request. Suggestions with desktop C++ or unknown functions are removed.
- **Ghost text from a local model.** Grey suggestions while you type, Tab accepts them. Works with Ollama and llama.cpp, needs no API key and sends nothing online. Suggestions appear while typing anywhere, not only after certain keywords.
- **Knows your libraries.** It reads the headers of the libraries a sketch includes, sends their functions to the model, and removes suggestions that call functions the library does not have.
- **Fixed inline completion.** The original registers it for `cpp` files, but Arduino IDE calls sketches `ino`. It also always asked Groq, whichever provider was selected.
- **The official Claude Code panel on the right.** Anthropic's own extension runs in Arduino IDE too. AI.duino Local puts it in the right side bar and opens it at start. The extension is not included, see below.
- **The look.** On Windows the installer also gives the panels edges and rounded corners, and lets Claude Code use its new design. For this it changes three files in the program folder of Arduino IDE (2.3.11) and keeps a backup. `undo_look.bat` brings them back. After an update of Arduino IDE, run the installer again.
- **Claude Code sees your sketch.** Every message carries the open file with unsaved changes, the cursor line and the selection. A line in the chat shows what it sees.
- **Claude Code with limits.** Claude Code can edit files in the sketch folder in agentic mode, and only read in the normal chat. The original starts it with `--dangerously-skip-permissions`; here that is a setting, off by default.
- **Learning mode** for Claude Code: it explains what it changes and why.
- **Five themes:** Midnight Peach, Deep Teal, Solder Glow, Violet Signal and Bench Paper (light).

Everything else (chat, explain, debug, API providers) works as in the [original README](https://github.com/NikolaiRadke/AI.duino#readme).

## Install

Windows: unpack `aiduino-local-install.zip`, close Arduino IDE and double-click `install_windows.bat`.

By hand:

1. Close Arduino IDE. If the original AI.duino is installed, delete its `aiduino*.vsix` first: both use the same commands.
2. Copy `aiduino-local-3.5.0.vsix` to the `plugins` folder. Create the folder if it is missing.
   - Windows: `C:\Users\<you>\.arduinoIDE\plugins`
   - Linux and macOS: `~/.arduinoIDE/plugins`
3. Start Arduino IDE.

### Ghost text

1. Install [Ollama](https://ollama.com) and run `ollama pull hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M`
2. Open a sketch and type. The status bar shows "Ghost text" and the response time. Click it if something is wrong.

With llama.cpp instead: `llama-server -hf KvcHub/Ki-Complete-1.5B:Q4_K_M --port 8012`

The model must be a fill-in-the-middle model of the Qwen2.5-Coder family. Chat models do not work here.

### Suggestion list

Choose "Turn on" when the IDE asks, or tick File > Preferences > Editor Quick Suggestions. Tab or Enter accepts an entry. The ★ line needs the local model; the typo correction works without it.

### Theme

File > Preferences > Theme, then pick one that starts with "AI.duino".

### Claude Code

**The official panel.** On Windows, `install_windows.bat` copies the Claude Code extension from your VS Code. By hand: copy the folder `anthropic.claude-code-...` from `.vscode/extensions` to `.arduinoIDE/plugins`. Start Arduino IDE, trust the sketch folder and sign in with your Claude account. Run the installer again after VS Code has updated the extension. Anthropic does not list Arduino IDE as a supported editor.

**The AI.duino chat.** Install [Claude Code](https://code.claude.com/docs), log in once in a terminal, then choose Claude Code as the model in the AI.duino panel. In the chat, switch on agentic mode to let it edit the sketch.

## Settings

Open the command palette (Ctrl+Shift+P), "Preferences: Open Settings (UI)", and search for `aiduino`.

| Setting | Default | Meaning |
| --- | --- | --- |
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

To add a theme, copy a palette in `themes/build-themes.js`. To get update notices from your own releases, add your `repository` to `package.json`.

## License

Apache License 2.0, like the original. AI.duino is copyright 2025-2026 Monster Maker. Changed files are listed in the git history and in CHANGELOG.md.
