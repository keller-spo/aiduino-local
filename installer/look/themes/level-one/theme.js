/*
 * Level One
 * Era and references: a Friday night in the nineties. Everybody is asleep, the television is not. Home consoles with sixteen bits.
 * Materials: a picture tube that glows in a dark room, pixels, dark plastic.
 * Shapes: steps of two pixels. A corner is a step.
 * Frame: windows like the menus of these games, thin and dark, with one light and one dark edge.
 * Letters: Press Start 2P for titles, Pixelify Sans for the window, Kode Mono for code.
 * Movement: twelve pictures a second, in whole pixels. Nothing fades.
 * Nobody else would think of:  1. On the television in the photo runs a real game, drawn for this theme. It plays itself.
 *                              2. When something goes wrong the picture is gone and you see the snow of the old photo.
 *                              3. While you upload, the traveller runs until he reaches the flag.
 * Photo: a television in the dark, from Unsplash, see CREDITS.md. The game is own work.
 */
AIduinoThemes.define({
    id: 'level-one', name: 'Level One', type: 'dark', group: 'Games', words: '16-bit pixel game platformer retro console television crt night 90s', mood: 'One more level, then bed', parts: true,
    art: { text: 0, dim: 0, ground: '#0c0914', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Kode Mono', size: 1, line: 1.5 }, ui: { family: 'AI Pixelify Sans' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#1a0f2c' },
    colors: {
        text: '#f4ecf6', dim: '#b0a0c8', lines: '#7a6a98', line: '#3a2f58', editor: '#0b0814', frame: '#130e22', panel: '#120d20', raised: '#4a3480', popup: '#120d20', input: '#08050f', terminal: '#0c0817', terminalText: '#f4ecf6',
        accent: '#ff9a5c', accentHover: '#ffc08a', onAccent: '#1a0f2c', link: '#7cc8ff', selected: '#ffffff', selectedHint: '#ffd87a', selection: '#ffb878', caret: '#ffd87a', error: '#ff7d7d', warning: '#ffc25c', ok: '#74e0b0', status: '#d8cce8'
    },
    syntax: { text: '#f4ecf6', comment: '#9a8ab8', keyword: '#ff8f8f', type: '#7cc8ff', call: '#ffd87a', string: '#74e0b0', number: '#ffa86a', macro: '#cfa0ff', name: '#fbf6fc', mark: '#b0a0c8' }
});
