# Docket

Ideas for later. Nothing here has been started.

## Appearance (File > Appearance)

The menu only has Arduino Style and VS Code Style so far. It is unfinished on purpose: this becomes the place for a big theme part.

- **Many more themes**, and room to change a lot more than colours.
- **A nicer cursor and selection**, like in VS Code: the cursor is a softly blinking block on the letter where the next text goes, it glides to the new place instead of jumping, and selected text gets a clean box with rounded corners. It should feel satisfying to click, move and select. (In the editor these are called cursor style, cursor blinking, smooth caret animation and rounded selection.)

## Only one "No thanks" in the installer

The Local AI page ends with two rows, "No thanks, I'll use Claude Code" and "No thanks". That looks wrong, and Claude Code has already been picked or left out two pages before. Make it one row: "No thanks". It leaves the choice for Claude Code as it is.

## Much better quick suggestions

The list that opens while you type (editor quick suggest) is good, but it could be a lot better. A lot has happened there lately. Look for the best open project for code suggestions, check its licence, and see whether it can be tailored to Arduino: boards, pins, installed libraries, typos.

## Linux

First everything gets finished on Windows, then the installer window comes to Linux. The extension itself already runs there. Mac is not planned.

## Graphics cards

- Test on a real AMD Radeon and a real Intel Arc card.

## A new name for the project

It has grown far beyond "local AI for Arduino IDE": Claude Code beside the sketch, local chat and autofill, an exam that ranks models, pin checker, smarter suggestions, themes. It deserves its own name. Before picking one: is it free on GitHub and Open VSX, and does it respect the trademark rules of Arduino? Then change it everywhere at once (repo, extension, installer, menu, settings), so that nobody loses their settings.
