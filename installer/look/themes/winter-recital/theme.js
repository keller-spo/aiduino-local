/*
 * Winter Recital
 * Era and references: gouache paintings, a library hall at dusk on Christmas evening. Someone has just left the piano. The cat has not.
 * Materials: matte paint in charcoal, coral, slate blue and cream, sealing wax, note paper, piano keys.
 * Shapes: brush strokes. No line is quite straight.
 * Frame: a brushed line around each panel, a garland on top of the sketch, a keyboard below it.
 * Letters: Libre Bodoni for the window, IBM Plex Mono for code.
 * Movement: snow outside, candles that breathe.
 * Nobody else would think of:  1. Every letter you type presses a key of the piano.
 *                              2. While it compiles, the lamps of the garland light up one after the other with the true progress.
 *                              3. While it uploads, the tree lights up from the bottom. The star comes last.
 * Picture: own work, painted stroke by stroke by tools/themes/art/winter-recital.
 */
AIduinoThemes.define({
    id: 'winter-recital', name: 'Winter Recital', type: 'dark', group: 'Night', words: 'christmas tree piano candles snow winter gouache painting library cozy red cream garland music', mood: 'Your code lights up the tree', parts: true,
    art: { text: 0, dim: 0, ground: '#2f2d2d', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Ibm Plex Mono', size: 1.07, line: 1.44 }, ui: { family: 'AI Libre Bodoni' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' },
    colors: {
        text: '#f3dfc4', dim: '#c6b2a4', lines: '#c6b2a4', line: '#4a3a36', editor: '#2f2d2d', frame: '#2b2828', panel: '#262324', raised: '#8c3a34', popup: '#242122', input: '#201d1e', terminal: '#262324', terminalText: '#f3dfc4',
        accent: '#efc08c', accentHover: '#f6d0a0', onAccent: '#3a201d', link: '#f6c993', selected: '#ffeccd', selectedHint: '#ffd9a6', selection: '#7a312c', caret: '#f6d0a0', error: '#f7947c', warning: '#eea676', ok: '#b9c2d4', status: '#c6b2a4'
    },
    syntax: { text: '#f3dfc4', comment: '#c6b2a4 italic', keyword: '#f7947c', type: '#b3bccd', call: '#efc08c', string: '#e2ae99', number: '#eea676', macro: '#f7947c', name: '#f3dfc4', mark: '#f3dfc4' }
});
