# Changelog

## 5.1.0
* Added to the setup: "Make a portable copy". Arduino IDE, themes, board files, settings, libraries and sketches in one folder that runs from a USB stick or on another PC. Only temporary files land on that PC
* Changed the progress in the setup: total and file in percent, the name of the file, speed and time left, and it says when the connection waits. Board files show their progress too
* Changed: a download in the setup goes on where it was if the connection breaks
* Added a box with the details of each step: addresses, speed, checksums, every file
* Changed: the setup is a zip with Setup.bat again. Windows Defender took a test build of the .exe for a trojan (Bearfoos.B!ml, a guess of its learning model). Its content was the same as here, but a setup that you can read is better anyway
* Changed: Claude Code and Local AI follow the colours of the design. Nothing has to be drawn for that, the colours are worked out and stay readable
* Added a handle on every edge that can be moved, in all designs. The place to grab is 9 pixels wide or more, it was 0
* Changed: an arrow puts Claude Code and Local AI aside instead of an X. Chats and half-written text stay, and the side comes back as wide as it was
* Changed: "Claude Code" and "Local AI" at the bottom open and close their side. The button of Anthropic only showed a message here. The second Claude button above the sketch is gone
* Changed: the picture of a design makes room for Claude Code, so nothing important is behind it. New for Chrome Lily, Afterglow, Silver Thorn, Deep Field, Endless Drive, Gel Drop and Tape Deck. Scene Kid, Form School and Squiggle also change their size to fit
* Added movement: Claude Code slides in and out while the picture moves aside, buttons give way when they are pressed, dialogs and messages come in softly. Off with the calm switch in Themes, or if Windows is set to show no animations
* Changed Last Call, Chrome Lily, Silver Thorn and Garnet Blossom: smaller name of the sketch, solid buttons and board list, less empty space beside Claude Code
* Fixed: the wheel in the setup jumped back all the time
* Fixed: the tab of Local AI stayed on the right although Local AI was switched off

## 5.0.0 (AI.duino Plus)
* Changed the name: AI.duino Local is now AI.duino Plus. Settings, chats and models stay
* Changed: Arduino IDE keeps its own look after the setup. Everything else is a choice in File > Appearance
* Added VS Code Light and VS Code Dark in the Themes tab and in the menu
* Changed the themes: 27 finished designs, among them 12 new ones. The unfinished ones are gone
* Changed: Claude Code and Local AI look the same in every theme, only light or dark follows
* Added a small arrow at the edge that brings Claude Code and Local AI back. Nothing else is left of them when they are closed
* Changed the setup: no page for the look any more, one .exe instead of a zip
* Added to the setup: it says if Arduino IDE, Claude Code or the board files are there already, offers to update an older Arduino IDE, and finds Arduino IDE in any folder through its shortcut
* Added to the setup: update, repair or remove, depending on what it finds. The original AI.duino is replaced, its file is kept
* Added the exam results for 375 chat models and 481 suggestion models (ranking.json)
* Removed the greeting that listed all online models at the first start
* Added a check of the setup on a real Windows (GitHub workflow)

## 4.2.0 (AI.duino Local)
* Changed the setup window: white, step by step with Back and Next, three models to pick from, the search is behind "Choose another model"
* Added the time you wait for an answer to every model. More than about 15 seconds is never recommended
* Added a much better suggestion list: the likely names come first (counted from 9,600 real sketches, no AI), usual values like OUTPUT, 9600 or HIGH, a missing #include is added, and it learns what is taken
* Removed the line of the local model from the suggestion list: it works completely without AI now
* Added start and stop for Local AI: it starts and ends with Arduino IDE and frees the memory (localAi/power.js, localAi/guard.js)
* Added File > AI.duino Local: start, stop, start together with Arduino IDE, use it at all, choose a model
* Added File > Appearance > Themes: 54 themes, each with its own frame, buttons, cursor, selection, suggestion list, letters, upload animation and picture
* Added live previews of all themes, trying one by resting the mouse on it, search, favourites, and one step back
* Added mixing: 20 parts of a theme can be switched off or taken from another theme, saved, sent as a file and loaded
* Added your own picture as the background of any theme
* Added Reduce motion and Performance mode for themes
* Added the theme for the serial plotter
* Added two plain styles in File > Appearance: Arduino Style and VS Code Style
* Added "No thanks" for people who do not want local AI, and a hint to an online AI for PCs that are too weak
* Added "Remove AI.duino Local" to the setup. It replaces undo_look.bat
* Changed the filter for uncensored models: it now shows only those
* Changed: models that are a bit too big for the graphics card may use some normal memory if they stay fast enough
* Changed: Intel Arc cards count as graphics cards
* Changed: no model gets a head start in the recommendations any more
* Fixed: Ollama could fill up to 8 GB of the normal memory with old questions, now at most 0.5 GB for each model
* Fixed: choices were lost when Arduino IDE was closed within a minute
* Removed the installer for macOS

## 4.1.1 (AI.duino Local)
* Fixed: some models from Hugging Face could not be downloaded ("no Location header in response"), among them the ones of Qwen. If Ollama cannot do it, the file is fetched directly and checked

## 4.1.0 (AI.duino Local)
* Added two models at once: a small one for suggestions beside the chat model. The memory check, the colours and the setup window count both
* Added pictures in the Local AI chat: add, paste or drop up to three
* Changed the ranking of models: published test scores from Hugging Face instead of size, age and downloads (localAi/smart.js)
* Added filters for recommendations and search: known makers only, can see pictures, uncensored versions
* Changed the list of models at the top: one part for the chat, one for suggestions, and if both fit together
* Fixed: a remix that calls itself a copy of a known model is now shown under its own maker
* Fixed: one model for chat and suggestions was loaded again each time if the chat used another memory size

## 4.0.0 (AI.duino Local)
* Added Local AI (features/localAi): a chat for Ollama, LM Studio and llama.cpp as a tab on the right, a tab above the sketch or in its own window. Answers arrive word by word
* Added a check of the PC that recommends up to three models from Hugging Face (hub.js), installs Ollama and the model, and adds .gguf files
* Added a search over all .gguf models on Hugging Face
* Added colours for how well a model fits: green fits easily and is fast, orange fits, red is very tight and never recommended
* Added "Put in sketch", which replaces existing functions (placeCode.js)
* Added "Fix this" for compile errors (features/fixThis), for Local AI and Claude Code
* Added the pin checker (features/pinChecker)
* Added a setup window for Windows (installer/Setup.bat): Arduino IDE, Claude Code, local AI, board files without drivers, no administrator rights. It replaces install_windows.bat
* Changed the look: Claude Code and Local AI are tabs at the top of the right side
* Changed: the panel on the right always gets its full width
* Changed: no warning sign and emoji in the status bar when no online model is set up

## 3.5.0 (AI.duino Local)
* Added a look for the window (installer/look): panels with edges, no strip of icons on the right, an X to close Claude Code
* Added the new design of Claude Code: webview-compat.js calculates colours that Chromium 124 cannot calculate
* Added undo_look.bat

## 3.4.0 (AI.duino Local)
* Added a place in the right side bar for the official Claude Code extension
* Added a Windows installer that also copies the Claude Code extension from VS Code
* Changed the themes: tabs like in the themes of Arduino, without lines and accent colour

## 3.3.0 (AI.duino Local)
* Added: Claude Code gets the open sketch with every message, including unsaved changes, cursor and selection (chat/liveSketch.js)
* Changed: Claude Code works in the sketch folder in the normal chat too, but cannot edit there

## 3.2.0 (AI.duino Local)
* Added a smarter suggestion list (features/smartSuggest): typo correction, names without a selected board, and a line from the local model
* Added example sketches from the IDE and the libraries as context for the local model (arduinoOnly.js)
* Added a filter for desktop C++ and unknown functions
* Added a question to turn on Editor Quick Suggestions, which are off in a new Arduino IDE
* Added libraries and cores in the hardware folder of the sketchbook

## 3.1.0 (AI.duino Local)
* Added library reading (libraryContext.js): the local model gets the functions of the included libraries, also for the selected board
* Added a check that removes suggestions with functions or headers that do not exist

## 3.0.0 (AI.duino Local)
First version of the fork, based on AI.duino 2.9.0.
* Added ghost text from local fill-in-the-middle models through Ollama or llama.cpp (localFim.js, localCompletion.js)
* Added five themes (themes/)
* Added learning mode for Claude Code
* Changed Claude Code: runs with limited permissions unless aiduino.claudeCodeFullAccess is on; the prompt goes via stdin
* Changed the update check: looks only at the repository in package.json
* Fixed inline completion never starting in Arduino IDE (sketches have the language "ino")
* Fixed inline completion always using Groq
* Fixed the delay: it now waits for a typing break instead of dropping requests

## 2.9.0
Maintenance release for long-term operation: almost everything that used to need a new release can now be fixed by a provider config update.
* Added provider "Antigravity CLI (≥ v2.9.0)", Google's successor of Gemini CLI, with Google account or Gemini API key login (AI.duino asks before switching Antigravity to the API key)
* Changed Gemini CLI to "Gemini CLI (API key only)": Google ended it for free, Pro and Ultra accounts on June 18, 2026
* Added CLI start options, login commands and error patterns to the provider config, so a changed CLI is fixed by a config update instead of a release (built-in defaults stay as fallback)
* Added model lists reported by the CLIs themselves (Codex CLI, Antigravity CLI), in addition to the fixed lists
* Added Arduino IDE data to the provider config (board detection log lines, arduino-cli and log paths), so an IDE update can be followed by a config update
* Added a hint when a CLI is too old for an option, and a marker for retired providers
* Added a safety check for the provider config: it must stay configuration; changes to hostnames, paths or risky CLI options need a human review
* Added weekly checks of all CLI providers against the real CLIs (GitHub workflow)
* Changed: the provider config stays compatible with older AI.duino versions; they ignore the new fields
* Fixed "Get API key" opening an outdated Gemini page; links now come from the provider config
* Removed a leftover test script

## 2.8.0
Last feature release. From now on AI.duino only gets provider updates; agentic work continues in [Agentuino](https://github.com/NikolaiRadke/Agentuino).
* Added custom semantic anchors: create, edit and delete them in the prompt editor
* Added semantic anchor "Texts in flash (F())"; built-in anchors tell the AI more precisely what is meant
* Added provider "OpenAI-compatible (≥ v2.8.0)" for Lemonade, llama.cpp, vLLM, LocalAI, Jan and others
* Added flash and RAM usage after a successful compile in agentic mode, with a warning when RAM runs low
* Added login detection for CLI agents: "Log in in a terminal" opens the agent's login in the system terminal
* Added weekly provider config check (GitHub workflow) with a tracking issue
* Changed compiling in agentic mode: runs asynchronously (the IDE no longer freezes), uses the IDE's arduino-cli config (libraries of a moved sketchbook are found) and stops on missing libraries
* Changed agentic mode: fixed rules (write requested code directly into the sketch, change nothing for questions and analyses, never upload on its own, install libraries only after asking, stay in the sketch folder), retries keep the agent's session, changes in src/ are detected, other subfolders such as Agentuino's agentuino/ are ignored
* Changed: errors about retired endpoints or models offer a provider config update instead of reporting an invalid API key
* Fixed board detection after long IDE sessions (all IDE logs are scanned); sketch.yaml (default_fqbn) is used when present
* Fixed agentic compile loop retrying when no board is selected or arduino-cli is missing; the chat now says what is missing
* Fixed agentic chat losing the conversation: each chat now continues its own agent session (per chat and sketch), so follow-ups like "yes, please" keep their context
* Fixed agentic runs: the agent works in the same sketch folder that AI.duino compiles; it is told the sketch file name and must not create a new sketch, and files it creates are opened as tabs
* Fixed placeholders with the value 0 in messages (e.g. "0 %")
* Fixed Codex CLI for current versions (sandbox option, sessions via resume)
* Fixed Mistral Vibe for version 3.x (tool approval, sessions)
* Fixed OpenCode: JSON output, sessions, prompt via stdin (long prompts on Windows)
* Fixed missing English labels for advanced semantic anchors
* Provider config 151126: Claude 5.5, GPT-6, Gemini 4 Argon and more

## 2.7.0
* Added Semantic Anchor feature
* Changed update check from package.json to releases for less (annoying) update notifications.

## 2.6.9
* Fixed npm-based providers (Codex CLI, Gemini CLI, OpenCode, Groq Code CLI) not working on Windows — .cmd files can now be launched correctly
* Provider test now recognizes binaries installed at a custom path

## 2.6.8
* Added "CLI Default" model option for Claude Code, Codex CLI and Gemini CLI — omits --model flag so the CLI uses its own default
* Removed misleading model lists for Mistral Vibe, Groq Code CLI and OpenCode; these providers do not support model selection via CLI parameters
* Fixed Codex CLI stdin handling in processProvider.js (options.input was never written to stdin)
* Fixed handleProcessClose to prioritize stdout over stderr warnings (e.g. Node.js deprecation notices)
ls

## 2.6.7
* Added necessary VS Code meta data
* Fixed extension update notifyer button

## 2.6.6
* Fixed stale session error for agentic providers
* Fixed process provider flickering in Windows
* AI.duino runs now in VS Code

## V2.6.5
* Fixed uninstaller bug. Extension now uninstalls from the button in the setting
* Project notes are now disabled by default (Too anoying)
* Extension updates notifications can now be ignored for this version

## V2.6.4
* Added provider test button in settings

## V2.6.3
* Fixed Codex CLI ENAMETOOLONG bug (fix by Casket Pizza)

## V2.6.2
* Fixed Claude Code for Windows bug

## V2.6.1
An urgent bugfix release.

## Bugfixes
* API keys are now stored correctly (V2.6.0 error)
* Added missing locale keys

## V2.6.0
This release focuses on new user-asked features but mainly on agentic coding. 

### Agentic Coding Features
* Added full agentic provider support (Claude Code, Codex CLI, Mistral Vibe, Gemini CLI, OpenCode, Groq Code CLI)
* Added complete local Ollama agentic support (Needs heavy hardware)
* Added process provider binary auto detection
* Added Node.js autodetection for Gemini CLI and Groq Code CLI 

### Other Features
* Added user model selection for every available model with recommendation for beginners
* Added uninstall.json for the Extension Manager extension and updated own uninstaller
* Added project notes
* Added continue in chat option
* Added estimated token limit warning
* Added project-bound chats - each chat is linked to its sketch

### Other
* Last chat can now be deleted
* Refactored huge chat panel to four files
* Forked Groq Code CLI for use with VS Code extensions 
* Cleaned About Panel and locales
* Chat now supports marked code

### Bugfixes
* Autorepairing wrong API key files
* Fixed wrong model name in status bar tooltip
