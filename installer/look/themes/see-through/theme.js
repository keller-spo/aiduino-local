/*
 * See-Through
 * Era and references: 1998 to 2002, when telephones, handhelds and whole computers came in clear coloured plastic.
 * Materials: tinted polycarbonate, green circuit boards, brass screws, rubber keys.
 * Shapes: moulded shell with thick rounded lips, ribs and screw posts on the inside.
 * Frame: a clear shell with thick lips. Behind it lies a real circuit board.
 * Letters: Exo 2 for the window, Reddit Mono for code.
 * Movement: things click in, like a battery cover.
 * Nobody else would think of:  1. Five shell colours to swap, on little screws in the lower corner.
 *                              2. Lamps on the board behind the plastic blink while you compile.
 *                              3. The picture is made like the real thing: a photo of a board, and in front of it the inside of a shell with ribs and screw posts that bend the light.
 * Photo: a circuit board, from Unsplash, see CREDITS.md. The shell is own work.
 */
AIduinoThemes.define({
    id: 'see-through', name: 'See-Through', type: 'dark', group: '2000s', words: 'clear translucent plastic gadget handheld circuit atomic purple shell', mood: 'You can see what is inside, and that is the best part', parts: true,
    art: { text: 0, dim: 0, ground: '#120a1e', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Reddit Mono', size: 1, line: 1.5 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#160a26' },
    colors: {
        text: '#ece4ff', dim: '#b3a3d9', lines: '#7f6db0', line: '#4b3a7a', editor: '#120b20', frame: '#1c1230', panel: '#1a112d', raised: '#5a3fa8', popup: '#190f2c', input: '#0d0718', terminal: '#0d0818', terminalText: '#e2d8ff',
        accent: '#b79bff', accentHover: '#d2c0ff', onAccent: '#160a26', link: '#7fe0ff', selected: '#ffffff', selectedHint: '#ffe58a', selection: '#c9b4ff', caret: '#7dffb0', error: '#ff7a6e', warning: '#ffc858', ok: '#7dffb0', status: '#ece4ff'
    },
    syntax: { text: '#ece4ff', comment: '#9a8bc2', keyword: '#c3a8ff', type: '#7fe0ff', call: '#7dffb0', string: '#ffc08a', number: '#ffe072', macro: '#ff9fd6', name: '#f4eeff', mark: '#b3a3d9' }
});
