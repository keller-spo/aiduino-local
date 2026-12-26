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
    id: 'long-range', name: 'Long Range', type: 'dark', group: 'Machines', words: 'radio telescope dish stars milky way night shift signal space antenna photo console', mood: 'Night shift. Somebody out there is sending', parts: true,
    art: { text: 0, dim: 0, ground: '#0c1215', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.52 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'smooth' },
    colors: {
        text: '#edd8c6', dim: '#c0b2a1', lines: '#917a60', line: '#293c46', editor: '#0b1013', frame: '#151f25', panel: '#10181c', raised: '#54311d', popup: '#0e1518', input: '#090c0e', terminal: '#0a0e10', terminalText: '#f2d7c1',
        accent: '#f1913f', accentHover: '#fdb374', onAccent: '#0d1316', link: '#ffaf6a', selected: '#ffffff', selectedHint: '#7fe3ee', selection: '#6d4026', caret: '#7fe3ee', error: '#ff8672', warning: '#7fe3ee', ok: '#f1913f', status: '#edd8c6'
    },
    syntax: { text: '#f3ede2', comment: '#a5b3b5', keyword: '#ffab66', type: '#7fe3ee', call: '#ffd9a0', string: '#b9dba0', number: '#ff9d86', macro: '#e8b4d2', name: '#ffffff', mark: '#bcb4a6' }
});
