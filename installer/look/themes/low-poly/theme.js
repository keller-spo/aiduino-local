/*
 * Low Poly 32
 * Era and references: the first consoles with 3D, 1995 to 1999. Triangles that shiver, colours in dots, fog so nobody sees the end.
 * Materials: flat triangles, 15 bit colour with dithering, textures of 32 by 32.
 * Shapes: windows with a gradient from corner to corner and a thin silver border.
 * Frame: menu windows, half transparent, over a scene in real 3D.
 * Letters: Jersey 10 for the window, Share Tech Mono for code.
 * Movement: 15 pictures a second. Corners snap to whole pixels, that is why they shiver.
 * Nobody else would think of:  1. The scene is computed right now, by hand, without your graphics card, like then.
 *                              2. Uploading saves to a memory card, block by block.
 *                              3. The camera flies one step further every time you save.
 */
AIduinoThemes.define({
    id: 'low-poly', name: 'Low Poly 32', type: 'dark', group: 'Games', words: '32 bit low poly 3d polygon dither 90s console memory card', mood: 'Loading... please wait', parts: true,
    art: { text: 84, dim: 0, ground: '#1a1644', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Share Tech Mono', size: 1.05, line: 1.46 }, ui: { family: 'AI Jersey 10' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' },
    colors: {
        text: '#f0f2ff', dim: '#aab2dc', lines: '#6c76a8', line: '#3a4274', editor: '#0c1024', frame: '#141a3a', panel: '#12183a', raised: '#4a3a9a', popup: '#10163a', input: '#080b1c', terminal: '#0a0d20', terminalText: '#f0f2ff',
        accent: '#58e0c0', accentHover: '#98f4dc', onAccent: '#062018', link: '#8cc0ff', selected: '#ffffff', selectedHint: '#98f4dc', selection: '#3a54a8', caret: '#ffb840', error: '#ff7f78', warning: '#ffc050', ok: '#58e0c0', status: '#f0f2ff'
    },
    syntax: { text: '#f0f2ff', comment: '#8c96c8', keyword: '#ff9cc8', type: '#8cc0ff', call: '#58e0c0', string: '#ffd080', number: '#c8a8ff', macro: '#ff9c70', name: '#ffffff', mark: '#aab2dc' }
});
