/* Soft Touch: a calm window without decoration, and the cursor of VS Code, only softer. Dark, light, and the colours of Arduino IDE. */
AIduinoThemes.define({
    id: 'soft', name: 'Soft Touch', type: 'dark', group: 'Small', words: 'default plain simple dark light arduino cursor block smooth rounded selection minimal', mood: 'Calm and simple. Dark, light or Arduino', setName: 'Dark', follows: true, layers: ['ui', 'syntax', 'caret', 'selection'],
    caret: { cursorStyle: 'block', cursorBlinking: 'smooth' },
    colors: {
        text: '#d6dae0', dim: '#9aa1ac', lines: '#6d7480', line: '#2f333b', editor: '#1b1d22', frame: '#15171b', panel: '#191b20', raised: '#2f3a4c', popup: '#22252b', input: '#121418', terminal: '#17191d', terminalText: '#d6dae0',
        accent: '#7ab0ff', accentHover: '#9cc5ff', onAccent: '#0c1626', link: '#8abaff', selected: '#ffffff', selectedHint: '#9cc5ff', selection: '#2f4468', caret: '#8abaff', error: '#ff8a86', warning: '#e8b45c', ok: '#8fd08a', status: '#b8bec8'
    },
    syntax: { text: '#d6dae0', comment: '#838b98', keyword: '#c9a4f0', type: '#7fc4e8', call: '#e6cf8c', string: '#a5cf95', number: '#e6a986', macro: '#c9a4f0', name: '#dfe3ea', mark: '#a6adb8' }
});
