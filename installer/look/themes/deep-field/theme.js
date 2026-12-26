/*
 * Deep Field
 * Era and references: long exposures of a space telescope, star charts, brass orreries.
 * Materials: gas, dust, light from very far away. Thin gold lines like on a chart.
 * Shapes: circles and parts of circles. Every corner is an orbit.
 * Frame: thin orbit lines run around the panels, planets travel on them, at the corners they swing wide.
 * Letters: Sora for the window, Geist Mono for code.
 * Movement: orbits. Slow outside, quick near the centre.
 * Nobody else would think of:  1. The planets on the frame are your open sketches. The bright one is the one you are in.
 *                              2. Three layers of stars move against each other with your mouse.
 *                              3. The moon in the status line has the real phase of tonight.
 */
AIduinoThemes.define({
    id: 'deep-field', name: 'Deep Field', type: 'dark', group: 'Space and night', words: 'space nebula stars planet orbit galaxy cosmos telescope', mood: 'The light left before you were born', parts: true,
    art: { text: 70, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Geist Mono', size: .98, line: 1.52 }, ui: { family: 'AI Sora' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'smooth' },
    colors: {
        text: '#eef0ff', dim: '#a6abd4', lines: '#6d73a6', line: '#343a68', editor: '#080a1c', frame: '#0b0e26', panel: '#0a0d22', raised: '#2a3376', popup: '#0a0d22', input: '#060818', terminal: '#070918', terminalText: '#e3e6ff',
        accent: '#ffc98a', accentHover: '#ffdcb0', onAccent: '#1c1204', link: '#8fc7ff', selected: '#ffffff', selectedHint: '#ffc98a', selection: '#3c4aa8', caret: '#ffe2bd', error: '#ff8a80', warning: '#ffc65c', ok: '#8df0c8', status: '#eef0ff'
    },
    syntax: { text: '#eef0ff', comment: '#8a90c0', keyword: '#ff9fc6', type: '#8fc7ff', call: '#ffc98a', string: '#9ce8c4', number: '#c9b0ff', macro: '#ffa98f', name: '#f7f8ff', mark: '#a6abd4' }
});
