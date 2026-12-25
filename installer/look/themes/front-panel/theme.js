/*
 * Front Panel
 * Era and references: engineering workstations of the early nineties. Heavy machines in air conditioned rooms.
 * Materials: thick mauve and teal bars with a wide soft bevel, brass coloured letters, a dock of black glass and metal.
 * Shapes: everything is six pixels thick. Corners are separate pieces, with a cut line where they meet the sides.
 * Frame: windows with resize corners like the real thing, and a dock at the bottom that grows out of the status bar.
 * Letters: IBM Plex Sans Condensed for the window, Overpass Mono for code.
 * Movement: slow and heavy, like a drawer in a steel cabinet.
 * Nobody else would think of:  1. The dock has a working clock with hands and a load meter that shows how fast you type.
 *                              2. The four room buttons in the dock change the colour of the window bars. It keeps the last one.
 *                              3. The corner pieces light up when the mouse is near them, as if you could take them off.
 */
AIduinoThemes.define({
    id: 'front-panel', name: 'Front Panel', type: 'light', group: 'Retro OS', words: 'unix cde workstation teal mauve bevel dock', mood: 'An engineering workstation the size of a fridge', parts: true,
    art: { text: 100, dim: 100, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Overpass Mono', size: 1, line: 1.45 }, ui: { family: 'AI Ibm Plex Sans Condensed' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'solid', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false },
    colors: {
        text: '#101820', dim: '#3d4c58', lines: '#5b6d7a', line: '#7a93a0', editor: '#fbf6e9', frame: '#aeb2c3', panel: '#a8b9c2', raised: '#49727a', popup: '#c6b2a8', input: '#fbf6e9', terminal: '#1d2a33', terminalText: '#e9e2cc',
        accent: '#2f5f68', accentHover: '#49808a', onAccent: '#ffffff', link: '#1d5560', selected: '#ffffff', selectedHint: '#ffe9a8', selection: '#9fc4c8', caret: '#8a2f4a', error: '#a02525', warning: '#7a5200', ok: '#23663a', status: '#101820'
    },
    syntax: { text: '#101820', comment: '#5d6b52', keyword: '#7a2f52', type: '#1d5f68', call: '#2c4a94', string: '#8a4510', number: '#5a3d94', macro: '#6b5a10', name: '#101820', mark: '#39464f' }
});
