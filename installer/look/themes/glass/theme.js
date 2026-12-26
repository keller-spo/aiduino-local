/*
 * Clearlight
 * Era and references: 2006 to 2009. Desktops made of glass, product pages with reflections, music players with round lit buttons.
 * Materials: thick window glass over a picture of light, white enamel, lacquer with a hard gloss in the upper half.
 * Shapes: soft corners, every panel is a window of its own with a rim of glass and a shadow.
 * Frame: the rim shows the picture behind it, blurred, with streaks of light that belong to the room and not to the window.
 * Letters: Selawik (window), Inconsolata (code), dark letters with a white haze on glass.
 * Movement: things appear like breath on a window: they grow a little and become clear.
 * Nobody else would think of:  1. The streaks stay where they are when you move the edge of a panel, only the glass moves.
 *                              2. Buttons light up from below, exactly under your mouse and in the colour of their sign.
 *                              3. Go to another program and the glass fogs over. Come back and it clears.
 */
AIduinoThemes.define({
    id: 'glass', name: 'Clearlight', type: 'light', group: 'Old desktops', words: 'vista aero glass blur windows light', mood: 'Glass, sky and a light that follows your mouse', parts: true,
    art: { text: 90, dim: 28, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Inconsolata', size: 1.12, line: 1.36 }, ui: { family: 'AI Selawik' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'smooth' },
    colors: {
        text: '#14273a', dim: '#45607a', lines: '#6a8299', line: '#a9c4da', editor: '#ffffff', frame: '#e4eff8', panel: '#f1f7fc', raised: '#c5e4f8', popup: '#fbfdff', input: '#ffffff', terminal: '#ffffff', terminalText: '#14273a',
        accent: '#0f6fbd', accentHover: '#2b8fe0', onAccent: '#ffffff', link: '#0b5fae', selected: '#0b2239', selectedHint: '#0b5fae', selection: '#9ed2f5', caret: '#0a5fae', error: '#c02a1a', warning: '#8f5a00', ok: '#2c7d1e', status: '#e8f5ff'
    },
    syntax: { text: '#14273a', comment: '#4c7440', keyword: '#1044b8', type: '#00697f', call: '#8b2f8f', string: '#ad3114', number: '#0f7048', macro: '#5e46b0', name: '#14273a', mark: '#3d566e' }
});
