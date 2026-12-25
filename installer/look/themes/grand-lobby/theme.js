/*
 * Grand Lobby
 * Era and references: cinemas, liners and skyscrapers of 1925 to 1935.
 * Materials: black lacquer, brass inlays, green marble, frosted glass.
 * Shapes: fans, steps, sunbursts. Everything is symmetrical.
 * Frame: brass lines in three thicknesses with stepped corners and a fan over the editor.
 * Letters: Limelight for titles, Poiret One for the window titles, Federo for the window, Source Code Pro for code.
 * Movement: lift doors. Everything opens from the middle.
 * Nobody else would think of:  1. The upload is a lift: the hand of the floor indicator travels to the top.
 *                              2. The fan over the editor opens when you hover the toolbar.
 *                              3. Dialogs open like lift doors.
 */
AIduinoThemes.define({
    id: 'grand-lobby', name: 'Grand Lobby', type: 'dark', group: 'Art', words: 'art deco gold black geometric fan sunburst 1920s gatsby elevator', mood: 'Going up', parts: true,
    art: { text: 84, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Source Code Pro', size: .98, line: 1.52 }, ui: { family: 'AI Federo' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#f7edd6', dim: '#c2b08a', lines: '#85754f', line: '#40382a', editor: '#0d100f', frame: '#121513', panel: '#111412', raised: '#17463c', popup: '#101311', input: '#080a09', terminal: '#0b0e0d', terminalText: '#f7edd6',
        accent: '#dcb35c', accentHover: '#f2d08a', onAccent: '#1a1204', link: '#7fd0b8', selected: '#fff6dc', selectedHint: '#f7d88c', selection: '#1f5a4c', caret: '#f2d08a', error: '#ff8f7c', warning: '#f0c060', ok: '#8fdcb0', status: '#f7edd6'
    },
    syntax: { text: '#f7edd6', comment: '#9a8b68', keyword: '#e6bc64', type: '#7fd0b8', call: '#fff6dc', string: '#e89f7c', number: '#b9d88a', macro: '#d8a6c4', name: '#f7edd6', mark: '#c2b08a' }
});
