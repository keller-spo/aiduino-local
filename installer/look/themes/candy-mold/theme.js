/*
 * Candy Mold
 * Era and references: early 2000s plastic. Flip phones with soft-touch shells, toy cameras, gel pens in a clear pouch, ice cube trays in the shape of stars.
 * Materials: soft rubber that is a little matte, and hard candy that shines. Nothing is glass, nothing is chrome.
 * Shapes: everything is cast in a mould: round corners, one highlight on top, one shadow below.
 * Frame: the window is one pink tray. The panels are its places, with a raised lip around each.
 * Letters: M PLUS Rounded 1c for the window, M PLUS 1 Code for code.
 * Movement: buttons are pushed into the mould and come out again.
 * Nobody else would think of:  1. Uploading fills an empty mould, one candy after the other. If it fails, one candy breaks.
 *                              2. The shapes of the mould go on under the code, pressed into the ground.
 *                              3. The tab you are in is a candy that sits in its place. All others are empty places.
 */
AIduinoThemes.define({
    id: 'candy-mold', name: 'Candy Mold', type: 'light', group: '2000s', words: 'pink cute kawaii y2k candy plastic soft touch mould star heart flower butterfly cherry', mood: 'Soft rubber tray, hard shiny candy', parts: true,
    art: { text: 0, dim: 0, ground: '#fbf5f8', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI M Plus 1 Code', size: 1, line: 1.5, weight: 500 }, ui: { family: 'AI M Plus Rounded 1c' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#3f2a32', dim: '#7d5665', lines: '#a9798b', line: '#f7bccd', editor: '#fffafb', frame: '#fff0f3', panel: '#ffd6e0', raised: '#ffc2d2', popup: '#ffffff', input: '#ffffff', terminal: '#ffe8ef', terminalText: '#3f2a32',
        accent: '#d6246a', accentHover: '#ff4d8d', onAccent: '#ffffff', link: '#c41d5f', selected: '#7a0f3a', selectedHint: '#b0195a', selection: '#ffd0dc', caret: '#ff4d8d', error: '#c4231c', warning: '#8f5200', ok: '#12734a', status: '#ffffff'
    },
    syntax: { text: '#3f2a32', comment: '#7f5566', keyword: '#6a3dcb', type: '#97277f', call: '#9e4500', string: '#bd1454', number: '#066275', macro: '#066275', name: '#3f2a32', mark: '#7d5665' }
});
