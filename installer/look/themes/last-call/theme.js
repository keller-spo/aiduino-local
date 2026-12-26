/*
 * Last Call
 * Era and references: a rooftop bar at night, fashion illustration, title cards of old films.
 * Materials: glass, lemon, whisky, ink.
 * Shapes: hairlines and circles.
 * Frame: none. One thin ivory line on top of each area. The whisky glass stands in front of it.
 * Letters: Bodoni Moda Italic for names, Jost for the window, JetBrains Mono for code.
 * Movement: the yellow light breathes, very slowly.
 * Nobody else would think of:  1. The line above Output is the progress. It runs behind the glass.
 *                              2. When the line reaches the glass, the whisky begins to glow.
 *                              3. The word Output itself says what is going on.
 * Picture: the right half was made by the owner of this project, the rest of the room is own work. See CREDITS.md.
 */
AIduinoThemes.define({
    id: 'last-call', name: 'Last Call', type: 'dark', group: 'Night', words: 'bar night cocktail whisky martini lemon blue yellow city rooftop noir elegant illustration', mood: 'Two drinks, nobody there yet', parts: true,
    art: { text: 0, dim: 0, ground: '#080a26', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Jetbrains Mono', size: 1.04, line: 1.51 }, ui: { family: 'AI Jost' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'blink' },
    colors: {
        text: '#f3efda', dim: '#a9aed2', lines: '#868dc4', line: '#5b5c68', editor: '#080a26', frame: '#07081a', panel: '#07081a', raised: '#e6df3a', popup: '#07081a', input: '#07081a', terminal: '#07081a', terminalText: '#f3efda',
        accent: '#e6df3a', accentHover: '#f6f19a', onAccent: '#07081a', link: '#e6df3a', selected: '#07081a', selectedHint: '#07081a', selection: '#2c3bd0', caret: '#e6df3a', error: '#ff9a7a', warning: '#ffb52e', ok: '#c8ea52', status: '#f3efda'
    },
    syntax: { text: '#f1f2ff', comment: '#b5bcf0', keyword: '#ffe14d', type: '#9cc1ff', call: '#ffc27a', string: '#cdea6a', number: '#ffab7e', macro: '#ffe14d', name: '#f1f2ff', mark: '#f1f2ff' }
});
