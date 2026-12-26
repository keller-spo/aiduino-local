/*
 * VS Code Light
 * Not a design, only the plain look of a modern editor: panels with thin edges and quiet colours.
 * Two layers: the colours of the window and of the code. The edges are in installer/look/aiduino-look.css.
 */
AIduinoThemes.define({
    id: 'vscode-light', name: 'VS Code Light', type: 'light', group: 'Simple', words: 'plain simple vs code visual studio light white', mood: 'Panels with thin edges, light', layers: ['ui', 'syntax'],
    colors: {
        text: '#33302f', dim: '#66615f', lines: '#8d8886', line: '#dedad8', editor: '#ffffff', frame: '#f4f2f1', panel: '#fbfaf9', raised: '#f3e4d8', popup: '#ffffff', input: '#ffffff', terminal: '#ffffff', terminalText: '#33302f',
        accent: '#9c4f14', accentHover: '#b8611c', onAccent: '#ffffff', link: '#9c4f14', selected: '#2a1a0e', selectedHint: '#8a4310', selection: '#f6dcc6', caret: '#9c4f14', error: '#b3261e', warning: '#8a5a00', ok: '#0b6e5e', status: '#5c5755'
    },
    syntax: { text: '#1f1c1b', comment: '#746e6b', keyword: '#6b6562', type: '#9c4f14', call: '#9c4f14', string: '#0b6e5e', number: '#9c4f14', macro: '#6b6562', name: '#1f1c1b', mark: '#4a4543' }
});
