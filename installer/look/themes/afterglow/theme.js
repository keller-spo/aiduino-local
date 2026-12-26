/*
 * Afterglow
 * Era and references: grainy light paintings, long exposures, a lamp that has just been switched off.
 * Materials: smoked glass, film grain, heat.
 * Shapes: one gigantic dark disc that holds the code. Everything in the window is round or has no edge at all.
 * Frame: none. The rim of the disc is the frame.
 * Letters: JetBrains Mono for everything.
 * Movement: none, on purpose.
 * Nobody else would think of:  1. You write inside of a dark sun.
 *                              2. Every button has the same burning rim as the disc. It runs all around when you point at it.
 *                              3. The only border in the window is one thin line, and it fades out before it reaches the light.
 * Picture: own work, calculated by tools/themes/art/afterglow.
 */
AIduinoThemes.define({
    id: 'afterglow', name: 'Afterglow', type: 'dark', group: 'Art', words: 'gradient grain glow orange red teal heat disc eclipse abstract modern dark minimal', mood: 'The last heat after the lamp goes out', parts: true,
    art: { text: 0, dim: 0, ground: '#0c0f15', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Jetbrains Mono', size: 1.07, line: 1.53 }, ui: { family: 'AI Jetbrains Mono' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'blink' },
    colors: {
        text: '#f1e6d8', dim: '#8fa8a2', lines: '#8fa8a2', line: '#23474a', editor: '#11131b', frame: '#0e1118', panel: '#12161e', raised: '#1e4a4e', popup: '#12161e', input: '#0c0f15', terminal: '#11131b', terminalText: '#f1e6d8',
        accent: '#ff8c3c', accentHover: '#ffb070', onAccent: '#1a0c04', link: '#ffb060', selected: '#fff4e6', selectedHint: '#ffb070', selection: '#1e4a4e', caret: '#ff6228', error: '#ff6a55', warning: '#ffb060', ok: '#7fcbbb', status: '#f1e6d8'
    },
    syntax: { text: '#f1e6d8', comment: '#8fa8a2', keyword: '#ff8c3c bold', type: '#f2b679 bold', call: '#8fd6c6', string: '#e3c79a', number: '#ff8a70', macro: '#c9a58a', name: '#f1e6d8', mark: '#f1e6d8' }
});
