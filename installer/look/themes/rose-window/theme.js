/*
 * Rose Window
 * Era and references: Gothic chapels that got a golden Baroque coat, like at Jasna Gora in Czestochowa, and what a low sun does to them.
 * Materials: coloured glass with streaks and bubbles, lead cames, black marble with golden veins, gilded capitals, candle wax.
 * Shapes: circles in circles, pointed leaves, small pieces that are never the same.
 * Frame: every panel sits in a border of small glass pieces between two lines of lead, soldered at the joints.
 * Letters: Uncial Antiqua for titles, Almendra for the window, Inconsolata for code.
 * Movement: light wanders. Glass itself never moves.
 * Nobody else would think of:  1. The sun behind the window is your mouse. Pieces near it burn, the others rest.
 *                              2. Compile results light the whole border: green glass or red glass.
 *                              3. The window throws its colours onto the wall, and the code stands in that light. It wanders like clouds go by outside.
 * Picture: own work. The window was designed for this theme, the church was built in 3D and lit through the glass.
 */
AIduinoThemes.define({
    id: 'rose-window', name: 'Rose Window', type: 'dark', group: 'Art', words: 'stained glass cathedral gothic colorful light lead rose church', mood: 'Light through old glass', parts: true,
    art: { text: 0, dim: 0, ground: '#140c07', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Inconsolata', size: 1.08, line: 1.46 }, ui: { family: 'AI Almendra' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'smooth' },
    colors: {
        text: '#f7efe4', dim: '#cfbaa9', lines: '#a37c5c', line: '#413227', editor: '#130d08', frame: '#1a120b', panel: '#18100a', raised: '#633e20', popup: '#170f09', input: '#0c0805', terminal: '#100b07', terminalText: '#f7efe4',
        accent: '#f2b43c', accentHover: '#ffd078', onAccent: '#1e1202', link: '#6cc4f5', selected: '#ffffff', selectedHint: '#ffd078', selection: '#43308c', caret: '#ffcf6a', error: '#ff7a80', warning: '#ffb84a', ok: '#6fe0a0', status: '#f7efe4'
    },
    syntax: { text: '#fbf1e0', comment: '#c0a68a', keyword: '#ff9a8c', type: '#8fc4ff', call: '#ffd277', string: '#a4dfa0', number: '#ffb184', macro: '#e4b4f0', name: '#fffaf0', mark: '#cdb798' }
});
