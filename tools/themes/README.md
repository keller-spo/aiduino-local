# Making a theme

One theme is one file in `src/`. `node build.mjs` turns it into the files that Arduino IDE loads (`installer/look/themes/<id>/`) and writes the list for the Themes tab.

```
=== theme.js      the idea in a comment, then AIduinoThemes.define({ id, name, type, group, words, mood, art, fonts, caret, selection, colors, syntax })
=== vars.css      values that several layers share, with a short prefix of your own (--gd-gel)
=== frame.css     one section for each layer: art, codeFont, uiFont, frame, panel, tabs, buttons, icons, caret, selection, suggest, terminal, plotter, motion, upload, ambient, extras
=== star.svg      a picture that a style sheet uses as url(svg:star)
=== parts.js      AIduinoThemes.part('<id>', '<layer>', tools => { ... }) for everything that moves or is calculated
```

- `%tab`, `%button`, `%rowon` and so on stand for the long names of Arduino IDE. The list is at the top of `build.mjs`.
- `@font chakra-petch 400 600;` takes a free font from Fontsource (`npm i @fontsource/chakra-petch` in this folder) and calls it `AI Chakra Petch`.
- `tools` in parts.js: `layerNode`, `paint` (canvas that follows the panels), `metal` (program for the graphics card), `job` (box for verify and upload), `splash`, `onPlaces`, `onBusy`, `loop`, `every`, `tone`, `noise`. Whatever you make with them is gone when the layer is switched off.
- `art.text` is how strong the veil behind the code is, `art.dim` beside it, `art.ground` the colour of the veil if the editor colour does not suit the picture.
- Pictures are composed around the code, not covered up. `tools.scene` gives your program `uEdge`, `tools.drawing` a fourth value: the place where code ends. Beside it the picture is loud. Under the code the same picture goes on, but only in tones close to the background. No line and no fog between them. With `art.text: 0` the picture does all of that by itself (Kapow!, Woodblock, Tape Deck).
- The programs that rendered the `art.webp` files are in `art/`.

## What every theme has to keep

- Letters have at least 4.5 : 1 contrast, comments too (`node --test ../../installer/look/test/`).
- Errors, warnings and success stay obvious.
- Nothing in front of the IDE catches a click, and the editor itself is never bent or scaled.
- `tools.calm` (reduce motion) and `tools.light` (performance mode) are respected.
- Own art, public domain or an open licence, listed in `installer/look/themes/CREDITS.md`. No characters, logos or wallpapers of others.
- Its frame, buttons, cursor, list, upload effect and movement are its own. If you can swap them with another theme and nobody notices, it is not done.
