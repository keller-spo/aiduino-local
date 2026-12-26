/*
 * Endless Drive
 * Era and references: the eighties as the internet remembers them. Film posters, car dashboards, a sun with stripes.
 * Materials: polished chrome with a horizon in it, neon tubes, warm night air.
 * Shapes: wedges, speed lines, everything runs to one point.
 * Frame: chrome mouldings with the horizon reflected in them, and a neon tube glowing in the joint.
 * Letters: Audiowide and Mr Dafoe for titles, Fira Code for code.
 * Movement: forward. The road under the sun never stops.
 * Nobody else would think of:  1. The road goes faster when you type faster.
 *                              2. The sun sinks while an upload runs and rises when it is done.
 *                              3. The number of the line you are in is on a licence plate.
 */
AIduinoThemes.define({
    id: 'synthwave', name: 'Endless Drive', type: 'dark', group: '2000s and web', words: 'synthwave retrowave 80s sunset grid chrome neon pink purple outrun', mood: 'Next exit: 1986', parts: true,
    art: { text: 72, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .98, line: 1.5 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'phase' }, selection: { text: '#ffffff' },
    colors: {
        text: '#ffe9fb', dim: '#c79be0', lines: '#8a5cab', line: '#4a2470', editor: '#170829', frame: '#1c0a33', panel: '#1a092f', raised: '#6b1f9c', popup: '#180930', input: '#0e041c', terminal: '#120622', terminalText: '#ffd9f7',
        accent: '#ff4fd0', accentHover: '#ff86e0', onAccent: '#22002a', link: '#4fe3ff', selected: '#ffffff', selectedHint: '#ffe066', selection: '#8a1f9e', caret: '#4fe3ff', error: '#ff7a68', warning: '#ffc24d', ok: '#6dffcf', status: '#ffe9fb'
    },
    syntax: { text: '#ffe9fb', comment: '#ab7fc6', keyword: '#ff6fda', type: '#4fe3ff', call: '#ffe066', string: '#ff9e6b', number: '#b79bff', macro: '#ff8fa8', name: '#fff4fe', mark: '#c79be0' }
});
