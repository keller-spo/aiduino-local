/*
 * Green and Gold
 * Era and references: a circuit board under the microscope, fresh from the factory.
 * Materials: green solder mask, gold plated copper, white print, black epoxy.
 * Shapes: traces that only turn by 45 degrees, round vias, pads in rows.
 * Frame: a bundle of gold traces runs around every panel and connects them to each other, with vias at the corners.
 * Letters: Chivo Mono for code, Barlow Condensed like the white print on boards.
 * Movement: signals. Light runs along copper and nowhere else.
 * Nobody else would think of:  1. A signal leaves the button you press and runs to the panel that answers.
 *                              2. The print next to every panel says what it is: J1, U1, CN2.
 *                              3. Errors are a burnt spot with smoke marks on the mask.
 */
AIduinoThemes.define({
    id: 'green-gold', name: 'Green and Gold', type: 'dark', group: 'Terminals and instruments', words: 'pcb circuit board traces copper vias solder green gold', mood: 'Every line goes somewhere', parts: true,
    art: { text: 88, dim: 20, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Chivo Mono', size: .98, line: 1.5 }, ui: { family: 'AI Barlow Condensed' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' }, selection: { text: '#062012' },
    colors: {
        text: '#eafff2', dim: '#9fd0b2', lines: '#5d9c78', line: '#2f7a53', editor: '#07291a', frame: '#0a3522', panel: '#09301f', raised: '#1b6b45', popup: '#072a1a', input: '#041c11', terminal: '#051f13', terminalText: '#eafff2',
        accent: '#f2c75c', accentHover: '#ffe08f', onAccent: '#2a1c00', link: '#8fe8ff', selected: '#ffffff', selectedHint: '#ffe08f', selection: '#f2c75c', caret: '#ffe08f', error: '#ff8a70', warning: '#ffd05c', ok: '#8dffb4', status: '#eafff2'
    },
    syntax: { text: '#eafff2', comment: '#84b898', keyword: '#f2c75c', type: '#8fe8ff', call: '#ffffff', string: '#ffb48a', number: '#c9f56a', macro: '#ffa9c9', name: '#eafff2', mark: '#9fd0b2' }
});
