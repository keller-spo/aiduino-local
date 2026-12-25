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
        text: '#f0edf7', dim: '#a9a0c1', lines: '#6e648d', line: '#342a4f', editor: '#0c0818', frame: '#19122d', panel: '#130d23', raised: '#2f1f5c', popup: '#100b1f', input: '#090613', terminal: '#0a0715', terminalText: '#efebf8',
        accent: '#8f72e0', accentHover: '#bca9f1', onAccent: '#0c0521', link: '#b095fc', selected: '#ffffff', selectedHint: '#ffd08a', selection: '#3b237d', caret: '#ffb454', error: '#ff8672', warning: '#ffb454', ok: '#8f72e0', status: '#f0edf7'
    },
    syntax: { text: '#f4efff', comment: '#b3a6e0', keyword: '#ffb48a', type: '#8fdcff', call: '#d9c2ff', string: '#a8f0c8', number: '#ff9fb4', macro: '#f2b0f0', name: '#ffffff', mark: '#c8bcec' }
});
