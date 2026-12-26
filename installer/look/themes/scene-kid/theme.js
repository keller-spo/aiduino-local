/*
 * Scene Kid
 * Era and references: 2005 to 2008. Profile pages with a song, checkerboard belts, dyed fringes, markers on canvas shoes.
 * Materials: black denim, fluorescent marker, cloth tape, safety pins.
 * Shapes: torn, taped, drawn by hand, never straight.
 * Frame: every panel has another tape: checkerboard, zebra, leopard dots, stitches.
 * Letters: Gaegu and Rock Salt style brush for labels, Commit Mono for code.
 * Movement: hand drawn, three drawings that take turns. Lines wobble.
 * Nobody else would think of:  1. Scribbles appear in the margin of the tape while you type, and fade.
 *                              2. Your selection is coloured in with a marker that does not stay inside the lines.
 *                              3. The song line at the bottom writes your mood from the state of your sketch.
 */
AIduinoThemes.define({
    id: 'scene-kid', name: 'Scene Kid', type: 'dark', group: '2000s and web', words: 'neon emo checkerboard zebra scribble black pink lime rawr', mood: 'rawr means I love you in dinosaur', parts: true,
    art: { text: 84, dim: 8, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Commit Mono', size: 1, line: 1.5 }, ui: { family: 'AI Gaegu' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' }, selection: { text: '#0a0a0a' },
    colors: {
        text: '#f6f6f6', dim: '#b0b0b8', lines: '#77777f', line: '#3a3a42', editor: '#0b0b0d', frame: '#121215', panel: '#111114', raised: '#ff1f8f', popup: '#101013', input: '#1d1d22', terminal: '#08080a', terminalText: '#b9ff2e',
        accent: '#b9ff2e', accentHover: '#d8ff85', onAccent: '#0a0a0a', link: '#25e4ff', selected: '#000000', selectedHint: '#000000', selection: '#b9ff2e', caret: '#ff3d9e', error: '#ff5f5f', warning: '#ffd21f', ok: '#b9ff2e', status: '#f6f6f6'
    },
    syntax: { text: '#f6f6f6', comment: '#94949e', keyword: '#ff5fb0', type: '#25e4ff', call: '#b9ff2e', string: '#ffe14d', number: '#c98bff', macro: '#ff8f3d', name: '#ffffff', mark: '#b0b0b8' }
});
