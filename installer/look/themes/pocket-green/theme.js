/*
 * Pocket Green
 * Era and references: the first handhelds, 1989 to 1996. Under the blanket with a torch.
 * Materials: a reflective display with four shades of green, pale grey plastic, round rubber buttons.
 * Shapes: chunky pixels with a soft shadow, because the display floats above its mirror.
 * Frame: the grey case of a handheld with speaker slots, screws and a battery lamp. The IDE is the display.
 * Letters: Pixelify Sans for the window, Ubuntu Mono for code.
 * Movement: slow pixels. Everything that moves leaves a ghost.
 * Nobody else would think of:  1. The contrast wheel on the side works: turn it and the display gets lighter or darker.
 *                              2. The battery lamp gets weaker after an hour without a save.
 *                              3. Only four shades exist. Keywords are told apart by weight and slant.
 */
AIduinoThemes.define({
    id: 'pocket-green', name: 'Pocket Green', type: 'light', group: 'Games', words: 'handheld lcd pea green four shades 90s portable console pixel', mood: 'Four AA batteries, one long drive', parts: true,
    art: { text: 96, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ubuntu Mono', size: 1.1, line: 1.42 }, ui: { family: 'AI Pixelify Sans' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#c2cc78' },
    colors: {
        text: '#1a2a14', dim: '#2f4424', lines: '#4e6632', line: '#94a450', editor: '#b8c46c', frame: '#aebb62', panel: '#b2be66', raised: '#1a2a14', popup: '#b8c46c', input: '#c2cc78', terminal: '#b8c46c', terminalText: '#1a2a14',
        accent: '#1a2a14', accentHover: '#2f4424', onAccent: '#c2cc78', link: '#1a2a14', selected: '#c2cc78', selectedHint: '#eef4b8', selection: '#1a2a14', caret: '#1a2a14', error: '#1a2a14', warning: '#2f4424', ok: '#1a2a14', status: '#1a2a14'
    },
    syntax: { text: '#1a2a14', comment: '#3a5028 italic', keyword: '#0f1c0a bold', type: '#1a2a14 bold italic', call: '#1a2a14 bold', string: '#2f4424', number: '#0f1c0a', macro: '#2f4424 italic', name: '#1a2a14', mark: '#2f4424' }
});
