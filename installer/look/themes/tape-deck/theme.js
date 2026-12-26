/*
 * Tape Deck
 * Era and references: 1974 to 1984 the way the future looked then. Computers with real keys, data on cassettes.
 * Materials: beige moulded plastic, brown stripes, smoked windows, ribbed rubber, paper labels.
 * Shapes: chunky rounded blocks with deep gaps. Everything could survive a fall.
 * Frame: a moulded housing with a stripe in three browns running around it, and a cassette behind a window at the top.
 * Letters: Righteous for labels, Space Mono for code.
 * Movement: mechanical. Keys go down and stay down until the work is done.
 * Nobody else would think of:  1. The cassette is your sketch, with its name on the label. The tape moves from the left reel to the right one as you go down the file.
 *                              2. The reels spin while it compiles, and rewind when it is done.
 *                              3. Verify and Upload are Play and Record, and they really lock.
 */
AIduinoThemes.define({
    id: 'tape-deck', name: 'Tape Deck', type: 'light', group: 'Machines', words: 'cassette futurism beige retro 70s tape reels chunky keys orange brown', mood: 'Side B: the good one', parts: true,
    art: { text: 0, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Space Mono', size: .95, line: 1.55 }, ui: { family: 'AI Righteous' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#2b1a10' },
    colors: {
        text: '#33241a', dim: '#6f5642', lines: '#967c62', line: '#cdb795', editor: '#f4ead6', frame: '#e2d3b6', panel: '#ecdfc6', raised: '#e8842c', popup: '#f6eedc', input: '#fbf5e8', terminal: '#2a1d15', terminalText: '#ffc67a',
        accent: '#b04a16', accentHover: '#d3621f', onAccent: '#fff6e6', link: '#8a3d10', selected: '#2b1405', selectedHint: '#5a1200', selection: '#f5b660', caret: '#c4501a', error: '#b3261a', warning: '#855000', ok: '#3f6a24', status: '#33241a'
    },
    syntax: { text: '#33241a', comment: '#726049', keyword: '#a83e12', type: '#1f6470', call: '#7a4a10', string: '#4a6a1a', number: '#8c2f56', macro: '#5c4a98', name: '#33241a', mark: '#6a523e' }
});
