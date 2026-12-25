/*
 * Countdown
 * Era and references: clock radios, lift displays, departure boards, laboratory counters with red digits.
 * Materials: smoked red acrylic in front of black, LED segments that shine through, matt black housing.
 * Shapes: slanted segments with cut ends. Nothing is round.
 * Frame: thick smoked windows with a bright edge where the light enters the acrylic. Unlit segments are visible in it.
 * Letters: DSEG7 for every number, Rajdhani for the window, Martian Mono for code.
 * Movement: digits. They do not move, they switch.
 * Nobody else would think of:  1. Line and column are a real display in the frame, with the ghost of the 8 behind them.
 *                              2. An upload counts down from 100 to 0, like a launch.
 *                              3. The clock at the top blinks its colon with your cursor.
 */
AIduinoThemes.define({
    id: 'seven-segment', name: 'Countdown', type: 'dark', group: 'Terminals and instruments', words: 'seven segment led red digits clock counter smoked acrylic', mood: '00:07. Cut the red wire', parts: true,
    art: { text: 84, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Martian Mono', size: .88, line: 1.62 }, ui: { family: 'AI Rajdhani' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#1a0000' },
    colors: {
        text: '#ffd6cf', dim: '#d0827a', lines: '#a14d46', line: '#4a1512', editor: '#100303', frame: '#140505', panel: '#150505', raised: '#7a120c', popup: '#130404', input: '#090101', terminal: '#0c0202', terminalText: '#ffb3a8',
        accent: '#ff3b2e', accentHover: '#ff6a5e', onAccent: '#1a0000', link: '#ff9a8f', selected: '#ffffff', selectedHint: '#ffd0a0', selection: '#ff4a3c', caret: '#ff3b2e', error: '#ffb020', warning: '#ffd060', ok: '#ffffff', status: '#ffd6cf'
    },
    syntax: { text: '#ffd6cf', comment: '#b8675f', keyword: '#ff6a5e', type: '#ffa38a', call: '#ffffff', string: '#ffb870', number: '#ff8f3d', macro: '#ff8fb0', name: '#ffe4df', mark: '#d0827a' }
});
