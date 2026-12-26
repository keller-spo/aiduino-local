/*
 * Gray Bevel
 * Era and references: office computers around 1995. Property sheets, a taskbar, papers that fly from one folder to another.
 * Materials: grey plastic that exists only as four lines of light and shadow.
 * Shapes: nothing is round. Every edge is two pixels: raised if it can be pressed, sunken if it holds something.
 * Frame: every panel is a window with a title bar, its name, and the three little squares.
 * Letters: Pixelify Sans for titles, a plain narrow sans for the window, Cousine for code.
 * Movement: none. Things are there or they are not. Outlines jump, papers fly.
 * Nobody else would think of:  1. The taskbar shows the open panels as pressed buttons, and a real clock.
 *                              2. The title bar turns grey when you work in another program, like it always did.
 *                              3. An upload throws small sheets of paper from the computer to the board, one for every few percent.
 */
AIduinoThemes.define({
    id: 'gray-bevel', name: 'Gray Bevel', type: 'light', group: 'Old desktops', words: 'windows 95 98 grey classic bevel pixel office', mood: 'Four lines of light and shadow, and everything is a button', parts: true,
    art: { text: 100, dim: 100, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Cousine', size: 1, line: 1.35 }, ui: { family: 'AI Pixelify Sans' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'solid', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false, text: '#ffffff' },
    colors: {
        text: '#000000', dim: '#4a4a4a', lines: '#6b6b6b', line: '#808080', editor: '#ffffff', frame: '#c0c0c0', panel: '#c0c0c0', raised: '#000080', popup: '#ffffff', input: '#ffffff', terminal: '#ffffff', terminalText: '#000000',
        accent: '#000080', accentHover: '#1084d0', onAccent: '#ffffff', link: '#0000d0', selected: '#ffffff', selectedHint: '#ffff00', selection: '#000080', caret: '#000000', error: '#c00000', warning: '#7a5a00', ok: '#006400', status: '#000000'
    },
    syntax: { text: '#000000', comment: '#007000', keyword: '#0000c8', type: '#006f6f', call: '#7a007a', string: '#a02020', number: '#8a4b00', macro: '#606000', name: '#000000', mark: '#303030' }
});
