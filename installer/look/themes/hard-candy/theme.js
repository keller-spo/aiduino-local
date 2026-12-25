/*
 * Hard Candy
 * Era and references: puffer jackets and airbrushed shirts, custom cars with pink candy paint, tattoo lettering, a lock on a chain.
 * Materials: blown-up bubblegum vinyl, steel spikes, black straps, chain.
 * Shapes: fat soft tubes that are pinched by hard straps.
 * Frame: one long inflated tube runs between all panels. Straps with pyramid studs hold it down, and the vinyl gets wrinkles next to them.
 * Letters: UnifrakturCook for names, Baloo 2 for the window, M PLUS 1 Code for code.
 * Movement: soft things squash and spring back, hard things click.
 * Nobody else would think of:  1. The vinyl is really quilted where there is room for it, and pinched where a strap goes around.
 *                              2. An upload closes a chain link by link. Success clicks the lock, an error tears the chain.
 *                              3. The cursor is a spike with a drop of candy on its tip, and it leaves a tiny heart when you save a line.
 */
AIduinoThemes.define({
    id: 'hard-candy', name: 'Hard Candy', type: 'dark', group: 'Street', words: 'pink candy heart spikes chain gangster soft cute puffer', mood: 'Bubblegum vinyl, steel spikes, no apologies', parts: true,
    art: { text: 66, dim: 0, ground: '#1c0813', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI M Plus 1 Code', size: 1, line: 1.5, weight: 500 }, ui: { family: 'AI Baloo 2' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' },
    colors: {
        text: '#ffe6f1', dim: '#d79ab8', lines: '#a4627f', line: '#5d2440', editor: '#0f070b', frame: '#16090f', panel: '#150a10', raised: '#4d1a33', popup: '#140810', input: '#241019', terminal: '#0c0509', terminalText: '#ffd3e6',
        accent: '#ff6fb1', accentHover: '#ff9ccb', onAccent: '#1d020e', link: '#ff9ccb', selected: '#ffffff', selectedHint: '#7a0036', selection: '#ff6fb159', caret: '#ff8cc3', error: '#ff5648', warning: '#ffc24d', ok: '#7ff0b8', status: '#ffd3e6'
    },
    syntax: { text: '#ffe6f1', comment: '#bd819c', keyword: '#ff7db9', type: '#f7b3ff', call: '#ffffff', string: '#ffb08c', number: '#ffd977', macro: '#c9a6ff', name: '#ffd3e6', mark: '#d79ab8' }
});
