/*
 * Night Shift
 * Era and references: amber monitors in control rooms and warehouses, 1978 to 1988, that were never switched off.
 * Materials: putty coloured cast housing, dirt in the corners, embossed label tape, warm phosphor.
 * Shapes: heavy blocks. Every panel is its own tube in a rack.
 * Frame: a cast housing with deep bezels, cooling slots, a key switch and a running hour meter.
 * Letters: VT323 for the window, IBM Plex Mono for code.
 * Movement: slow phosphor. What disappears glows on for a moment.
 * Nobody else would think of:  1. Years of the same menu are burnt into the glass behind your code.
 *                              2. The hour meter counts the real hours you have worked with this theme.
 *                              3. The text you select stays as an afterglow when you let go.
 */
AIduinoThemes.define({
    id: 'amber-crt', name: 'Night Shift', type: 'dark', group: 'Terminals and instruments', words: 'amber crt terminal industrial control room phosphor warm', mood: 'Unit 4, all night, coffee is cold', parts: true,
    art: { text: 60, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: .98, line: 1.5 }, ui: { family: 'AI Vt323' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#1a0d00' },
    colors: {
        text: '#ffb84a', dim: '#cf8a2e', lines: '#94621f', line: '#5a3a10', editor: '#140b02', frame: '#1a0f04', panel: '#170d03', raised: '#7a4a0c', popup: '#1a0f04', input: '#0e0701', terminal: '#120a02', terminalText: '#ffb84a',
        accent: '#ffb84a', accentHover: '#ffd48a', onAccent: '#1a0d00', link: '#ffd48a', selected: '#fff0d0', selectedHint: '#ffffff', selection: '#ffb03a', caret: '#ffd070', error: '#ff7a48', warning: '#ffe08a', ok: '#ffe9b8', status: '#241c10'
    },
    syntax: { text: '#ffb84a', comment: '#b3782a', keyword: '#ffe2ab', type: '#ffcf80', call: '#ffc460', string: '#f0964a', number: '#ffdc7a', macro: '#e8a860', name: '#ffb84a', mark: '#cf8a2e' }
});
