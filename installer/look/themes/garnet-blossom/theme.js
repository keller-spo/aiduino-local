/*
 * Garnet Blossom
 * Era and references: leaded windows and jewellery around 1900, almond blossom.
 * Materials: garnet glass, green glass, lead, aged brass wire, green-black lacquer, enamel.
 * Shapes: thin wires that bend like twigs, corners that step in, one small garnet in each.
 * Frame: brass wire. The top one rises into an arch and carries the name of the sketch and the board.
 * Letters: Federo for titles, Marcellus for the window, IBM Plex Mono for code.
 * Movement: clouds that pass the sun, one petal now and then.
 * Nobody else would think of:  1. The picture does not stop at the frame. The same branch runs on through the whole window, in green glass.
 *                              2. Twigs and blossoms grow over the brass, wherever you move the panels.
 *                              3. Five buds open with the true progress, and the brass is polished from left to right.
 * Picture: made by the owner of this project. Parts of the interface: own drawing. See CREDITS.md.
 */
AIduinoThemes.define({
    id: 'garnet-blossom', name: 'Garnet Blossom', type: 'dark', group: 'Art', words: 'stained glass flowers almond blossom red garnet green brass art nouveau jewel lacquer branch spring elegant', mood: 'Almond blossom in garnet glass', parts: true,
    art: { text: 0, dim: 0, ground: '#1c0507', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: 1.07, line: 1.47 }, ui: { family: 'AI Marcellus' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'blink' },
    colors: {
        text: '#efe5cf', dim: '#b0a792', lines: '#a59884', line: '#3a3320', editor: '#1c0507', frame: '#0d1411', panel: '#0a0f0c', raised: '#701823', popup: '#0b110e', input: '#0b110e', terminal: '#0a0f0c', terminalText: '#e3d9c2',
        accent: '#b99a60', accentHover: '#e6ca8e', onAccent: '#141007', link: '#e6ca8e', selected: '#fbf3e0', selectedHint: '#f0d79c', selection: '#701823', caret: '#ffc95c', error: '#ff9480', warning: '#f2b84f', ok: '#a9cf8f', status: '#d9ceb5'
    },
    syntax: { text: '#f8eedb', comment: '#c9b0a6', keyword: '#ffb3a7', type: '#a9d6bf', call: '#f6cf7c', string: '#c9dc97', number: '#ffa56b', macro: '#eeb4d0', name: '#fff7e8', mark: '#e0d2ba' }
});
