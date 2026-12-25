/*
 * Neon Undercity
 * Era and references: a city so high that the sun never reaches the street. Freight labels, warning tape, cheap implants.
 * Materials: black coated steel, yellow warning paint with scratches, wet asphalt, light tubes.
 * Shapes: cut corners, always two of four. Notches, barcodes, small print nobody reads.
 * Frame: steel plates with yellow edges. Each panel carries a warning label with a serial number.
 * Letters: Chakra Petch for the window, JetBrains Mono for code.
 * Movement: glitches. Things jump in slices and are there.
 * Nobody else would think of:  1. An error really disturbs the picture: the frame tears into slices for a moment.
 *                              2. The label at the top counts your heat: the longer you type without a pause, the redder.
 *                              3. The barcode in the corner is the name of your sketch in Code 39. A scanner reads it.
 */
AIduinoThemes.define({
    id: 'neon-undercity', name: 'Neon Undercity', type: 'dark', group: 'Sci-fi', words: 'cyberpunk neon city yellow glitch warning labels rain futuristic', mood: 'Do not lean on the ghost code', parts: true,
    art: { text: 88, dim: 4, ground: '#0d0820', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Jetbrains Mono', size: .98, line: 1.52 }, ui: { family: 'AI Chakra Petch' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#0a0a0c' },
    colors: {
        text: '#e8f1f5', dim: '#97a7b3', lines: '#5f717e', line: '#2b3842', editor: '#0a0c10', frame: '#0e1116', panel: '#0d1015', raised: '#fcee21', popup: '#0b0e12', input: '#05070a', terminal: '#07090c', terminalText: '#c8f7ff',
        accent: '#fcee21', accentHover: '#fff56a', onAccent: '#0a0a0c', link: '#21e6ff', selected: '#0a0a0c', selectedHint: '#a30046', selection: '#fcee21', caret: '#21e6ff', error: '#ff4d6a', warning: '#ff9f2e', ok: '#38f5a0', status: '#e8f1f5'
    },
    syntax: { text: '#e8f1f5', comment: '#8696a2', keyword: '#ff4fa0', type: '#21e6ff', call: '#fcee21', string: '#38f5a0', number: '#ff9f2e', macro: '#b18cff', name: '#f4fafd', mark: '#97a7b3' }
});
