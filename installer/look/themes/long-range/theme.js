/*
 * Long Range
 * Era and references: a radio telescope in the hills, night shift. Somebody listens to things that are very far away.
 * Materials: dark blue ceramic, backlit keys, fogged glass, brushed handrails.
 * Shapes: long curves. The console sweeps around you, thick at the left and thin at the right.
 * Frame: one swept console. A row of lit segments follows its curve and shows where you are in the file.
 * Letters: Michroma for labels, Red Hat Mono for code.
 * Movement: calm, everything comes in along the curve.
 * Nobody else would think of:  1. The segments along the curve are your file: lit up to the line you are in.
 *                              2. The log at the top writes down what really happened, with time: files, uploads, errors.
 *                              3. The red lamp in the dish blinks while the board is busy.
 * Photo: radio telescope under the Milky Way, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'long-range', name: 'Long Range', type: 'dark', group: 'Sci-fi', words: 'radio telescope dish stars milky way night shift signal space antenna photo console', mood: 'Night shift. Somebody out there is sending', parts: true,
    art: { text: 0, dim: 0, ground: '#0a0d1a', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.52 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'smooth' },
    colors: {
        text: '#e4f1f4', dim: '#93b0ba', lines: '#5d7a86', line: '#27404b', editor: '#071117', frame: '#10212b', panel: '#0c1a22', raised: '#1c4a58', popup: '#0a171e', input: '#050d12', terminal: '#060f14', terminalText: '#d6eef2',
        accent: '#5fe0d0', accentHover: '#93f0e4', onAccent: '#04201c', link: '#7cc4ff', selected: '#ffffff', selectedHint: '#ffd08a', selection: '#1f5f78', caret: '#ffb454', error: '#ff8672', warning: '#ffb454', ok: '#5fe0d0', status: '#e4f1f4'
    },
    syntax: { text: '#e4f1f4', comment: '#76929d', keyword: '#ffb454', type: '#7cc4ff', call: '#5fe0d0', string: '#b8e48a', number: '#ff9e86', macro: '#c0b0ff', name: '#f2fafb', mark: '#93b0ba' }
});
