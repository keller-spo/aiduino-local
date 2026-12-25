/*
 * Medieval Night
 * Era and references: a knight on a hill who looks back at his castle in the last sun. Posters with two colours, the painters of chivalry.
 * Materials: blackened steel with scratches, old brass, chain mail, red wool, embers.
 * Shapes: plates that lie over each other, rolled edges like on a real breastplate, a long blade.
 * Frame: one sheet of black steel. Every opening has a rolled edge of brass, held by rivets. The sun shines on it, deep red.
 * Letters: Cinzel for titles, EB Garamond for the window, IBM Plex Mono for code.
 * Movement: wind. The torn cloth, sparks, steel that gets hot and cools down.
 * Nobody else would think of:  1. The torn cloth moves in the wind, right behind your code.
 *                              2. An upload heats a blade from the hilt to the tip. An error lets it crack.
 *                              3. Helmets of those who are gone stand in the sky, red in red.
 * Photos: the knight, the castle and the helmets are from Unsplash, see CREDITS.md. Put together and painted over: own work.
 */
AIduinoThemes.define({
    id: 'medieval-night', name: 'Medieval Night', type: 'dark', group: 'Night', words: 'knight armour castle sunset red sword steel dark fantasy gothic middle ages painting', mood: 'One last look at the castle', parts: true,
    art: { text: 0, dim: 0, ground: '#1c0404', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: .98, line: 1.52 }, ui: { family: 'AI Eb Garamond' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'solid' },
    colors: {
        text: '#f8ece0', dim: '#cfae9c', lines: '#b08572', line: '#4a1a14', editor: '#1c0504', frame: '#120b0a', panel: '#120808', raised: '#6a120d', popup: '#140807', input: '#0b0504', terminal: '#0e0606', terminalText: '#ecdcc4',
        accent: '#d9a055', accentHover: '#f2bd72', onAccent: '#1c0f02', link: '#a9c0d6', selected: '#fff1dc', selectedHint: '#ffcf7a', selection: '#6a221a', caret: '#ffb04a', error: '#ff7d66', warning: '#f4b84e', ok: '#a9cc85', status: '#d8c6ae'
    },
    syntax: { text: '#f8ece0', comment: '#d09a86', keyword: '#ff9a7c', type: '#b8d0e6', call: '#ffd48a', string: '#d6dfa0', number: '#ffb46a', macro: '#e6b8dc', name: '#fff6ea', mark: '#d8b8a8' }
});
