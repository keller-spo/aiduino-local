/*
 * Medieval Night
 * Era and references: a knight alone at his fire in the woods, 1340. The painters of chivalry, dark museums with one lamp on the armour.
 * Materials: blackened steel with scratches, old brass, chain mail, red wool, embers.
 * Shapes: plates that lie over each other, rolled edges like on a real breastplate, a long blade.
 * Frame: one sheet of black steel. Every opening has a rolled edge of brass, held by rivets. The fire shines on it.
 * Letters: Cinzel for titles, EB Garamond for the window, IBM Plex Mono for code.
 * Movement: slow. Fire, embers, steel that gets hot and cools down.
 * Nobody else would think of:  1. The campfire in the photo really burns, and embers go up when you type.
 *                              2. An upload heats a blade from the hilt to the tip. An error lets it crack.
 *                              3. The fire falls together when the code does not compile, and comes back.
 * Photo: "Knight in armor by a campfire" from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'medieval-night', name: 'Medieval Night', type: 'dark', group: 'Night', words: 'knight armour campfire forest sword steel dark fantasy gothic middle ages photo', mood: 'One knight, one fire, a long night', parts: true,
    art: { text: 0, dim: 0, ground: '#1a0e0a', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: .98, line: 1.52 }, ui: { family: 'AI Eb Garamond' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'solid' },
    colors: {
        text: '#efe3d2', dim: '#b8a690', lines: '#8d7a66', line: '#3a2c22', editor: '#120b08', frame: '#120f0d', panel: '#110d0b', raised: '#5a1815', popup: '#130e0b', input: '#0b0807', terminal: '#0d0908', terminalText: '#ecdcc4',
        accent: '#d9a055', accentHover: '#f2bd72', onAccent: '#1c0f02', link: '#a9c0d6', selected: '#fff1dc', selectedHint: '#ffcf7a', selection: '#6a221a', caret: '#ffb04a', error: '#ff7d66', warning: '#f4b84e', ok: '#a9cc85', status: '#d8c6ae'
    },
    syntax: { text: '#efe3d2', comment: '#a58d72', keyword: '#f08a70', type: '#a9c0d6', call: '#f2c878', string: '#b9cf95', number: '#ff9f5c', macro: '#d2a8c8', name: '#fbf2e4', mark: '#b8a690' }
});
