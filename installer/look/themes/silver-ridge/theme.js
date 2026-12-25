/*
 * Silver Ridge
 * Era and references: computers of layout studios around 1998. Calm light grey, everything has ridges like a thumb wheel.
 * Materials: matte silver plastic with six fine grooves in every title bar.
 * Shapes: small square boxes, hairlines, a lozenge for the scroll thumb.
 * Frame: windows with ridged title bars. The name sits in a gap in the ridges.
 * Letters: Rubik-like calm is wrong here, so Chicago-style weight comes from Tomorrow; code in Courier Prime.
 * Movement: a window can be rolled up like a shade, dialogs zoom out of the place that was clicked.
 * Nobody else would think of:  1. Double click the ridges of the output window and it rolls up like a shade. Again, and it comes down.
 *                              2. The ridges disappear when you work in another program, so the front window is always clear.
 *                              3. While a sketch is sent, a small runner runs along the menu line. He trips when there is an error.
 */
AIduinoThemes.define({
    id: 'silver-ridge', name: 'Silver Ridge', type: 'light', group: 'Retro OS', words: 'classic mac platinum grey pinstripe ridges studio 1998', mood: 'Fine grey ridges and a very calm afternoon', parts: true,
    art: { text: 100, dim: 100, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Courier Prime', size: 1.08, line: 1.35 }, ui: { family: 'AI Tomorrow' } },
    caret: { cursorStyle: 'line', cursorWidth: 1, cursorBlinking: 'blink', cursorSmoothCaretAnimation: 'off' }, selection: { roundedSelection: false },
    colors: {
        text: '#000000', dim: '#505050', lines: '#707070', line: '#9a9a9a', editor: '#ffffff', frame: '#dddddd', panel: '#dddddd', raised: '#333399', popup: '#eeeeee', input: '#ffffff', terminal: '#ffffff', terminalText: '#000000',
        accent: '#333399', accentHover: '#6666cc', onAccent: '#ffffff', link: '#333399', selected: '#ffffff', selectedHint: '#ffffcc', selection: '#ccccff', caret: '#000000', error: '#bb0000', warning: '#7a5200', ok: '#1f6b1f', status: '#000000'
    },
    syntax: { text: '#000000', comment: '#8c2f2f', keyword: '#1a1ab0', type: '#1f6b1f', call: '#5a1f8c', string: '#8a4a00', number: '#006a80', macro: '#6b5a00', name: '#000000', mark: '#333333' }
});
