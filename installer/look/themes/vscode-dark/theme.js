/*
 * VS Code Dark
 * Not a design, only the plain look of a modern editor: panels with thin edges and quiet colours.
 * Two layers: the colours of the window and of the code. The edges are in installer/look/aiduino-look.css.
 */
AIduinoThemes.define({
    id: 'vscode-dark', name: 'VS Code Dark', type: 'dark', group: 'Simple', words: 'plain simple vs code visual studio dark black', mood: 'Panels with thin edges, dark', layers: ['ui', 'syntax'],
    colors: {
        text: '#cecbcc', dim: '#918f90', lines: '#666464', line: '#2f2e2e', editor: '#141414', frame: '#0c0c0c', panel: '#141414', raised: '#2b2929', popup: '#181818', input: '#1b1b1b', terminal: '#141414', terminalText: '#cecbcc',
        accent: '#f6c89f', accentHover: '#ffd9b8', onAccent: '#101010', link: '#f6c89f', selected: '#ffffff', selectedHint: '#f6c89f', selection: '#4a3d33', caret: '#f6c89f', error: '#ec8683', warning: '#f6b963', ok: '#8efbe5', status: '#a9a6a7'
    },
    syntax: { text: '#ffffff', comment: '#858384', keyword: '#a9a6a7', type: '#f6c89f', call: '#f6c89f', string: '#8efbe5', number: '#f6c89f', macro: '#a9a6a7', name: '#ffffff', mark: '#cecbcc' }
});
