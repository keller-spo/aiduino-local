/*
 * Safe Room
 * Era and references: slow horror games around the year 2000. The one room with calm music, a box and something to save on.
 * Materials: scratched steel, dirty enamel, old paper, tape. Everything a bit damp.
 * Shapes: slots. Everything you own lies in a square with a worn edge.
 * Frame: steel plates with scratches and rust, riveted by hand, with a slot shadow around every panel.
 * Letters: Special Elite like a typewriter for the window, Courier Prime for code.
 * Movement: almost none. The lamp fails now and then.
 * Nobody else would think of:  1. The heartbeat in the status line is yours: calm when you think, fast when you type, ragged after errors.
 *                              2. Saving is typed letter by letter, like on a typewriter with too little ribbon.
 *                              3. The lamp in the picture flickers when the sketch does not compile.
 */
AIduinoThemes.define({
    id: 'safe-room', name: 'Safe Room', type: 'dark', group: 'Games', words: 'survival horror inventory grimy heartbeat dark corridor typewriter', mood: 'The music is calm here. Save now.', parts: true,
    art: { text: 96, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Courier Prime', size: 1.04, line: 1.46 }, ui: { family: 'AI Special Elite' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' },
    colors: {
        text: '#dfe0d2', dim: '#a5a893', lines: '#6e715e', line: '#3a3c32', editor: '#0d0f0d', frame: '#161814', panel: '#141612', raised: '#4a4a30', popup: '#121410', input: '#0a0b09', terminal: '#0b0c0a', terminalText: '#dfe0d2',
        accent: '#c8b85a', accentHover: '#e2d47c', onAccent: '#17150a', link: '#8fc0b0', selected: '#ffffff', selectedHint: '#f0e08a', selection: '#4c5a3a', caret: '#d8d4a8', error: '#e8705a', warning: '#d8a848', ok: '#8fc878', status: '#dfe0d2'
    },
    syntax: { text: '#dfe0d2', comment: '#828670 italic', keyword: '#d88a6a', type: '#8fc0b0', call: '#d8c86a', string: '#a4c080', number: '#c8a0b8', macro: '#c09868', name: '#eceddf', mark: '#a5a893' }
});
