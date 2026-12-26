/*
 * Medieval Night
 * Era and references: the last light after a battle, painters of chivalry around 1900.
 * Materials: black steel, worn brass, twisted rope of brass, oxblood leather, red enamel, sealing wax.
 * Shapes: riveted corners with thorns, a shield, a seal, a blade.
 * Frame: only the editor wears the rope of brass and the thorns. The other panels sit in quiet black steel.
 * Letters: Grenze Gotisch for titles, Grenze for the window, IBM Plex Mono for code.
 * Movement: wind in the meadow, sparks, two birds now and then. Nothing is in a hurry.
 * Nobody else would think of:  1. The brass on top of the editor heats up from left to right. The hot end is the true progress.
 *                              2. Upload is a seal of wax.
 *                              3. The sun behind the castle goes dim when the compiler finds a mistake.
 * Picture: AI-generated, supplied by the owner of this project, see CREDITS.md. Everything around it is own work.
 */
AIduinoThemes.define({
    id: 'medieval-night', name: 'Medieval Night', type: 'dark', group: 'Night', words: 'knight armour castle sunset red sword steel brass leather dark fantasy gothic middle ages painting meadow', mood: 'One last look at the castle', parts: true,
    art: { text: 0, dim: 0, ground: '#2a1210', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: 1, line: 1.5 }, ui: { family: 'AI Grenze' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'solid' },
    colors: {
        text: '#f6e9dc', dim: '#c4a897', lines: '#c0a08c', line: '#4a2c18', editor: '#2a1210', frame: '#1b0b09', panel: '#0f0a09', raised: '#8e2620', popup: '#120b0a', input: '#1c1310', terminal: '#0f0a09', terminalText: '#e6d3c4',
        accent: '#d9a35a', accentHover: '#f0c890', onAccent: '#1c0f02', link: '#ffc07a', selected: '#fff1dc', selectedHint: '#ffd9a0', selection: '#7a2a1e', caret: '#ffb45e', error: '#ff9a8a', warning: '#f2b04c', ok: '#d6cc86', status: '#e8d2be'
    },
    syntax: { text: '#f6e9dc', comment: '#d8bfae', keyword: '#ffb296', type: '#f5c986', call: '#ffd9a8', string: '#d9cf9a', number: '#ffb99c', macro: '#ffb296', name: '#fff4e8', mark: '#e2cbb8' }
});
