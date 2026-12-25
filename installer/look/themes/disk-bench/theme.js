/*
 * Disk Bench
 * Era and references: home computers of 1985 to 1990 that came with a mouse, four colours and a hand that wanted a floppy disk.
 * Materials: none at all. Blue, orange, white and black, in pixels that are twice as high as wide.
 * Shapes: flat windows with two depth squares in the corner, a dotted drag bar.
 * Frame: white lines two pixels thick, the bar made of blue and white stripes, size handle at the bottom right.
 * Letters: Workbench for everything in the window, Sixtyfour is too wide for code, so Jersey-like pixels come from Pixelify Sans; code in Share Tech Mono.
 * Movement: jumps on a grid of four pixels. Drives click while they read.
 * Nobody else would think of:  1. The depth squares work: they put the output window behind the sketch and back.
 *                              2. A drive light in the bar at the top blinks when something is saved, and the disk really steps through 80 tracks during an upload.
 *                              3. The mouse turns into a small sleeping cloud while the computer is busy.
 */
AIduinoThemes.define({
    id: 'disk-bench', name: 'Disk Bench', type: 'dark', group: 'Retro OS', words: 'amiga workbench 1985 blue orange pixel floppy', mood: 'Four colours, one floppy drive, endless ideas', parts: true,
    art: { text: 100, dim: 100, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Share Tech Mono', size: 1.1, line: 1.36 }, ui: { family: 'AI Workbench' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false, text: '#0050a8' },
    colors: {
        text: '#ffffff', dim: '#b8d6f8', lines: '#86b3e8', line: '#ffffff', editor: '#0050a8', frame: '#0055aa', panel: '#0050a8', raised: '#ff8a1e', popup: '#003a80', input: '#003a80', terminal: '#0050a8', terminalText: '#ffffff',
        accent: '#ff8a1e', accentHover: '#ffb066', onAccent: '#000000', link: '#ffc48a', selected: '#000000', selectedHint: '#003a80', selection: '#ffffff', caret: '#ff8a1e', error: '#ffbc98', warning: '#ffd98a', ok: '#c8ffb0', status: '#0050a8'
    },
    syntax: { text: '#ffffff', comment: '#acd0f6', keyword: '#ffb874', type: '#ffc48a', call: '#ffffff', string: '#ffe1b8', number: '#ffd98a', macro: '#ffb874', name: '#ffffff', mark: '#c4ddf8' }
});
