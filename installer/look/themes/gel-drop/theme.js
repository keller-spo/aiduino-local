/*
 * Gel Drop
 * Era and references: the year 2001 again, but the other computer. Buttons that look like cough drops, white plastic, pinstripes.
 * Materials: coloured gel under a hard clear shell, white pinstriped plastic, water.
 * Shapes: pills. Everything that can be pressed is a drop that has just landed.
 * Frame: white glossy plastic with fine stripes, around the panels a rim like wet glass, three small drops as lights.
 * Letters: Nunito-like warmth from Quicksand, code in Anonymous Pro.
 * Movement: gel. It gets flat when you press it, wobbles, and pulses while it waits for you.
 * Nobody else would think of:  1. Drops run together: the main button pulses, and when the mouse comes near, the drops beside it lean towards it.
 *                              2. Sending a sketch fills a tube with blue gel, and the surface sloshes.
 *                              3. Letters fall into the water: every line you delete makes a ring on the surface of the picture.
 */
AIduinoThemes.define({
    id: 'gel-drop', name: 'Gel Drop', type: 'light', group: 'Old desktops', words: 'aqua gel pill pinstripe water blue wet 2001', mood: 'Wet blue pills on white pinstripes', parts: true,
    art: { text: 0, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Anonymous Pro', size: 1.08, line: 1.42 }, ui: { family: 'AI Quicksand' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#12222f', dim: '#546b7d', lines: '#768c9c', line: '#bccdd9', editor: '#ffffff', frame: '#eef2f5', panel: '#f3f6f8', raised: '#2a70cc', popup: '#fdfeff', input: '#ffffff', terminal: '#ffffff', terminalText: '#12222f',
        accent: '#1a6fd4', accentHover: '#4a9cf5', onAccent: '#ffffff', link: '#0f5cb8', selected: '#ffffff', selectedHint: '#dcf0ff', selection: '#b5d8ff', caret: '#1a6fd4', error: '#c72c1c', warning: '#8c5600', ok: '#237a2c', status: '#33495a'
    },
    syntax: { text: '#12222f', comment: '#5a7a52', keyword: '#1b57c4', type: '#0b7285', call: '#a3336e', string: '#b5461a', number: '#6a3fbf', macro: '#75620a', name: '#12222f', mark: '#40586a' }
});
