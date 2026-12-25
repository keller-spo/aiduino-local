/*
 * Abyss
 * Era and references: dives below a thousand metres, where every light has an owner.
 * Materials: water, jelly, black rock, corals that glow at the tips.
 * Shapes: bells, threads, soft tubes.
 * Frame: portholes of a diving vessel: thick rounded steel with a wet shine, light from inside.
 * Letters: Quicksand for the window, Martian Mono for code.
 * Movement: slow and heavy, with a pulse.
 * Nobody else would think of:  1. The plankton around the caret lights up when you type, like water that is disturbed.
 *                              2. The depth gauge counts how deep you are in the file, in metres.
 *                              3. The big jellyfish breathes. It takes a deep breath when you save.
 */
AIduinoThemes.define({
    id: 'abyss', name: 'Abyss', type: 'dark', group: 'Nature', words: 'deep sea ocean jellyfish glow bioluminescence plankton water coral', mood: 'Dark, but not empty', parts: true,
    art: { text: 96, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Martian Mono', size: .88, line: 1.7 }, ui: { family: 'AI Quicksand' } },
    caret: { cursorStyle: 'line', cursorWidth: 3, cursorBlinking: 'smooth', cursorSmoothCaretAnimation: 'on' },
    colors: {
        text: '#dcf6f8', dim: '#86b0ba', lines: '#4c7480', line: '#143844', editor: '#030f18', frame: '#051722', panel: '#04141e', raised: '#0f4450', popup: '#051a26', input: '#020a11', terminal: '#030d15', terminalText: '#dcf6f8',
        accent: '#4ce8e0', accentHover: '#8af6f0', onAccent: '#021a1c', link: '#74c8ff', selected: '#ffffff', selectedHint: '#8af6f0', selection: '#125868', caret: '#7cfaf0', error: '#ff8aa0', warning: '#ffc870', ok: '#7cf0b4', status: '#dcf6f8'
    },
    syntax: { text: '#dcf6f8', comment: '#6a95a2 italic', keyword: '#ff8ad0', type: '#74c8ff', call: '#5cf0e4', string: '#a8f0a4', number: '#c4a8ff', macro: '#ffb87c', name: '#eefcfc', mark: '#86b0ba' }
});
