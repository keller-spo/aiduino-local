/*
 * Tokyo at Night
 * Era and references: a side street behind the station, just after the last train. Everything is closed or just about to.
 * Materials: light boxes, wet asphalt, vinyl curtains, steel shutters, paper lanterns.
 * Shapes: upright signs, everything stacked, thin tubes bent by hand.
 * Frame: a neon tube on brackets around every panel, each street sign in its own colour. Lanterns hang from the toolbar.
 * Letters: DotGothic16 like a train display, M Plus 1 Code for code, Dela Gothic One for signs.
 * Movement: tubes that need three tries before they burn.
 * Nobody else would think of:  1. It rains harder while you compile, and stops when it works.
 *                              2. Verify and Upload hang from the toolbar as lanterns and swing when you touch them.
 *                              3. Rain falls into the puddles of the photo, and the neon in them trembles.
 * Photo: an alley in Tokyo after rain, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'tokyo-night-rain', name: 'Tokyo at Night', type: 'dark', group: 'Night', words: 'tokyo japan rain neon signs lantern street city wet alley ramen', mood: 'Last train gone. One more compile', parts: true,
    art: { text: 0, dim: 0, ground: '#0a0c14', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI M Plus 1 Code', size: 1, line: 1.52 }, ui: { family: 'AI M Plus 1 Code' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'solid' },
    colors: {
        text: '#f6eef4', dim: '#b49fb8', lines: '#7a6685', line: '#3d2c48', editor: '#0e0913', frame: '#130c19', panel: '#120b18', raised: '#4a1830', popup: '#110a16', input: '#08050b', terminal: '#0b0710', terminalText: '#ffe9d2',
        accent: '#ff4b52', accentHover: '#ff7a78', onAccent: '#1a0306', link: '#4fd6ff', selected: '#ffffff', selectedHint: '#ffd24a', selection: '#7a2348', caret: '#ff5a96', error: '#ff7a6a', warning: '#ffd24a', ok: '#45eb9c', status: '#ffb84a'
    },
    syntax: { text: '#f6eef4', comment: '#9c8ba5', keyword: '#ff6a9e', type: '#4fd6ff', call: '#ffd24a', string: '#45eb9c', number: '#ff9a5c', macro: '#c39bff', name: '#fdf6fb', mark: '#b49fb8' }
});
