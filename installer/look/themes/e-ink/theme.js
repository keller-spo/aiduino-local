/*
 * Slow Paper
 * Era and references: electronic paper readers and shelf labels.
 * Materials: matt grey-white film, black pigment that settles, light grey plastic.
 * Shapes: hairlines, dots instead of grey, generous margins like a book.
 * Frame: a flat reader with one thin inner edge. Panels are pages, separated by single lines.
 * Letters: Special-purpose book face Libertinus Mono for code, Sora for the window.
 * Movement: none. The page refreshes: black, white, there.
 * Nobody else would think of:  1. What was on the page before stays as a faint ghost until the next full refresh.
 *                              2. Syntax is told apart by weight, slant and underline, not by colour.
 *                              3. The scrollbar is the thickness of the book: pages read and pages to go.
 */
AIduinoThemes.define({
    id: 'e-ink', name: 'Slow Paper', type: 'light', group: 'Terminals and instruments', words: 'e-ink paper reader black white calm ghosting refresh book', mood: 'No glow. Just the page.', parts: true,
    art: { text: 100, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Libertinus Mono', size: 1.06, line: 1.5 }, ui: { family: 'AI Sora' } },
    caret: { cursorStyle: 'underline-thin', cursorBlinking: 'solid' }, selection: { text: '#e4e3dd' },
    colors: {
        text: '#1b1b1a', dim: '#4d4d4a', lines: '#7a7a75', line: '#a9a8a1', editor: '#e4e3dd', frame: '#dddcd5', panel: '#e0dfd8', raised: '#1b1b1a', popup: '#e4e3dd', input: '#e9e8e2', terminal: '#e4e3dd', terminalText: '#1b1b1a',
        accent: '#1b1b1a', accentHover: '#3a3a38', onAccent: '#e4e3dd', link: '#1b1b1a', selected: '#ffffff', selectedHint: '#ffffff', selection: '#1b1b1a', caret: '#1b1b1a', error: '#1b1b1a', warning: '#3a3a38', ok: '#1b1b1a', status: '#1b1b1a'
    },
    syntax: { text: '#1b1b1a', comment: '#5a5a56 italic', keyword: '#000000 bold', type: '#2a2a28 bold italic', call: '#1b1b1a underline', string: '#4a4a46', number: '#1b1b1a bold', macro: '#2a2a28 italic', name: '#1b1b1a', mark: '#3a3a38' }
});
