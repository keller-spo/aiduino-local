/*
 * Silver Thorn
 * Era and references: gothic lettering, chrome tattoos, photocopied flyers with coarse dots.
 * Materials: black, polished chrome, clouds made of dots and crosses.
 * Shapes: thorns. Round bodies that end in needles.
 * Frame: none. The room is black, the sky shows through holes that look like stars.
 * Letters: Pirata One for titles, JetBrains Mono for everything else.
 * Movement: none, on purpose.
 * Nobody else would think of:  1. The window is a black wall and the picture is only visible through the holes in it.
 *                              2. Everything is silver. Only your cursor and what goes wrong is blood red.
 *                              3. The needle above Output fills with red. Its point is the true progress.
 * Picture: supplied by the owner of this project, the sky around it was grown from it. See CREDITS.md.
 */
AIduinoThemes.define({
    id: 'silver-thorn', name: 'Silver Thorn', type: 'dark', group: 'Night', words: 'gothic goth black white chrome thorn star clouds halftone dither blackletter grunge cyber sigil', mood: 'Black thorns, chrome edges', parts: true,
    art: { text: 0, dim: 0, ground: '#000000', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Jetbrains Mono', size: 1.07, line: 1.53 }, ui: { family: 'AI Jetbrains Mono' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'blink' },
    colors: {
        text: '#f2f4f7', dim: '#9ba3b1', lines: '#9ba3b1', line: '#3a3f48', editor: '#000000', frame: '#000000', panel: '#050506', raised: '#2b3240', popup: '#050506', input: '#000000', terminal: '#000000', terminalText: '#d5dae2',
        accent: '#ffffff', accentHover: '#d5dae2', onAccent: '#000000', link: '#d5dae2', selected: '#ffffff', selectedHint: '#ffffff', selection: '#2b3240', caret: '#ff2e4d', error: '#ff5468', warning: '#e9c46a', ok: '#bfe3d0', status: '#f2f4f7'
    },
    syntax: { text: '#d5dae2', comment: '#9ba3b1', keyword: '#ffffff bold', type: '#b4c4dc bold', call: '#f2f4f7', string: '#a7b1c0', number: '#c9bce0', macro: '#9fa9b8', name: '#d5dae2', mark: '#d5dae2' }
});
