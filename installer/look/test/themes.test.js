// Every theme has every layer, readable colours and nothing that points to a missing file. node --test installer/look/test/
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const home = path.join(__dirname, '..', 'themes'), LAYERS = ['art', 'terminal', 'plotter', 'panel', 'frame', 'tabs', 'buttons', 'icons', 'codeFont', 'uiFont', 'caret', 'selection', 'suggest', 'motion', 'upload', 'ambient', 'extras'];
const all = fs.readdirSync(home).filter(id => fs.existsSync(path.join(home, id, 'theme.js'))).map(id => { let theme = null; vm.runInNewContext(fs.readFileSync(path.join(home, id, 'theme.js'), 'utf8'), { AIduinoThemes: { define: one => { theme = one; } } }); return theme; });
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), light = hex => { const [r, g, b] = rgb(hex).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const over = (top, under) => { if (!/^#[0-9a-f]{8}$/i.test(top || '')) return top; const part = parseInt(top.slice(7), 16) / 255, [a, b] = [rgb(top), rgb(under)]; return `#${a.map((v, i) => Math.round((v * part + b[i] * (1 - part)) * 255).toString(16).padStart(2, '0')).join('')}`; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
for (const theme of all) test(theme.name, () => {
    const c = theme.colors, bad = [], need = (what, a, b, least = 4.5) => { if (!/^#[0-9a-f]{6}/i.test(a || '') || !/^#[0-9a-f]{6}/i.test(b || '')) return; const k = contrast(a, b); if (k < least) bad.push(`${what} ${a} on ${b}: ${k.toFixed(2)}`); };
    if (theme.colors) {
        for (const [name, color] of Object.entries(theme.syntax)) { const plain = typeof color === 'string' ? color.match(/#[0-9a-f]{6}/i)?.[0] : color?.color; need(name, plain, c.editor); if (theme.art?.ground) need(`${name} on the picture`, plain, theme.art.ground); }
        for (const name of ['text', 'dim', 'error', 'warning', 'ok', 'link']) need(name, c[name], c.editor); for (const under of ['panel', 'frame', 'popup', 'input']) { need(`text on ${under}`, c.text, c[under]); need(`dim on ${under}`, c.dim, c[under]); }
        need('line numbers', c.lines, c.editor, 3); need('terminal', c.terminalText, c.terminal); need('button', c.onAccent, c.accent); need('selected', c.selected, c.raised); need('letters in a selection', theme.selection?.text || c.text, over(c.selection, c.editor)); need('cursor', c.caret, c.editor, 3);
        const css = LAYERS.filter(name => fs.existsSync(path.join(home, theme.id, `${name}.css`))); assert.deepEqual(LAYERS.filter(name => !css.includes(name) && !theme.layers), [], 'layers without a style');
    }
    for (const file of fs.readdirSync(path.join(home, theme.id)).filter(file => file.endsWith('.css'))) for (const [, target] of fs.readFileSync(path.join(home, theme.id, file), 'utf8').replace(/url\((["'])data:.*?\1\)/g, '').matchAll(/url\((?!['"]?(?:data:|#|%23))['"]?([^)'"#]+)['"]?\)/g)) assert.ok(fs.existsSync(path.join(home, theme.id, target)), `${file} wants ${target}`);
    assert.deepEqual(bad, []);
});
