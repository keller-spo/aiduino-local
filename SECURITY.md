# Security

## Found a problem?

Please open an [issue](https://github.com/keller-spo/aiduino-plus/issues) and say what happens and how to repeat it. If it would help an attacker to read it there, use "Report a vulnerability" on the Security tab instead. Only the newest version gets fixes.

## What leaves your PC, and what does not

- **Suggestion list, pin checker, themes:** nothing leaves your PC.
- **Local AI:** your sketch and your questions stay on your PC. Hugging Face gets the words of a model search and the names of the models, Ollama downloads the model from there.
- **Claude Code and the online models:** they get what you ask and the code that belongs to it, under the terms of the maker you picked.
- **No statistics:** this project collects nothing about you.

## How it works on your PC

- The setup asks for no administrator rights and writes only into your own user folder.
- A portable copy keeps everything in its own folder, also API keys and the sign-in of Claude Code. Whoever has the folder has them too.
- Downloads are checked: Arduino IDE and Claude Code by their checksum, Ollama by its signature.
- The setup window and the window of Local AI are pages that only your own PC can open. Each has a random key in its address.
- Three files of Arduino IDE are changed for the themes. A copy of the originals is kept and put back when you remove AI.duino Plus.
- API keys for online models are in `~/.aiduino`, readable only for you.
- Claude Code asks before it changes files or runs a command, unless you switch on `aiduino.claudeCodeFullAccess`.
- The setup is a folder with plain scripts that you can read, no packed program. It is not signed, because a certificate costs money every year, so Windows may warn. Compare the zip with `SHA256SUMS.txt` of the release, or build it yourself with `tools/release/build.sh`.
