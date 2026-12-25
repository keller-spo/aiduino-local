/*
 * Insert Coin
 * Era and references: arcades between 1979 and 1987. Dark room, carpet with planets, noise from everywhere.
 * Materials: painted wood with stickers, chrome edging, lit plastic, a curved screen behind glass.
 * Shapes: a tall box. Stripes run from the side over the front.
 * Frame: the cabinet around you: lit marquee on top, side art left and right, control panel below.
 * Letters: Bungee for the marquee, Orbitron for the window, Fira Code for code.
 * Movement: vector lines, quick zooms, blinking lamps.
 * Nobody else would think of:  1. The marquee shows the name of your sketch as the title of the game.
 *                              2. Behind your code a real little game plays itself, and speeds up when you type.
 *                              3. No sketch open means: insert coin. The coin slot opens a new one.
 */
AIduinoThemes.define({
    id: 'insert-coin', name: 'Insert Coin', type: 'dark', group: 'Games', words: 'arcade cabinet marquee neon coin 80s vector space shooter buttons', mood: '1 credit, 3 lives, 0 warnings', parts: true,
    art: { text: 94, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .98, line: 1.5 }, ui: { family: 'AI Orbitron' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#08040f' },
    colors: {
        text: '#f4f2ff', dim: '#a8a2d0', lines: '#6a63a0', line: '#342e60', editor: '#07050f', frame: '#0d0a1a', panel: '#0c0918', raised: '#d21826', popup: '#0a0716', input: '#04030a', terminal: '#06040c', terminalText: '#f4f2ff',
        accent: '#ffcb1f', accentHover: '#ffe070', onAccent: '#1a1000', link: '#35d6ff', selected: '#ffffff', selectedHint: '#ffcb1f', selection: '#35d6ff', caret: '#ffcb1f', error: '#ff5f66', warning: '#ffa21f', ok: '#5df06a', status: '#f4f2ff'
    },
    syntax: { text: '#f4f2ff', comment: '#8a83bd', keyword: '#ff5f8a', type: '#35d6ff', call: '#ffcb1f', string: '#5df06a', number: '#ff9a3c', macro: '#c58cff', name: '#ffffff', mark: '#a8a2d0' }
});
