/*
 * Under Construction
 * Era and references: 1996 to 2000, homepages somebody made in one night and never finished.
 * Materials: tiled star background, thick ridge tables, grey form buttons, pixel animations.
 * Shapes: tables in tables. Everything is centred, nothing lines up.
 * Frame: double ridge borders in grey with a rainbow rule on top, and warning stripes where the work goes on.
 * Letters: Comic Neue for the window, Cousine for code, Libre-looking serif for titles.
 * Movement: animated pictures with four frames. Nothing glides.
 * Nobody else would think of:  1. A visitor counter that really counts: every start of the IDE is one visit.
 *                              2. The next and previous links of a web ring jump through your open sketches.
 *                              3. A little digger works through the stripes while you upload.
 */
AIduinoThemes.define({
    id: 'under-construction', name: 'Under Construction', type: 'dark', group: '2000s and web', words: 'geocities homepage 90s web html tables comic counter gif', mood: 'Best viewed at 800 x 600. Sign my guestbook!', parts: true,
    art: { text: 82, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Cousine', size: 1, line: 1.45 }, ui: { family: 'AI Comic Neue' } },
    caret: { cursorStyle: 'underline', cursorBlinking: 'blink' }, selection: { text: '#ffff00' },
    colors: {
        text: '#ffffff', dim: '#c0c0c0', lines: '#8a8ab0', line: '#6a6a90', editor: '#050518', frame: '#0a0a2a', panel: '#0a0a2a', raised: '#0000c8', popup: '#0a0a2a', input: '#1c1c4a', terminal: '#000000', terminalText: '#00ff40',
        accent: '#ffff00', accentHover: '#ffff90', onAccent: '#000000', link: '#40c8ff', selected: '#ffffff', selectedHint: '#ffff00', selection: '#0000c8', caret: '#ff40ff', error: '#ff6060', warning: '#ffb000', ok: '#00ff40', status: '#ffffff'
    },
    syntax: { text: '#ffffff', comment: '#9c9cc0', keyword: '#ff7aff', type: '#40e0ff', call: '#ffff40', string: '#50ff80', number: '#ffb060', macro: '#ff8080', name: '#ffffff', mark: '#c0c0c0' }
});
