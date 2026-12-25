/*
 * Medieval Night
 * Era and references: a watch on the hill, 1340. Forged iron, wax seals, painted books read by candle light.
 * Materials: wrought iron with hammer marks, oak, parchment, gold leaf, wax.
 * Shapes: pointed arches, rivets, shields, big first letters.
 * Frame: oak beams with iron bands and rivets. Torches burn in holders at the editor.
 * Letters: UnifrakturCook for titles, Almendra for the window, IBM Plex Mono for code.
 * Movement: heavy. Doors, chains, a gate that goes up.
 * Nobody else would think of:  1. The torches burn higher the more you type, and one goes out when the code does not compile.
 *                              2. An upload raises the gate, tooth by tooth.
 *                              3. The first line number is painted like the first letter of a book.
 */
AIduinoThemes.define({
    id: 'medieval-night', name: 'Medieval Night', type: 'dark', group: 'Night', words: 'knight castle moon torch iron gothic fantasy sword middle ages', mood: 'The watch is yours until dawn', parts: true,
    art: { text: 83, dim: 0, ground: '#0c1530', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: .98, line: 1.52 }, ui: { family: 'AI Almendra' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'solid' },
    colors: {
        text: '#efe6d2', dim: '#b8a888', lines: '#7d7260', line: '#40382c', editor: '#0c0e14', frame: '#14120f', panel: '#120f0c', raised: '#5a1a1c', popup: '#14110d', input: '#0a0806', terminal: '#0b0a09', terminalText: '#efe0c0',
        accent: '#e0a83c', accentHover: '#f4c566', onAccent: '#1c1002', link: '#93b7e8', selected: '#fff4d8', selectedHint: '#ffd873', selection: '#6a2022', caret: '#ffc04a', error: '#ff7d66', warning: '#f4c04e', ok: '#a6d47c', status: '#efe6d2'
    },
    syntax: { text: '#efe6d2', comment: '#928768', keyword: '#ee7f72', type: '#93b7e8', call: '#f0c060', string: '#a6d47c', number: '#e2a46c', macro: '#c8a2d8', name: '#f8f0de', mark: '#b8a888' }
});
