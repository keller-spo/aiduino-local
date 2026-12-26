/*
 * Polar Night
 * Era and references: a lake far north of the circle in January, after the snow has stopped.
 * Materials: dark spruce wood, frost, fresh snow, black water.
 * Shapes: soft drifts on straight boards.
 * Frame: old dark boards like around the window of a cabin, frost at the edges, snow on every ledge.
 * Letters: Jost for the window, Azeret Mono for code.
 * Movement: floats, settles, never bounces.
 * Nobody else would think of:  1. Snow piles up on the panels while you do not type. Typing shakes it off.
 *                              2. One gust of wind runs through the spruces, the falling snow and the lake. The aurora folds, changes its colours, and the lake mirrors it.
 *                              3. It flares up when the compiler is happy, and almost goes out when not.
 * Picture: own work. Lake, mountains and spruces are a 3D model, lit only by the aurora and a little moon.
 */
AIduinoThemes.define({
    id: 'polar-night', name: 'Polar Night', type: 'dark', group: 'Space and night', words: 'aurora borealis northern lights snow frost winter arctic lake mountains spruce forest night', mood: 'Minus thirty and not a sound', parts: true,
    art: { text: 0, dim: 0, ground: '#111622', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Azeret Mono', size: .94, line: 1.6 }, ui: { family: 'AI Jost' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#e6f6f8', dim: '#94b8c0', lines: '#586b88', line: '#232e47', editor: '#0c0f17', frame: '#0f141f', panel: '#0e131d', raised: '#25314b', popup: '#111724', input: '#090b11', terminal: '#0b0e15', terminalText: '#e6f6f8',
        accent: '#5cecb0', accentHover: '#94fad0', onAccent: '#0c0f17', link: '#86d2ff', selected: '#ffffff', selectedHint: '#94fad0', selection: '#2c3958', caret: '#94fad0', error: '#ff8c98', warning: '#ffce80', ok: '#5cecb0', status: '#e6f6f8'
    },
    syntax: { text: '#e6f6f8', comment: '#a9c8d8', keyword: '#e2b8ff', type: '#86d2ff', call: '#6cf0c0', string: '#ffe0a0', number: '#ff9ec4', macro: '#a8e8f4', name: '#f4fcfc', mark: '#a6c8d2' }
});
