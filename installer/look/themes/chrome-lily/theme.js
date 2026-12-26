/*
 * Chrome Lily
 * Era and references: posters and record sleeves of today, laid out with much air, one red and one object.
 * Materials: polished chrome, ink, a clean morning sky.
 * Shapes: hairlines and circles. There are no boxes.
 * Frame: one line of ink on top of each area. The lily grows up through all of them.
 * Letters: Instrument Serif Italic for names, Instrument Sans for the window, JetBrains Mono for code.
 * Movement: the lily sways a little, light glints on the metal.
 * Nobody else would think of:  1. The big red number is the line you are in.
 *                              2. While something runs it is the true percentage, and the flower closes and opens with it.
 *                              3. The flower is the only thing in the window that is not flat.
 * Picture: own work, modelled and rendered in Blender by tools/themes/art/chrome-lily.
 */
AIduinoThemes.define({
    id: 'chrome-lily', name: 'Chrome Lily', type: 'light', group: 'Art', words: 'chrome metal flower lily poster editorial red blue sky minimal serif modern number', mood: 'It opens when your code works', parts: true,
    art: { text: 0, dim: 0, ground: '#e6eff3', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Jetbrains Mono', size: 1, line: 1.57 }, ui: { family: 'AI Instrument Sans' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'blink' },
    colors: {
        text: '#0d1a33', dim: '#43546f', lines: '#4a5c79', line: '#b9c8d4', editor: '#e6eff3', frame: '#e6eff3', panel: '#f3f7f8', raised: '#0d1a33', popup: '#f3f7f8', input: '#f3f7f8', terminal: '#e6eff3', terminalText: '#0d1a33',
        accent: '#0d1a33', accentHover: '#2a3d63', onAccent: '#ffffff', link: '#0b4aa8', selected: '#ffffff', selectedHint: '#ff9a80', selection: '#ffc3b5', caret: '#ff3410', error: '#b32000', warning: '#7f4500', ok: '#0b4aa8', status: '#0d1a33'
    },
    syntax: { text: '#0d1a33', comment: '#4a5c79', keyword: '#b32000', type: '#0b4aa8', call: '#0d1a33 bold', string: '#7f4500', number: '#7f4500', macro: '#b32000', name: '#0d1a33', mark: '#0d1a33' }
});
