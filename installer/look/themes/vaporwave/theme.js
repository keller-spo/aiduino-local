/*
 * Plaza at Dusk
 * Era and references: empty shopping centres, hotel lobbies, old start-up screens, slowed-down music.
 * Materials: pink and white marble, glossy tiles, brass, plastic plants.
 * Shapes: windows on windows on windows, columns, arches.
 * Frame: every panel is an old window, and behind it stand its own older copies in pastel.
 * Letters: Major Mono for titles, Varela Round for the window, DM-like Red Hat Mono for code.
 * Movement: slow and a little too long, as if the tape were tired.
 * Nobody else would think of:  1. Drag or resize a panel and its copies follow late, one after the other.
 *                              2. The light in the atrium follows the real time of day.
 *                              3. The status line writes itself with wide letters when nobody is typing.
 */
AIduinoThemes.define({
    id: 'vaporwave', name: 'Plaza at Dusk', type: 'light', group: 'Sci-fi', words: 'vaporwave mall marble palms pastel windows aesthetic pink teal', mood: 'The fountain is still running', parts: true,
    art: { text: 96, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.5 }, ui: { family: 'AI Varela Round' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'phase' },
    colors: {
        text: '#38234f', dim: '#6d5590', lines: '#9179b5', line: '#d5c0ea', editor: '#fdf7ff', frame: '#f3e4fa', panel: '#f8edfc', raised: '#ffb3dc', popup: '#fdf7ff', input: '#ffffff', terminal: '#fdf7ff', terminalText: '#38234f',
        accent: '#b02c8e', accentHover: '#d04fae', onAccent: '#ffffff', link: '#0b6f8a', selected: '#38104a', selectedHint: '#8a0f66', selection: '#b8f0ee', caret: '#d0399f', error: '#c02840', warning: '#8a5600', ok: '#0b7364', status: '#38234f'
    },
    syntax: { text: '#38234f', comment: '#7b6a96', keyword: '#b02c8e', type: '#0b6f8a', call: '#6a3fc8', string: '#b5482a', number: '#0b7364', macro: '#8a5a10', name: '#38234f', mark: '#6d5590' }
});
