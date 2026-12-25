/*
 * Rose Window
 * Era and references: cathedrals between 1200 and 1400, and what a low sun does to them.
 * Materials: coloured glass with streaks and bubbles, lead cames, stone.
 * Shapes: circles in circles, pointed leaves, small pieces that are never the same.
 * Frame: every panel sits in a border of small glass pieces between two lines of lead, soldered at the joints.
 * Letters: Uncial Antiqua for titles, Almendra for the window, Inconsolata for code.
 * Movement: light wanders. Glass itself never moves.
 * Nobody else would think of:  1. The sun behind the window is your mouse. Pieces near it burn, the others rest.
 *                              2. Compile results light the whole border: green glass or red glass.
 *                              3. The window throws its colours onto the wall, and the code stands in that light. It wanders like clouds go by outside.
 * Photo: a cathedral window and its light on the stone, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'rose-window', name: 'Rose Window', type: 'dark', group: 'Art', words: 'stained glass cathedral gothic colorful light lead rose church', mood: 'Light through old glass', parts: true,
    art: { text: 0, dim: 0, ground: '#1a0f0a', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Inconsolata', size: 1.08, line: 1.46 }, ui: { family: 'AI Almendra' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'smooth' },
    colors: {
        text: '#f7efe4', dim: '#b9aeca', lines: '#786d92', line: '#3a3150', editor: '#0e0a18', frame: '#130e20', panel: '#120d1e', raised: '#3c2a7a', popup: '#110c1c', input: '#09060f', terminal: '#0c0914', terminalText: '#f7efe4',
        accent: '#f2b43c', accentHover: '#ffd078', onAccent: '#1e1202', link: '#6cc4f5', selected: '#ffffff', selectedHint: '#ffd078', selection: '#43308c', caret: '#ffcf6a', error: '#ff7a80', warning: '#ffb84a', ok: '#6fe0a0', status: '#f7efe4'
    },
    syntax: { text: '#f7efe4', comment: '#a89dc0', keyword: '#ff8a90', type: '#6cc4f5', call: '#f8c45c', string: '#7fe0a8', number: '#c9a4ff', macro: '#ff9e64', name: '#fcf6ee', mark: '#b9aeca' }
});
