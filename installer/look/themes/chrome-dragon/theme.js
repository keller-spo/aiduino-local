/*
 * Chrome Dragon
 * Era and references: airbrushed tank art, chrome tattoos, sports car dashboards around 2001.
 * Materials: black chrome, red enamel, dark glass, evening sky.
 * Shapes: round chrome rods and stars with long thin rays.
 * Frame: a rod of black chrome around every area. The dragon climbs over it.
 * Letters: Michroma for names, Instrument Sans for the window, Geist Mono for code.
 * Movement: the dragon floats a little, light runs over his chrome, single glints. He reacts to nothing, on purpose.
 * Nobody else would think of:  1. The dragon leaves the code window: over the frame, over Output, almost out of the window.
 *                              2. The frames and buttons are made of the same chrome as he is.
 *                              3. Upload sits in front of a small copy of his star. It turns when you point at it.
 * Picture: made by the owner of this project with ChatGPT. See CREDITS.md.
 */
AIduinoThemes.define({
    id: 'chrome-dragon', name: 'Chrome Dragon', type: 'dark', group: 'Night', words: 'dragon chrome airbrush red star blue sky metal tattoo y2k silver', mood: 'Black chrome, one red star', parts: true,
    art: { text: 0, dim: 0, ground: '#0a1c3a', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Geist Mono', size: 1.04, line: 1.51 }, ui: { family: 'AI Instrument Sans' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'blink' },
    colors: {
        text: '#f2f6f9', dim: '#b7c9d8', lines: '#91abc2', line: '#3d5470', editor: '#0a1c3a', frame: '#081530', panel: '#071124', raised: '#d81802', popup: '#071124', input: '#071124', terminal: '#081730', terminalText: '#dbe6ee',
        accent: '#db1a04', accentHover: '#e8260c', onAccent: '#ffffff', link: '#8fd0f5', selected: '#ffffff', selectedHint: '#ffffff', selection: '#8a1a20', caret: '#fc1e06', error: '#ff9a85', warning: '#f3d24a', ok: '#8fd0f5', status: '#f2f6f9'
    },
    syntax: { text: '#f2f6f9', comment: '#a3bacd', keyword: '#ff9a85', type: '#8fd0f5', call: '#ffffff', string: '#f3d24a', number: '#f3d24a', macro: '#ff9a85', name: '#f2f6f9', mark: '#f2f6f9' }
});
