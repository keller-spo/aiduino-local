/*
 * Squiggle
 * Era and references: Milan 1981. Furniture and laminates that broke every rule on purpose, later on every pencil case.
 * Materials: plastic laminate with prints, coloured lacquer, black and white patterns.
 * Shapes: squiggles, half circles, confetti, a black shadow that is never in the right place.
 * Frame: each side of a panel has another colour and another pattern. Nothing matches, on purpose.
 * Letters: Baloo 2 for the window, Geist Mono for code.
 * Movement: hopping and wobbling, a bit too happy.
 * Nobody else would think of:  1. Every start shuffles the patterns of the frames.
 *                              2. Your selection becomes a squiggle under the words.
 *                              3. Confetti in the background moves out of the way of the mouse.
 */
AIduinoThemes.define({
    id: 'squiggle', name: 'Squiggle', type: 'light', group: 'Art', words: 'memphis 80s pattern squiggle confetti pastel colorful fun postmodern', mood: 'Taste is a compile option', parts: true,
    art: { text: 97, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Geist Mono', size: 1, line: 1.5 }, ui: { family: 'AI Baloo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 6, cursorBlinking: 'solid' },
    colors: {
        text: '#1c1826', dim: '#5c5570', lines: '#8a83a0', line: '#d6cfe4', editor: '#fffdf8', frame: '#ffe3ec', panel: '#fff3f7', raised: '#ffd23f', popup: '#fffdf8', input: '#ffffff', terminal: '#fffdf8', terminalText: '#1c1826',
        accent: '#c22a6e', accentHover: '#e0458a', onAccent: '#ffffff', link: '#0d6f8c', selected: '#1c1826', selectedHint: '#a01450', selection: '#a8ecdf', caret: '#e8397f', error: '#c4262e', warning: '#8a5200', ok: '#12734e', status: '#1c1826'
    },
    syntax: { text: '#1c1826', comment: '#716a86', keyword: '#c22a6e', type: '#0d6f8c', call: '#5a3ec8', string: '#a84a08', number: '#12734e', macro: '#8a5a00', name: '#1c1826', mark: '#4c465e' }
});
