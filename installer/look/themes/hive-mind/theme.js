/*
 * Hive Mind
 * Era and references: the inside of something that grew. Insect wings, deep sea animals, wet leaves under a lamp.
 * Materials: membrane with veins, cartilage, slime that shines, a green light from inside.
 * Shapes: nothing was built. Holes grow open, edges are lips.
 * Frame: living tissue around every panel. Its edge breathes, veins run through it, wet highlights slide over it.
 * Letters: Nova Mono-like letters are too weak to read, so Exo 2 for the window and Sometype Mono for code.
 * Movement: opening and closing, like a gill.
 * Nobody else would think of:  1. Your typing is its pulse. The faster you write, the faster it beats.
 *                              2. Buttons are pores that close when you press them.
 *                              3. When an upload succeeds, the glow travels through the veins out to all edges.
 */
AIduinoThemes.define({
    id: 'hive-mind', name: 'Hive Mind', type: 'dark', group: 'Sci-fi', words: 'alien biotech organic veins membrane slime green creature living', mood: 'It likes your code. It is warm', parts: true,
    art: { text: 88, dim: 26, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Sometype Mono', size: 1.02, line: 1.5 }, ui: { family: 'AI Exo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' },
    colors: {
        text: '#e6f3dc', dim: '#a2b894', lines: '#6a8060', line: '#34432e', editor: '#0b100c', frame: '#141a12', panel: '#111710', raised: '#3a5a26', popup: '#0f150e', input: '#080c08', terminal: '#0a0f0a', terminalText: '#dcf5c4',
        accent: '#b4f04a', accentHover: '#cfff7a', onAccent: '#121c04', link: '#6ee8c8', selected: '#ffffff', selectedHint: '#d8ff8a', selection: '#3c6a3a', caret: '#ff8a9a', error: '#ff7f8a', warning: '#ffc45a', ok: '#b4f04a', status: '#e6f3dc'
    },
    syntax: { text: '#e6f3dc', comment: '#849a78', keyword: '#ff93a4', type: '#6ee8c8', call: '#b4f04a', string: '#f0c878', number: '#d0a8f0', macro: '#f0a070', name: '#f2fae8', mark: '#a2b894' }
});
