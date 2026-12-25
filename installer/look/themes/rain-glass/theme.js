/*
 * Rain on Glass
 * Era and references: a window at night, the city out of focus behind it.
 * Materials: wet glass, blurred lights, breath on a cold pane.
 * Shapes: round lights, drops that pull each other in, long tracks.
 * Frame: no metal at all. The frame is fogged glass with water beads that hang from every lower edge.
 * Letters: Sora for the window, Red Hat Mono for code.
 * Movement: slow, downhill.
 * Nobody else would think of:  1. Drops really bend the light behind them: each one holds the city upside down.
 *                              2. Your mouse wipes a clear track through the fog of the frame. It fogs up again.
 *                              3. When a compile fails, lightning. When it works, the rain stops for a moment.
 */
AIduinoThemes.define({
    id: 'rain-glass', name: 'Rain on Glass', type: 'dark', group: 'Nature', words: 'rain window drops bokeh night city cozy wet lofi', mood: 'Stay in and compile', parts: true,
    art: { text: 82, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.54 }, ui: { family: 'AI Sora', size: .95 } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth', cursorSmoothCaretAnimation: 'on' },
    colors: {
        text: '#eaf1f8', dim: '#a9bacb', lines: '#667b90', line: '#2a3c4e', editor: '#0a121b', frame: '#0e1822', panel: '#0d1721', raised: '#274058', popup: '#0f1b27', input: '#081019', terminal: '#09111a', terminalText: '#eaf1f8',
        accent: '#ffb468', accentHover: '#ffcc94', onAccent: '#221206', link: '#8ccdf5', selected: '#ffffff', selectedHint: '#ffcf9c', selection: '#2c5478', caret: '#ffc888', error: '#ff8a86', warning: '#ffc266', ok: '#86dcae', status: '#eaf1f8'
    },
    syntax: { text: '#eaf1f8', comment: '#8095a9 italic', keyword: '#ffb07a', type: '#8ccdf5', call: '#f8dc9a', string: '#93dcb8', number: '#d4b4fa', macro: '#f7a0b8', name: '#f4f8fc', mark: '#a9bacb' }
});
