/*
 * Lock-On
 * Era and references: head-up displays, visors, projections that hang in the air of a dark room.
 * Materials: only light. There are no surfaces, only brackets, ticks and dust in the beam.
 * Shapes: brackets that almost touch, circles that almost close.
 * Frame: no frame. Corner brackets float in front of the panels on two levels and move apart when you move the mouse.
 * Letters: Rajdhani for the window, Azeret Mono for code.
 * Movement: targeting. Things arrive from outside and snap onto their place.
 * Nobody else would think of:  1. Whatever is under your mouse gets a target frame that flies there and locks.
 *                              2. Your selection is measured: characters and lines at the corner of the lock.
 *                              3. The globe behind the code turns to the place on it that belongs to your line.
 */
AIduinoThemes.define({
    id: 'lock-on', name: 'Lock-On', type: 'dark', group: 'Sci-fi', words: 'hologram hud projection target brackets visor cyan floating', mood: 'Target acquired: line 25', parts: true,
    art: { text: 88, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Azeret Mono', size: .92, line: 1.58 }, ui: { family: 'AI Rajdhani' } },
    caret: { cursorStyle: 'line-thin', cursorBlinking: 'solid' },
    colors: {
        text: '#dcf7ff', dim: '#86b6c8', lines: '#487486', line: '#1b3c4a', editor: '#030a10', frame: '#040d14', panel: '#040d14', raised: '#0d4354', popup: '#041018', input: '#02070b', terminal: '#030a10', terminalText: '#c8f4ff',
        accent: '#4fe0ff', accentHover: '#a0f0ff', onAccent: '#001a22', link: '#4fe0ff', selected: '#ffffff', selectedHint: '#ffb35c', selection: '#0f5168', caret: '#ffa53c', error: '#ff7a5c', warning: '#ffc04a', ok: '#6affb4', status: '#dcf7ff'
    },
    syntax: { text: '#dcf7ff', comment: '#6b9aac', keyword: '#ffa53c', type: '#4fe0ff', call: '#ffffff', string: '#8cf5c0', number: '#ffd27a', macro: '#9fb8ff', name: '#e8faff', mark: '#86b6c8' }
});
