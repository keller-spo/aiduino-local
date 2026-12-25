/*
 * Morning Dew
 * Era and references: 2004 to 2011. Weather pages, water adverts, phones that thought the future would be green and wet.
 * Materials: water in glass tubes, leaves with a wax shine, drops.
 * Shapes: tubes with round ends, leaves with one sharp and one round corner.
 * Frame: glass tubes run around every panel. They are filled with water, and air bubbles rise in the upright ones.
 * Letters: Outfit for the window, Spline Sans Mono for code.
 * Movement: swells and rises, like something that floats up.
 * Nobody else would think of:  1. The water level in the tubes is the progress of your upload.
 *                              2. Tabs are leaves. The open one is wet.
 *                              3. The cursor is a drop that hangs on the line and gets longer until you type again.
 */
AIduinoThemes.define({
    id: 'morning-dew', name: 'Morning Dew', type: 'light', group: '2000s', words: 'frutiger aero grass water bubbles sky glossy nature', mood: 'Grass after the rain, and the future was going to be lovely', parts: true,
    art: { text: 86, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Spline Sans Mono', size: .98, line: 1.5 }, ui: { family: 'AI Outfit' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#0d2f2c', dim: '#3f6a62', lines: '#5d877c', line: '#a5d3c0', editor: '#fbfffc', frame: '#dff4ec', panel: '#eefaf4', raised: '#a8e37a', popup: '#fbfffc', input: '#ffffff', terminal: '#fbfffc', terminalText: '#0d2f2c',
        accent: '#1a7f3c', accentHover: '#37a94f', onAccent: '#ffffff', link: '#0b6ea8', selected: '#08301a', selectedHint: '#0b5c2a', selection: '#9fe0f5', caret: '#0b86c4', error: '#c22e1c', warning: '#8a5a00', ok: '#1a7f3c', status: '#0d2f2c'
    },
    syntax: { text: '#0d2f2c', comment: '#466b51', keyword: '#0b5fa5', type: '#087a72', call: '#2f7a12', string: '#a8461a', number: '#7c3f9c', macro: '#6a6a08', name: '#0d2f2c', mark: '#36605a' }
});
