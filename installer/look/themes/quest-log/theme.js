/*
 * Quest Log
 * Era and references: the menus of long role-playing games, where you spend more time than in the battles.
 * Materials: midnight blue silk, silver frames with gold filigree, small gems.
 * Shapes: windows with ornate corners. Lists with a hand that points.
 * Frame: a silver moulding with gold scrolls in the corners and a gem in the middle of every top edge.
 * Letters: Cinzel Decorative for titles, Kaisei Tokumin for the window, Inconsolata for code.
 * Movement: windows open from a line, the hand slides from row to row.
 * Nobody else would think of:  1. You have a level. Lines and uploads give experience, and it is kept.
 *                              2. The gem over the editor shows the mood of the last compile: blue, green or red.
 *                              3. Selected words are "equipped" and glow.
 */
AIduinoThemes.define({
    id: 'quest-log', name: 'Quest Log', type: 'dark', group: 'Games', words: 'fantasy rpg menu ornate gold blue floating island magic adventure', mood: 'A wild semicolon appears', parts: true,
    art: { text: 87, dim: 0, ground: '#211a4a', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Inconsolata', size: 1.08, line: 1.45 }, ui: { family: 'AI Kaisei Tokumin' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth' },
    colors: {
        text: '#f5f1ff', dim: '#b9b6e4', lines: '#7672b4', line: '#3c3c84', editor: '#0f1236', frame: '#12164a', panel: '#111545', raised: '#3a3fa8', popup: '#101442', input: '#0a0c2c', terminal: '#0c0e30', terminalText: '#f5f1ff',
        accent: '#ffd56a', accentHover: '#ffe7a6', onAccent: '#2a1a02', link: '#8fd0ff', selected: '#ffffff', selectedHint: '#ffe7a6', selection: '#4a44b0', caret: '#8ff4ff', error: '#ff8f9a', warning: '#ffc860', ok: '#8cf0b0', status: '#f5f1ff'
    },
    syntax: { text: '#f5f1ff', comment: '#9f9bd1', keyword: '#ff9fd0', type: '#8fd0ff', call: '#ffd56a', string: '#8cf0b0', number: '#ffb083', macro: '#c6a8ff', name: '#fbf8ff', mark: '#b9b6e4' }
});
