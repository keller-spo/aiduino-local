/*
 * Meadow
 * Era and references: home computers around 2001. Friendly, a bit too colourful, everything looks as if you could eat it.
 * Materials: glossy blue enamel, green jelly beans, cream coloured dialog paper.
 * Shapes: title bars like loaves of bread, round only at the top.
 * Frame: fat blue title bars with a light edge on top, the name with a hard little shadow, and a red pill that says close.
 * Letters: Varela Round for names, Source Code Pro for code.
 * Movement: things roll and settle, a balloon comes up from the corner to tell you how it went.
 * Nobody else would think of:  1. The code is written on a cloud that lies on the meadow.
 *                              2. The shadows of the clouds wander over the hills.
 *                              3. The green button starts the upload, and the progress bar runs through the grass as a little green train.
 * Photos: hills and a bank of clouds, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'meadow', name: 'Meadow', type: 'light', group: 'Old desktops', words: 'xp 2001 blue green hill sky friendly glossy', mood: 'Blue enamel, a green hill, not a care in the world', parts: true,
    art: { text: 0, dim: 0, ground: '#f4f7fb', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Source Code Pro', size: 1, line: 1.45 }, ui: { family: 'AI Varela Round' } },
    caret: { cursorStyle: 'line', cursorWidth: 2, cursorBlinking: 'phase' },
    colors: {
        text: '#10203c', dim: '#4d6080', lines: '#6f82a0', line: '#a9bfe4', editor: '#ffffff', frame: '#ece9d8', panel: '#e6eefc', raised: '#c1d6fb', popup: '#ffffff', input: '#ffffff', terminal: '#ffffff', terminalText: '#10203c',
        accent: '#1c56c8', accentHover: '#3f7bee', onAccent: '#ffffff', link: '#0c47b0', selected: '#0a1f4d', selectedHint: '#0c47b0', selection: '#a9c8ff', caret: '#0a2a72', error: '#c4260d', warning: '#8a5a00', ok: '#2a7a12', status: '#ffffff'
    },
    syntax: { text: '#10203c', comment: '#3f7a2b', keyword: '#1c49c9', type: '#0a6e7c', call: '#a5480b', string: '#b0245c', number: '#7a3fb0', macro: '#5a6b10', name: '#10203c', mark: '#3c4f70' }
});
