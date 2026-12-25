/*
 * Brass Works
 * Era and references: the movement of an old pocket watch under a magnifying glass. The workshops where they were made by hand.
 * Materials: gold-plated bridges, brushed steel, rubies, blued screws.
 * Shapes: wheels with real teeth, polished edges, long stripes that a watchmaker grinds into the plate.
 * Frame: the base plate of a movement with ground stripes. Every opening has a polished golden edge and blued screws.
 * Letters: Playfair Display for names, Kaisei Tokumin for the window, Cousine for code.
 * Movement: it ticks. Once a second something moves on by one tooth.
 * Nobody else would think of:  1. The steel wheel in the photo really turns, one tooth at a time, and its shine stays where the lamp is.
 *                              2. While the board is busy the wheel runs, and when something fails the watch stops.
 *                              3. The line you are in is marked by a ruby, like a bearing.
 * Photo: a watch movement, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'brass-works', name: 'Brass Works', type: 'dark', group: 'Art', words: 'steampunk watch movement gears gold steel ruby clockwork mechanical photo', mood: 'Seventeen jewels and one loop()', parts: true,
    art: { text: 0, dim: 0, ground: '#120b06', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Cousine', size: .98, line: 1.52 }, ui: { family: 'AI Kaisei Tokumin' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#f6e6c8', dim: '#c6a77c', lines: '#8c6f4c', line: '#4a3422', editor: '#170e09', frame: '#21140d', panel: '#1c110b', raised: '#6a3a18', popup: '#1c110b', input: '#0f0805', terminal: '#140b07', terminalText: '#f6e6c8',
        accent: '#e0a648', accentHover: '#f5c878', onAccent: '#201005', link: '#7fd0bc', selected: '#fff3da', selectedHint: '#ffd884', selection: '#6e3f1c', caret: '#ffc861', error: '#ff8468', warning: '#ffc24d', ok: '#9fd48c', status: '#f6e6c8'
    },
    syntax: { text: '#f6e6c8', comment: '#b0977a', keyword: '#f0935a', type: '#7fd0bc', call: '#ffcb6e', string: '#b9cf80', number: '#e8a0a0', macro: '#d0a8d8', name: '#fbf0dc', mark: '#c6a77c' }
});
