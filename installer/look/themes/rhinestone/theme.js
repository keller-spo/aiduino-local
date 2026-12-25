/*
 * Rhinestone
 * Era and references: 2002 to 2006. Flip phones with glued-on crystals, velour suits, satin, everything with a name on it.
 * Materials: pave crystals, pink metal, plum velour, satin ribbon.
 * Shapes: rows of stones, set by hand along the line of the drawing.
 * Frame: a chain of cut stones around every panel. Every stone is calculated like real cut glass: light goes in, is thrown back by the foil and comes out in colours.
 * Letters: Yellowtail for names, Quicksand for the window, Fira Code for code.
 * Movement: a sweep of light runs through the stones.
 * Nobody else would think of:  1. The stones answer to the mouse like a lamp in a shop window.
 *                              2. Uploading threads a necklace, stone by stone, until the name hangs in the middle.
 *                              3. The number of the line you are in is a stone set in the margin.
 */
AIduinoThemes.define({
    id: 'rhinestone', name: 'Rhinestone', type: 'dark', group: '2000s', words: 'mcbling bling crystals pink metal velour glitter sparkle', mood: 'That is hot. The soldering iron, too.', parts: true,
    art: { text: 0, dim: 0, ground: '#2c0d24', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .98, line: 1.5 }, ui: { family: 'AI Quicksand' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'smooth' }, selection: { text: '#3b0a29' },
    colors: {
        text: '#ffeaf5', dim: '#dba6c4', lines: '#a56c8d', line: '#6a2f52', editor: '#200a1a', frame: '#2c0f24', panel: '#290d21', raised: '#8a2f66', popup: '#270c1f', input: '#17060f', terminal: '#1a0714', terminalText: '#ffd9ec',
        accent: '#ff9ccf', accentHover: '#ffc4e2', onAccent: '#3b0a29', link: '#a9d8ff', selected: '#ffffff', selectedHint: '#ffe3a1', selection: '#ffb9dc', caret: '#ffffff', error: '#ff7f7a', warning: '#ffc86b', ok: '#9cf0c4', status: '#ffeaf5'
    },
    syntax: { text: '#ffeaf5', comment: '#cb93b3', keyword: '#ff9ccf', type: '#a9d8ff', call: '#ffffff', string: '#ffd08a', number: '#c9b3ff', macro: '#ff8f9c', name: '#ffdff0', mark: '#dba6c4' }
});
