/*
 * Raw Concrete
 * Era and references: town halls, universities and housing blocks of 1955 to 1975.
 * Materials: concrete with the grain of the boards it was cast in, bolt holes, one signal colour.
 * Shapes: heavy blocks that hang in the air. Deep shadows do all the work.
 * Frame: cast slabs. Panels are windows cut deep into them, with light from the upper left.
 * Letters: Archivo Black for the window titles, Archivo for the window, IBM Plex Mono for code.
 * Movement: weight. Things drop and stop at once.
 * Nobody else would think of:  1. The shadows in all windows follow the time of day.
 *                              2. Your sketch is cast into the slab at the top, letter by letter.
 *                              3. An upload pours concrete into a mould. When it is done the mould comes off.
 */
AIduinoThemes.define({
    id: 'raw-concrete', name: 'Raw Concrete', type: 'light', group: 'Art', words: 'brutalist concrete architecture grey heavy block shadow orange', mood: '40 tons of setup()', parts: true,
    art: { text: 97, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: .98, line: 1.52 }, ui: { family: 'AI Archivo' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#ffffff' },
    colors: {
        text: '#1c1b19', dim: '#4e4c47', lines: '#7d7a72', line: '#bcb8ae', editor: '#dedbd3', frame: '#cbc7bd', panel: '#d3cfc6', raised: '#1c1b19', popup: '#e4e1da', input: '#eae7e0', terminal: '#d8d4cb', terminalText: '#1c1b19',
        accent: '#a83808', accentHover: '#cc4a12', onAccent: '#ffffff', link: '#8a2e06', selected: '#ffffff', selectedHint: '#ffb68c', selection: '#3a3833', caret: '#d8480c', error: '#a81c10', warning: '#6e4400', ok: '#22582e', status: '#1c1b19'
    },
    syntax: { text: '#1c1b19', comment: '#5f5c55', keyword: '#a03406 bold', type: '#1f4f66', call: '#1c1b19 bold', string: '#4c5a10', number: '#7a2458', macro: '#6e4400', name: '#1c1b19', mark: '#45433e' }
});
