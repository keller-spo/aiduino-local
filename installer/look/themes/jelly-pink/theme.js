/*
 * Jelly Pink
 * Era and references: gel pens, phone charms, sweets in a clear bag, bath pearls, around 1999 to 2003.
 * Materials: see-through jelly with air bubbles that got caught when it set.
 * Shapes: cushions. No straight edge survives, everything bulges a little.
 * Frame: a thick ring of jelly around every panel, lighter where it is thin, with a lens of light at the bottom edge.
 * Letters: Fredoka for the window, Commit Mono for code.
 * Movement: everything squishes: flat first, then too tall, then right.
 * Nobody else would think of:  1. The caught bubbles are different every day of the year, because the date is their seed.
 *                              2. Press a panel edge and the jelly dents and swings back.
 *                              3. The scroll thumb is a jelly bean that gets longer the faster you scroll.
 */
AIduinoThemes.define({
    id: 'jelly-pink', name: 'Jelly Pink', type: 'light', group: '2000s', words: 'bubble gel pink squishy jelly cute translucent', mood: 'Set overnight, with the bubbles still inside', parts: true,
    art: { text: 84, dim: 16, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Commit Mono', size: 1, line: 1.5 }, ui: { family: 'AI Fredoka' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'smooth' },
    colors: {
        text: '#4a1030', dim: '#8a3f66', lines: '#a8638a', line: '#f3b3d3', editor: '#fff8fc', frame: '#ffe1f0', panel: '#ffeef7', raised: '#ff9fcf', popup: '#fff5fb', input: '#ffffff', terminal: '#fff8fc', terminalText: '#4a1030',
        accent: '#c42a7e', accentHover: '#e2529c', onAccent: '#ffffff', link: '#a81f8a', selected: '#3d0a26', selectedHint: '#8a0f55', selection: '#ffc0df', caret: '#e0378f', error: '#b81f2e', warning: '#8a5600', ok: '#1f7a4d', status: '#4a1030'
    },
    syntax: { text: '#4a1030', comment: '#90607c', keyword: '#b3187a', type: '#7a35b5', call: '#c0301f', string: '#17766a', number: '#9a5200', macro: '#5a46c0', name: '#4a1030', mark: '#7a3f5f' }
});
