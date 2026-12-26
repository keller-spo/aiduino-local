/*
 * Phosphor
 * Era and references: 1978 to 1984. Terminals in a workshop, vector displays, service manuals, a label printed with a tape embosser.
 * Materials: putty coloured plastic with a fine grain, smoked glass, a layer of glowing dust.
 * Shapes: one big soft opening, everything inside drawn with a single beam that overshoots at the corners.
 * Frame: a molded monitor around the whole window, lit from above, with the glow of the screen on its inner lip.
 * Letters: VT323, white on black turned around for everything that is chosen.
 * Movement: nothing slides. Things are drawn, flip to inverse, and fade out slowly.
 * Nobody else would think of:  1. The picture is a place inside the tube: clouds drawn dot by dot float through a room of lines and mirror in the floor.
 *                              2. The knobs work: turn them for brightness and lines. The switch really switches the theme off, with the dot in the middle.
 *                              3. The tube remembers: the cursor leaves a trail, and errors glow orange, as on the rare tubes that could change colour with the strength of the beam.
 */
AIduinoThemes.define({
    id: 'crt-green', name: 'Phosphor', type: 'dark', group: 'Terminals and instruments', words: 'crt green monitor terminal retro scanlines clouds wireframe grid', mood: 'An old green monitor that still smells of warm dust', parts: true,
    art: { text: 0, dim: 0, ground: '#020b05', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI VT323', size: 1.3, line: 1.17 }, ui: { family: 'AI VT323' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false, text: '#02120a' },
    colors: {
        text: '#6df297', dim: '#43b869', lines: '#2f9a53', line: '#1f7a3e', editor: '#020b05', frame: '#020b05', panel: '#020b05', raised: '#5df08a', popup: '#020b05', input: '#031509', terminal: '#020b05', terminalText: '#6df297',
        accent: '#5df08a', accentHover: '#b6ffcb', onAccent: '#02120a', link: '#c6ffd7', selected: '#02120a', selectedHint: '#00511f', selection: '#5df08a', caret: '#9dffbb', error: '#ff9a45', warning: '#ffd274', ok: '#d9ffe4', status: '#6df297'
    },
    syntax: { text: '#5fe88b', comment: '#3fa862', keyword: '#e2ffeb', type: '#a4ffc0', call: '#f0fff4', string: '#8ff0ac', number: '#c4ffd6', macro: '#8ff0ac', name: '#6df297', mark: '#4cc574' }
});
