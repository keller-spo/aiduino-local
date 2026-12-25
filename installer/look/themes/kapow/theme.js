/*
 * Kapow!
 * Era and references: newspaper comics and pop art, 1955 to 1968, printed badly on cheap paper.
 * Materials: yellowed paper, black ink, four inks that never sit exactly on top of each other.
 * Shapes: panels with thick outlines, speech bubbles, stars that explode.
 * Frame: the window is a comic page. Panels are drawn by hand, a little crooked, with captions in yellow boxes.
 * Letters: Bangers for sounds, Kalam for the window, Commit Mono for code.
 * Movement: bang. Things arrive too big and shake.
 * Nobody else would think of:  1. The captions tell the story of what you do: "Meanwhile, in loop()...".
 *                              2. Suggestions are a speech bubble that comes out of your cursor.
 *                              3. The dots of the picture grow and shrink with the light, real halftone, computed.
 */
AIduinoThemes.define({
    id: 'kapow', name: 'Kapow!', type: 'light', group: 'Art', words: 'comic halftone pop art speech bubble dots ink explosion superhero', mood: 'Meanwhile, in loop()...', parts: true,
    art: { text: 97, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Commit Mono', size: 1, line: 1.5 }, ui: { family: 'AI Kalam' } },
    caret: { cursorStyle: 'line', cursorWidth: 5, cursorBlinking: 'solid' },
    colors: {
        text: '#16130f', dim: '#554c3e', lines: '#857a66', line: '#d5c9a8', editor: '#fffaea', frame: '#fff0bf', panel: '#fff7dd', raised: '#ffd91c', popup: '#fffef6', input: '#ffffff', terminal: '#fffaea', terminalText: '#16130f',
        accent: '#c8191f', accentHover: '#e8393c', onAccent: '#ffffff', link: '#0f5fa8', selected: '#16130f', selectedHint: '#a80c14', selection: '#a6dcf5', caret: '#d81e25', error: '#c8191f', warning: '#8a5200', ok: '#1b7437', status: '#16130f'
    },
    syntax: { text: '#16130f', comment: '#6d6350 italic', keyword: '#c8191f bold', type: '#0f5fa8 bold', call: '#16130f bold', string: '#1b7437', number: '#a03a8c', macro: '#8a5200', name: '#16130f', mark: '#4a4235' }
});
