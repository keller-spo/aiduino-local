/*
 * Skin Player
 * Era and references: 1999 to 2004, music players that looked like a spaceship had melted.
 * Materials: blue grey metal, soft black rubber, green and amber displays.
 * Shapes: nothing is symmetrical. The shell swells where your hand would hold it and is cut away where it is thin.
 * Frame: one moulded piece: a big wheel at the top left, a belly under the editor, a fin at the right.
 * Letters: Audiowide for labels, Overpass Mono for code, Doto for the display.
 * Movement: drawers. Parts slide out of the shell on rails.
 * Nobody else would think of:  1. The display plays your sketch like a track: name, line, and how long you have been at it.
 *                              2. The equalizer dances to your typing, and plays the upload.
 *                              3. The scrollbar is the volume rail.
 */
AIduinoThemes.define({
    id: 'skin-player', name: 'Skin Player', type: 'dark', group: '2000s', words: 'media player skin mp3 equalizer lcd molded metal', mood: 'Now playing: your sketch', parts: true,
    art: { text: 84, dim: 18, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Overpass Mono', size: 1, line: 1.5 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'solid' }, selection: { text: '#101806' },
    colors: {
        text: '#dfeaf2', dim: '#93a9ba', lines: '#5f7688', line: '#2f414f', editor: '#0b1218', frame: '#141e26', panel: '#111a21', raised: '#2c4456', popup: '#0f1920', input: '#070c10', terminal: '#060b08', terminalText: '#b8f58a',
        accent: '#b6f03c', accentHover: '#d2ff70', onAccent: '#101806', link: '#6fd0ff', selected: '#ffffff', selectedHint: '#d2ff70', selection: '#b6f03c', caret: '#ff9d2e', error: '#ff7258', warning: '#ffb84a', ok: '#b6f03c', status: '#dfeaf2'
    },
    syntax: { text: '#dfeaf2', comment: '#7f95a5', keyword: '#ff9d2e', type: '#6fd0ff', call: '#b6f03c', string: '#ffd48a', number: '#ff8fb0', macro: '#c0a8ff', name: '#eef6fb', mark: '#93a9ba' }
});
