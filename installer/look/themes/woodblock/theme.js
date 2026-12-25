/*
 * Woodblock
 * Era and references: Japanese prints of 1830 to 1860. One block for every colour, printed by hand on mulberry paper.
 * Materials: handmade paper, indigo, pale red, soot ink, wood grain that shows in the sky.
 * Shapes: long curves with a thick and a thin end. Claws of foam.
 * Frame: the border of a print: a thin double line, a title card with a red edge, a seal at the lower right.
 * Letters: Shippori Mincho for the window, Kaisei for titles, M Plus 1 Code for code.
 * Movement: one colour after the other, like a printer lays the sheets.
 * Nobody else would think of:  1. The seal is made from the letters of your sketch name, a different one for every sketch.
 *                              2. While it uploads the print is made block by block: line, light blue, dark blue, red.
 *                              3. The Great Wave itself. Under the code only the first block is printed, the pale lines. To the right the colours follow, and the sea moves.
 * Picture: Katsushika Hokusai, Under the Wave off Kanagawa, about 1831. The Metropolitan Museum of Art, public domain. Mirrored, like it is carved into the block.
 */
AIduinoThemes.define({
    id: 'woodblock', name: 'Woodblock', type: 'light', group: 'Art', words: 'ukiyo-e hokusai great wave japanese print mountain fuji indigo paper seal sea', mood: 'Thirty-six views of one LED', parts: true,
    art: { text: 0, dim: 0, ground: '#f0e7d0', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI M Plus 1 Code', size: 1, line: 1.52 }, ui: { family: 'AI Shippori Mincho' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'phase' },
    colors: {
        text: '#1c2233', dim: '#545a68', lines: '#7c7f80', line: '#cfc5a9', editor: '#f4ebd4', frame: '#ebdfc2', panel: '#f0e5cb', raised: '#1f3a63', popup: '#f7efdb', input: '#fbf5e6', terminal: '#f4ebd4', terminalText: '#1c2233',
        accent: '#1f3a63', accentHover: '#35588e', onAccent: '#f7efdb', link: '#1f4f86', selected: '#f7efdb', selectedHint: '#ffc9a8', selection: '#b9cfda', caret: '#b8321e', error: '#a82a18', warning: '#7a5200', ok: '#2f6040', status: '#1c2233'
    },
    syntax: { text: '#1c2233', comment: '#5a5d54 italic', keyword: '#a82a18', type: '#1f4f86', call: '#14365f bold', string: '#6b5410', number: '#6a3560', macro: '#2f6040', name: '#1c2233', mark: '#474d5a' }
});
