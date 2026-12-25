/*
 * Insert Coin
 * Era and references: game halls at night. Not the toys, but the machines: heavy boxes that somebody built to be hit with the palm of the hand.
 * Materials: black laminate, printed glass, clear plastic buttons with a lamp inside, a ball top that thousands of hands have polished.
 * Shapes: rings of light around everything that you can press.
 * Frame: the control panel of a machine, black, with a thin band of light at the edge.
 * Letters: Audiowide for the marquee, Tomorrow for the window, Fira Code for code.
 * Movement: lamps. On at once, off slowly.
 * Nobody else would think of:  1. The buttons in the photo light up when you type. Every key hits one of them.
 *                              2. The marquee shows the name of your sketch as the title of the game.
 *                              3. The rings around the stick turn while the board is busy.
 * Photo: the stick of an arcade machine, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'insert-coin', name: 'Insert Coin', type: 'dark', group: 'Games', words: 'arcade machine cabinet joystick buttons lamps night game hall photo', mood: 'Ten more minutes', parts: true,
    art: { text: 0, dim: 0, ground: '#060b16', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .98, line: 1.5 }, ui: { family: 'AI Tomorrow' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#231200' },
    colors: {
        text: '#eef3fa', dim: '#9db0c8', lines: '#64789a', line: '#22334e', editor: '#070c18', frame: '#0a101d', panel: '#0a111f', raised: '#1d4a7c', popup: '#0a1120', input: '#040810', terminal: '#070c17', terminalText: '#eef3fa',
        accent: '#ffb347', accentHover: '#ffd08a', onAccent: '#231200', link: '#5cc0ff', selected: '#ffffff', selectedHint: '#ffd08a', selection: '#ffb347', caret: '#ffb347', error: '#ff7d70', warning: '#ffd05c', ok: '#6fe0b0', status: '#dce6f2'
    },
    syntax: { text: '#eef3fa', comment: '#7f93b0', keyword: '#ff9a6a', type: '#5cc0ff', call: '#ffcf70', string: '#6fe0b0', number: '#ff9ab0', macro: '#c0a8ff', name: '#f8fbff', mark: '#9db0c8' }
});
