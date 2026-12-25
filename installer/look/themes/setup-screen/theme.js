/*
 * Setup Screen
 * Era and references: the blue page behind the "press a key" message, 1990 to 2005. Tools that ran before anything else did.
 * Materials: letters. Every line, corner and shadow is a character.
 * Shapes: double lines around the outside, single lines inside, boxes with a black shadow two letters wide.
 * Frame: a page of 80 or more columns with a title in the middle of the top line and a line of keys at the bottom.
 * Letters: DotGothic16 for the window, Red Hat Mono for code.
 * Movement: nothing moves. Things are printed.
 * Nobody else would think of:  1. The frame is really built from box letters that are counted out for the size of the window.
 *                              2. The keys at the bottom are the real shortcuts of the IDE.
 *                              3. The help on the right edge of the title tells the true temperature: how many lines you have typed since the start.
 */
AIduinoThemes.define({
    id: 'setup-screen', name: 'Setup Screen', type: 'dark', group: 'Retro OS', words: 'bios blue dos text mode turbo setup', mood: 'Double lines on blue. Press a key to go on', parts: true,
    art: { text: 100, dim: 100, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.4 }, ui: { family: 'AI Dotgothic16' } },
    caret: { cursorStyle: 'underline', cursorBlinking: 'solid', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false, text: '#0000a8' },
    colors: {
        text: '#d8d8d8', dim: '#a8b4e8', lines: '#7f8ee0', line: '#8c9cf0', editor: '#0000a8', frame: '#0000a8', panel: '#0000a8', raised: '#00a8a8', popup: '#00a8a8', input: '#000060', terminal: '#000000', terminalText: '#d8d8d8',
        accent: '#fefe54', accentHover: '#ffffff', onAccent: '#0000a8', link: '#54fefe', selected: '#000000', selectedHint: '#7a0000', selection: '#d8d8d8', caret: '#fefe54', error: '#ff8a8a', warning: '#fefe54', ok: '#54fe54', status: '#000000'
    },
    syntax: { text: '#fefe54', comment: '#a8b4e8', keyword: '#ffffff', type: '#54fefe', call: '#fefe54', string: '#54fe54', number: '#ff9cff', macro: '#54fe54', name: '#fefe9c', mark: '#d8d8d8' }
});
