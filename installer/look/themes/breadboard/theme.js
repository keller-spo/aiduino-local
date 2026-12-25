/*
 * Breadboard
 * Era and references: the desk of everybody who ever started with electronics.
 * Materials: white plastic with square holes, coloured wires with bare ends, brown resistors, clear LEDs, tactile switches.
 * Shapes: a grid of 2.54 mm. Everything snaps to it.
 * Frame: jumper wires. Every panel is wired with its own colour and plugged into real holes at the corners.
 * Letters: Rubik-like round print is not used; Patrick Hand for the notes, Cousine for code.
 * Movement: things get plugged in: a short push and they sit.
 * Nobody else would think of:  1. LEDs in the board light up with the words of your code: red for errors, green when it runs.
 *                              2. The buttons are switches with four legs, the board menu is a paper label.
 *                              3. During an upload the wire between the panels carries the bits you can see.
 */
AIduinoThemes.define({
    id: 'breadboard', name: 'Breadboard', type: 'light', group: 'Terminals and instruments', words: 'jumper wires holes led resistor prototyping white desk', mood: 'It works, do not touch the wires', parts: true,
    art: { text: 93, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Cousine', size: .98, line: 1.5 }, ui: { family: 'AI Patrick Hand' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#22262b', dim: '#5b626b', lines: '#858b92', line: '#cfcabb', editor: '#fbfaf5', frame: '#efece2', panel: '#f4f2ea', raised: '#ffd84a', popup: '#fffdf4', input: '#ffffff', terminal: '#fbfaf5', terminalText: '#22262b',
        accent: '#1d63c4', accentHover: '#3b82e6', onAccent: '#ffffff', link: '#1d63c4', selected: '#1a1400', selectedHint: '#a02010', selection: '#ffe88a', caret: '#d9261c', error: '#c4241a', warning: '#8a5a00', ok: '#1c7a34', status: '#22262b'
    },
    syntax: { text: '#22262b', comment: '#667060', keyword: '#c4241a', type: '#1d63c4', call: '#1c7a34', string: '#9a5200', number: '#7a2fa8', macro: '#0b7285', name: '#22262b', mark: '#4a5058' }
});
