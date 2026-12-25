/*
 * Black and Gold
 * Era and references: a circuit board under the microscope, fresh from the factory. The expensive kind, with matte black mask and gold.
 * Materials: matte black solder mask, gold plated copper, black epoxy with letters burnt in by a laser.
 * Shapes: traces that only turn by 45 degrees, round vias, pads in rows.
 * Frame: a thin bundle of gold traces runs around every panel, with vias at the corners.
 * Letters: Chivo Mono for code, Barlow Condensed like the print on boards.
 * Movement: signals. Light runs along copper and nowhere else.
 * Nobody else would think of:  1. The chip on the board is a real ATmega128A, with as many pins as the pads of the photo have.
 *                              2. A signal leaves the button you press and runs to the panel that answers.
 *                              3. Every now and then the light over the microscope moves, and all the gold answers.
 * Photo: a black circuit board, from Unsplash, see CREDITS.md. The chip is own work.
 */
AIduinoThemes.define({
    id: 'green-gold', name: 'Black and Gold', type: 'dark', group: 'Terminals and instruments', words: 'pcb circuit board black gold traces copper chip atmega microcontroller electronics photo', mood: 'Every line goes somewhere', parts: true,
    art: { text: 0, dim: 0, ground: '#0c0c0d', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Chivo Mono', size: .98, line: 1.5 }, ui: { family: 'AI Barlow Condensed' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' }, selection: { text: '#1c1200' },
    colors: {
        text: '#f2efe8', dim: '#b5ae9f', lines: '#857d6c', line: '#3a362e', editor: '#0d0d0e', frame: '#111112', panel: '#121213', raised: '#4a3a17', popup: '#141415', input: '#09090a', terminal: '#0b0b0c', terminalText: '#f2efe8',
        accent: '#e8bd5c', accentHover: '#ffdf95', onAccent: '#221700', link: '#8fcfe8', selected: '#ffffff', selectedHint: '#ffdf95', selection: '#e8bd5c', caret: '#ffdf95', error: '#ff8a70', warning: '#ffc25c', ok: '#9fe0a8', status: '#e4decf'
    },
    syntax: { text: '#f2efe8', comment: '#968e7d', keyword: '#e8bd5c', type: '#8fcfe8', call: '#ffffff', string: '#e8a27c', number: '#c8dc8c', macro: '#e0a8c8', name: '#f8f5ee', mark: '#b5ae9f' }
});
