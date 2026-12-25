/*
 * Polar Night
 * Era and references: a cabin far north of the circle in January. The sun comes back in three weeks.
 * Materials: snow, clear ice, frost on old window glass.
 * Shapes: six-fold crystals, soft drifts.
 * Frame: blocks of clear ice with snow on every ledge. The snow is lit by the northern lights.
 * Letters: Jost for the window, Azeret Mono for code.
 * Movement: floats, settles, never bounces.
 * Nobody else would think of:  1. Snow piles up on the panels while you do not type. Typing shakes it off.
 *                              2. The northern lights of the photo move, as slowly as real ones.
 *                              3. They flare up when the compiler is happy, and almost go out when not.
 * Photo: northern lights over snow, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'polar-night', name: 'Polar Night', type: 'dark', group: 'Nature', words: 'aurora northern lights snow ice frost winter arctic cold crystals', mood: 'Minus thirty, warm hands', parts: true,
    art: { text: 0, dim: 0, ground: '#0d1826', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Azeret Mono', size: .94, line: 1.6 }, ui: { family: 'AI Jost' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#e6f6f8', dim: '#94b8c0', lines: '#587c88', line: '#1e404c', editor: '#07131c', frame: '#0a1a24', panel: '#091822', raised: '#1a4a56', popup: '#0b1e2a', input: '#050e15', terminal: '#06111a', terminalText: '#e6f6f8',
        accent: '#5cecb0', accentHover: '#94fad0', onAccent: '#03201a', link: '#86d2ff', selected: '#ffffff', selectedHint: '#94fad0', selection: '#1c5a68', caret: '#94fad0', error: '#ff8c98', warning: '#ffce80', ok: '#5cecb0', status: '#e6f6f8'
    },
    syntax: { text: '#e6f6f8', comment: '#94b0bd', keyword: '#d8a0ff', type: '#86d2ff', call: '#6cf0c0', string: '#ffe0a0', number: '#ff9ec4', macro: '#a8e8f4', name: '#f4fcfc', mark: '#94b8c0' }
});
