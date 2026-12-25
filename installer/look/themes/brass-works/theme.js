/*
 * Brass Works
 * Era and references: engine rooms and pocket watches of the eighteen-nineties, and all the novels that did not stop there.
 * Materials: polished brass, copper with green in the corners, dark leather, thick glass.
 * Shapes: gears that really mesh, round gauges, bolted flanges.
 * Frame: leather with brass tubes, held by riveted flanges in the corners.
 * Letters: Rye for name plates, Kaisei Tokumin for the window, Cousine for code.
 * Movement: gears turn, needles swing past their mark and settle.
 * Nobody else would think of:  1. The gears at the top are driven by your typing and by the compiler. Teeth counts are right.
 *                              2. The steam gauge shows how much you have changed since the last save. It opens a valve when you save.
 *                              3. An error blows the whistle, and the needle shakes in the red.
 */
AIduinoThemes.define({
    id: 'brass-works', name: 'Brass Works', type: 'dark', group: 'Art', words: 'steampunk brass gears copper gauge rivets leather victorian steam', mood: 'Full steam, mind the loop()', parts: true,
    art: { text: 97, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Cousine', size: .98, line: 1.52 }, ui: { family: 'AI Kaisei Tokumin' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#f6e6c8', dim: '#c6a77c', lines: '#8c6f4c', line: '#4a3422', editor: '#170e09', frame: '#21140d', panel: '#1c110b', raised: '#6a3a18', popup: '#1c110b', input: '#0f0805', terminal: '#140b07', terminalText: '#f6e6c8',
        accent: '#e0a648', accentHover: '#f5c878', onAccent: '#201005', link: '#7fd0bc', selected: '#fff3da', selectedHint: '#ffd884', selection: '#6e3f1c', caret: '#ffc861', error: '#ff8468', warning: '#ffc24d', ok: '#9fd48c', status: '#f6e6c8'
    },
    syntax: { text: '#f6e6c8', comment: '#a0855f', keyword: '#f0935a', type: '#7fd0bc', call: '#ffcb6e', string: '#b9cf80', number: '#e8a0a0', macro: '#d0a8d8', name: '#fbf0dc', mark: '#c6a77c' }
});
