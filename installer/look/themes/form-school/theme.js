/*
 * Form School
 * Era and references: German design schools of the twenties. Posters set with ruler and compass.
 * Materials: cream paper, printing ink in red, blue and yellow, black bars.
 * Shapes: circle, square, triangle. Nothing else.
 * Frame: black bars, thick on one side and thin on the other, each panel weighted differently, with one coloured form where bars meet.
 * Letters: Quicksand-like geometry from Sora for the window, Red Hat Mono for code.
 * Movement: turning by 90 degrees and sliding along an axis.
 * Nobody else would think of:  1. The background is composed from your sketch: every function is a form, its length is the size.
 *                              2. Verify is a circle, upload a triangle, everything else a square, in the whole IDE.
 *                              3. While it uploads, the three forms fit into one another.
 */
AIduinoThemes.define({
    id: 'form-school', name: 'Form School', type: 'light', group: 'Art', words: 'bauhaus geometric primary colors circle square triangle poster modernist', mood: 'Form follows firmware', parts: true,
    art: { text: 90, dim: 0, blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Red Hat Mono', size: 1, line: 1.5 }, ui: { family: 'AI Sora' } },
    caret: { cursorStyle: 'line', cursorWidth: 6, cursorBlinking: 'solid' },
    colors: {
        text: '#1a1814', dim: '#5a554a', lines: '#87806f', line: '#d0c7b0', editor: '#f6f0e1', frame: '#ece4d0', panel: '#f1ead8', raised: '#f3bd1d', popup: '#f9f4e8', input: '#fffcf4', terminal: '#f6f0e1', terminalText: '#1a1814',
        accent: '#1f4a9e', accentHover: '#3565c4', onAccent: '#ffffff', link: '#1f4a9e', selected: '#1a1814', selectedHint: '#a61c12', selection: '#f8d670', caret: '#d3291c', error: '#c0231a', warning: '#855400', ok: '#2a6a3a', status: '#1a1814'
    },
    syntax: { text: '#1a1814', comment: '#6d6655', keyword: '#c0231a bold', type: '#1f4a9e bold', call: '#1a1814 bold', string: '#8a5200', number: '#1f4a9e', macro: '#a02a60', name: '#1a1814', mark: '#4a463c' }
});
