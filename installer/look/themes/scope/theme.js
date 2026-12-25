/*
 * Trigger
 * Era and references: bench oscilloscopes from the seventies to the nineties, warm grey faceplates full of knobs.
 * Materials: painted metal, soft plastic knobs, a glass screen with an engraved grid.
 * Shapes: groups of controls in thin printed boxes.
 * Frame: a faceplate. Each panel is a screen with ticks at the edges, between them run live traces.
 * Letters: Barlow Condensed like the print on instruments, Sometype Mono for code.
 * Movement: sweeps from left to right, always the same speed.
 * Nobody else would think of:  1. Your typing is the signal: channel 1 shows your rhythm in the divider.
 *                              2. The knobs are real: they turn with the text size, the scroll position and the time base.
 *                              3. An upload is shown as the square wave of the bytes that go out.
 */
AIduinoThemes.define({
    id: 'scope', name: 'Trigger', type: 'dark', group: 'Terminals and instruments', words: 'oscilloscope graticule waveform knobs lab instrument measurement', mood: 'Stable trigger, clean edges', parts: true,
    art: { text: 72, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Sometype Mono', size: 1, line: 1.5 }, ui: { family: 'AI Barlow Condensed' } },
    caret: { cursorStyle: 'line-thin', cursorBlinking: 'solid' },
    colors: {
        text: '#d9f7f2', dim: '#86b8b4', lines: '#4c7f7e', line: '#23504f', editor: '#04191b', frame: '#052023', panel: '#052023', raised: '#0f4e50', popup: '#04191b', input: '#021012', terminal: '#031416', terminalText: '#a6ffd9',
        accent: '#ffe14d', accentHover: '#fff09a', onAccent: '#1c1800', link: '#5ce1ff', selected: '#ffffff', selectedHint: '#ffe14d', selection: '#1f6f86', caret: '#ffe14d', error: '#ff8078', warning: '#ffc04d', ok: '#6dffb0', status: '#1d2420'
    },
    syntax: { text: '#d9f7f2', comment: '#6fa19d', keyword: '#ffe14d', type: '#5ce1ff', call: '#6dffb0', string: '#ff9fc4', number: '#ffb36b', macro: '#c5b0ff', name: '#e9fffb', mark: '#86b8b4' }
});
