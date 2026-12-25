/*
 * Desk Lamp
 * Era and references: your own desk at one in the morning, while everybody else sleeps.
 * Materials: oiled wood, enamel, paper, masking tape, one warm bulb.
 * Shapes: soft corners, tape strips, index cards.
 * Frame: a wooden desk seen from above. Panels are sheets of dark paper held with masking tape.
 * Letters: Outfit for the window, Kalam for notes by hand, Fira Code for code.
 * Movement: cards are laid down. Nothing hurries.
 * Nobody else would think of:  1. The lamp has a cord. Pull it and the room goes dark, except for the LED.
 *                              2. The light gets warmer and lower the later it is.
 *                              3. Steam rises from the mug until you have not typed for ten minutes. Then the coffee is cold.
 */
AIduinoThemes.define({
    id: 'desk-lamp', name: 'Desk Lamp', type: 'dark', group: 'Nature', words: 'cozy desk lamp warm wood night coffee calm study lofi', mood: 'One more try, then bed', parts: true,
    art: { text: 85, dim: 0, ground: '#1b1218', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .97, line: 1.55 }, ui: { family: 'AI Outfit' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#f6e9d8', dim: '#c3a88c', lines: '#8a715a', line: '#4c3828', editor: '#1d140f', frame: '#2a1c14', panel: '#251912', raised: '#6b4326', popup: '#281b13', input: '#160e0a', terminal: '#1a120d', terminalText: '#f6e9d8',
        accent: '#ffb454', accentHover: '#ffca86', onAccent: '#2a1504', link: '#7fc8bc', selected: '#fff6ea', selectedHint: '#ffd296', selection: '#6b4426', caret: '#ffc46e', error: '#ff8f78', warning: '#ffc05c', ok: '#a8d08a', status: '#f6e9d8'
    },
    syntax: { text: '#f6e9d8', comment: '#a68a70 italic', keyword: '#ff9e6a', type: '#7fc8bc', call: '#ffce7a', string: '#b8cf86', number: '#eba6a0', macro: '#d0abd6', name: '#fbf2e6', mark: '#c3a88c' }
});
