/*
 * Level One
 * Era and references: home consoles of the late eighties. A machine with 54 colours and a lot of heart.
 * Materials: pixels, nothing but pixels, all the same size.
 * Shapes: tiles of 16 by 16. A corner is a step.
 * Frame: every panel is built from ground tiles: grass on top, earth at the sides, stone below.
 * Letters: Press Start 2P for titles, Pixelify Sans for the window, Kode Mono for code.
 * Movement: twelve pictures a second, in whole pixels. Nothing fades.
 * Nobody else would think of:  1. A small robot lives on the edge of the editor. It walks to the place where you type.
 *                              2. Every word that you finish gives a bolt. The score is at the top, the high score stays.
 *                              3. An upload is a level: it runs, jumps the gaps, and opens the door.
 */
AIduinoThemes.define({
    id: 'level-one', name: 'Level One', type: 'dark', group: 'Games', words: '8-bit pixel game platformer retro tiles robot sprites', mood: 'Player one, ready', parts: true,
    art: { text: 87, dim: 0, ground: '#161c56', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Kode Mono', size: 1, line: 1.5 }, ui: { family: 'AI Pixelify Sans' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#1a1030' },
    colors: {
        text: '#fcfcfc', dim: '#a8b0e8', lines: '#6a72b8', line: '#343a78', editor: '#141432', frame: '#1c1c44', panel: '#1a1a3e', raised: '#c84c0c', popup: '#101028', input: '#0a0a1e', terminal: '#0c0c22', terminalText: '#fcfcfc',
        accent: '#fcd000', accentHover: '#fce870', onAccent: '#1a1030', link: '#3cbcfc', selected: '#ffffff', selectedHint: '#fcd000', selection: '#fcd000', caret: '#fcfcfc', error: '#fc7460', warning: '#fc9838', ok: '#58d854', status: '#fcfcfc'
    },
    syntax: { text: '#fcfcfc', comment: '#a2a8da', keyword: '#fc8c5c', type: '#3cbcfc', call: '#fcd000', string: '#58d854', number: '#f8a0f8', macro: '#b8b8f8', name: '#fcfcfc', mark: '#a8b0e8' }
});
