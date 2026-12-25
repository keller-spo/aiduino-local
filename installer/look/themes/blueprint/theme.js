/*
 * Blueprint
 * Era and references: drawing offices, 1890 to 1970. Cyanotype prints that hung in the workshop.
 * Materials: blue paper with folds and paler edges, white pencil.
 * Shapes: thin lines, extension lines that cross at the corners, arrows, circles with letters in them.
 * Frame: every panel is a part in a drawing, with its real measures in pixels, and a title block at the bottom right.
 * Letters: Rajdhani for the window, Share Tech Mono for code.
 * Movement: lines draw themselves from one end to the other.
 * Nobody else would think of:  1. The dimension lines are true. Drag a panel and the numbers change.
 *                              2. The title block fills in your sketch, the date, the sheet, and the revision goes up with every upload.
 *                              3. The part you are uploading is drawn while it travels.
 */
AIduinoThemes.define({
    id: 'blueprint', name: 'Blueprint', type: 'dark', group: 'Terminals and instruments', words: 'drafting technical drawing grid cyanotype engineering lines', mood: 'Measure twice, upload once', parts: true,
    art: { text: 92, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Share Tech Mono', size: 1.04, line: 1.48 }, ui: { family: 'AI Rajdhani' } },
    caret: { cursorStyle: 'line-thin', cursorBlinking: 'solid' }, selection: { text: '#0a2c5e' },
    colors: {
        text: '#f2f8ff', dim: '#b2cff0', lines: '#7ea8d8', line: '#5f8fc8', editor: '#0e3a78', frame: '#0c346d', panel: '#0d3772', raised: '#2f6cb8', popup: '#0b3066', input: '#092a5a', terminal: '#0c3570', terminalText: '#f2f8ff',
        accent: '#ffffff', accentHover: '#dcebff', onAccent: '#0a2c5e', link: '#ffe28a', selected: '#ffffff', selectedHint: '#ffe28a', selection: '#e6f1ff', caret: '#ffe28a', error: '#ffb0a0', warning: '#ffe28a', ok: '#b8ffd0', status: '#f2f8ff'
    },
    syntax: { text: '#f2f8ff', comment: '#a3c4ec italic', keyword: '#ffffff bold', type: '#a8ecff', call: '#ffe28a', string: '#ffc6a8', number: '#c6f5c0', macro: '#dcc8ff', name: '#f2f8ff', mark: '#b2cff0' }
});
