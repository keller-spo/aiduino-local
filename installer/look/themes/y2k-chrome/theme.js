/*
 * Y2K Chrome
 * Era and references: 1998 to 2003. Record sleeves with poured metal, start-up screens of game consoles, techno flyers with tiny measuring marks.
 * Materials: mercury, cobalt glass, a printed dot pattern, one acid lamp.
 * Shapes: cut corners, needle points, metal that gets thick where seams meet.
 * Frame: one single piece of liquid metal between all panels, calculated for the real size of the window.
 * Letters: Michroma (labels), Chakra Petch (window), Kode Mono (code).
 * Movement: metal snaps. Things arrive fast and stop dead, light rolls over them.
 * Nobody else would think of:  1. Drag the edge of a panel and the metal pours itself anew, with drops where seams meet.
 *                              2. While a sketch uploads, a drop of mercury runs through the seam around the editor. An error makes the metal spike like a magnet fluid.
 *                              3. The small print engraved in the metal is real: name of the sketch, lines, board.
 */
AIduinoThemes.define({
    id: 'y2k-chrome', name: 'Y2K Chrome', type: 'dark', group: '2000s and web', words: 'chrome liquid metal star blue sleek techno', mood: 'Liquid metal poured between the panels', parts: true,
    art: { text: 84, dim: 8, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Kode Mono', size: 1, line: 1.5, spacing: 0 }, ui: { family: 'AI Chakra Petch' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' },
    colors: {
        text: '#e6f1ff', dim: '#93b2e0', lines: '#5f83c4', line: '#1c3f8f', editor: '#040a22', frame: '#050c28', panel: '#050d2c', raised: '#12337f', popup: '#050c28', input: '#071238', terminal: '#030716', terminalText: '#cfe4ff',
        accent: '#d6ff3b', accentHover: '#ecff9a', onAccent: '#0a1000', link: '#7fd0ff', selected: '#ffffff', selectedHint: '#0d3dff', selection: '#2f62ff60', caret: '#ffffff', error: '#ff5a4f', warning: '#ffb629', ok: '#7dffb2', status: '#c4dcff'
    },
    syntax: { text: '#e6f1ff', comment: '#86a3d6', keyword: '#8fb8ff', type: '#7fe3ff', call: '#d6ff3b', string: '#ffb3dd', number: '#ffcf5c', macro: '#c3b1ff', name: '#f4f9ff', mark: '#a9c4f2' }
});
