// AI.duino Plus - Builds the themes (Apache License 2.0)
//
//   node tools/themes/build.mjs            all themes
//   node tools/themes/build.mjs crt-green  only this one
//
// One theme is one file: src/<id>.theme. It has sections that start with "=== name": theme.js (the manifest with the idea),
// parts.js (what moves), and one style sheet for each layer. Pictures and fonts lie in installer/look/themes/<id>/.
// The panel of Claude Code and Local AI on the right is never themed, so %right matches nothing. See aiduino-side.css.
// The names of Arduino IDE are long, so the style sheets use short ones (%tab, %button, ...). They are listed below.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../installer/look/themes');
const L = '#theia-left-content-panel', M = '#theia-main-content-panel', B = '#theia-bottom-content-panel', R = '#theia-right-content-panel', T = '.p-TabBar.theia-app-left .p-TabBar-tab', C = '.theia-app-centers .p-TabBar-tab', S = '.monaco-editor .suggest-widget', I = '.p-TabBar.theia-app-left .p-TabBar-tabIcon';
export const NAMES = {
    tool: '.arduino-tool-item.item', toolin: '.arduino-tool-item.item > div', toolon: '.arduino-tool-item.enabled', tooloff: '.arduino-tool-item:not(.enabled)', toolset: '.arduino-tool-item.toggled', icon: '.arduino-tool-item .arduino-tool-icon', toolbar: '#theia-top-panel', toolleft: '#left-arduino-toolbar', toolright: '#right-arduino-toolbar',
    verify: '#arduino-verify-sketch--toolbar', upload: '#arduino-upload-sketch--toolbar', debug: '#arduino-start-debug', plot: '#toggle-serial-plotter', serial: '#toggle-serial-monitor', wverify: '.arduino-tool-item.item > .arduino-verify-sketch--toolbar', wupload: '.arduino-tool-item.item > .arduino-upload-sketch--toolbar', wdebug: '.arduino-tool-item.item > .arduino-start-debug', wplot: '.arduino-tool-item.item > .toggle-serial-plotter', wserial: '.arduino-tool-item.item > .toggle-serial-monitor',
    board: '.arduino-boards-toolbar-item-container', boardname: '.arduino-boards-toolbar-item--label', button: '.theia-button', mainbutton: '.theia-button.main', input: ':is(.theia-input, .theia-select)',
    bars: `:is(${M}, ${B}) .p-TabBar`, tabrow: '.theia-app-centers .theia-tabBar-tab-row', tab: C, tabon: `${C}.p-mod-current`, taboff: `${C}:not(.p-mod-current)`, tabname: '.theia-app-centers .p-TabBar-tabLabel', side: T, sideon: `${T}.p-mod-current`, sideoff: `${T}:not(.p-mod-current)`, sideicon: I, sidesign: `${I}:is(.fa, .codicon)::before`, sideplugin: `${I}[class*="plugin-view-container-icon"]`,
    left: `:is(${L} > .p-Panel, ${L} > .p-BoxPanel)`, strip: `${L} > .theia-app-sidebar-container`, sidebody: `${L} > .p-Panel:not(.theia-app-sidebar-container)`, right: '#ai-nothing', main: M, bottom: B, out: `${B} > .p-DockPanel-widget`, outtext: `${B} .monaco-editor .view-lines`, monitor: '.serial-monitor', title: `${L} .theia-sidepanel-title`,
    slider: '.monaco-scrollable-element > .scrollbar > .slider', sliderv: '.monaco-scrollable-element > .scrollbar.vertical > .slider', sliderh: '.monaco-scrollable-element > .scrollbar.horizontal > .slider', track: '.monaco-scrollable-element > .scrollbar.vertical', thumb: ':is(.ps__thumb-y, .ps__thumb-x)', minimap: '.minimap-slider .minimap-slider-horizontal', statusbar: '#theia-app-shell #theia-statusBar', stat: '#theia-app-shell #theia-statusBar .element', stathot: '#theia-app-shell #theia-statusBar .element.hasCommand:hover',
    caret: '.monaco-editor .cursors-layer > .cursor', selection: '.monaco-editor .selected-text', line: '.monaco-editor .current-line', lineleft: '.monaco-editor .margin-view-overlays .current-line-margin', number: '.monaco-editor .line-numbers.active-line-number', bracket: '.monaco-editor .bracket-match', code: `${M} .monaco-editor .view-lines`,
    list: S, listin: `${S} .tree`, row: `${S} .monaco-list .monaco-list-row`, rowon: `${S} .monaco-list .monaco-list-row.focused`, hit: `${S} .monaco-list .monaco-list-row .monaco-highlighted-label .highlight`, hiton: `${S} .monaco-list .monaco-list-row.focused .label-name .monaco-highlighted-label .highlight`, hint: ':is(.monaco-hover, .monaco-editor .suggest-details, .monaco-editor .parameter-hints-widget)',
    dialog: '.dialogBlock', dialogtitle: '.dialogBlock > .dialogTitle', dialogbody: '.dialogBlock > .dialogContent', dialogend: '.dialogBlock > .dialogControl', behind: '.p-Widget.dialogOverlay', note: '.theia-notification-list-item', menu: '.p-Menu', empty: `${M}:not(:has(> .p-DockPanel-widget))`, cards: ':is(.theia-notification-list-item-container, .dialogBlock)'
};
const LAYERS = ['art', 'terminal', 'plotter', 'panel', 'frame', 'tabs', 'buttons', 'icons', 'codeFont', 'uiFont', 'caret', 'selection', 'suggest', 'motion', 'upload', 'ambient', 'extras'];

// Fonts come from the packages of Fontsource. "@font chakra-petch 400 600;" copies them into themes/fonts/ and calls the family "AI Chakra Petch".
const FONTS = process.env.FONTS || path.join(here, 'node_modules/@fontsource'), fonts = path.join(out, 'fonts');
export const family = slug => 'AI ' + slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
const faces = css => css.replace(/@font ([a-z0-9-]+)((?: \d+)+);/g, (_, slug, weights) => weights.trim().split(' ').map(weight => {
    const name = `${slug}-${weight}.woff2`, file = path.join(fonts, name);
    if (!fs.existsSync(file)) { const from = path.join(FONTS, slug); fs.mkdirSync(fonts, { recursive: true }); fs.copyFileSync(path.join(from, 'files', `${slug}-latin-${weight}-normal.woff2`), file); fs.writeFileSync(path.join(fonts, `${slug}.LICENSE.txt`), fs.readFileSync(path.join(from, 'LICENSE'))); }
    return `@font-face { font-family: '${family(slug)}'; src: url(../fonts/${name}); font-weight: ${weight === '600' ? '600 700' : weight}; font-display: block; }`;
}).join('\n'));

/** Short names become the selectors of the IDE. Longest first, so that %tabon is not read as %tab. */
const order = Object.keys(NAMES).sort((a, b) => b.length - a.length), look = new RegExp(`%(${order.join('|')})(?![\\w-])`, 'g');
export const expand = css => { const text = css.replace(look, (_, name) => NAMES[name]), left = /[\s{,(>]%[a-z]{3,}/.exec(text.replace(/url\("[^"]*"\)/g, '')); if (left) throw new Error(`unknown name ${left[0].trim()}`); return text; };

export function build(file) {
    const id = path.basename(file, '.theme'), folder = path.join(out, id), text = fs.readFileSync(file, 'utf8'), parts = new Map();
    for (const section of text.split(/^=== /m).slice(1)) { const at = section.indexOf('\n'); parts.set(section.slice(0, at).trim(), section.slice(at + 1).trim() + '\n'); }
    if (!parts.has('theme.js')) throw new Error(`${id}: no theme.js`);
    fs.mkdirSync(folder, { recursive: true });
    const only = /layers: \[/.test(parts.get('theme.js')); for (const layer of LAYERS) if (!only && !parts.has(`${layer}.css`)) throw new Error(`${id}: the layer ${layer} is missing`);
    // The plotter is a window of its own. Its colours and letters follow from the manifest, the section plotter.css adds the rest.
    let theme; vm.runInNewContext(parts.get('theme.js'), { AIduinoThemes: { define: value => { theme = value; } } });
    if (theme.colors && parts.has('plotter.css') && !parts.get('plotter.css').startsWith('@font') && !parts.get('plotter.css').startsWith('/* The plotter') && !parts.get('plotter.css').startsWith('/* A window')) {
        const c = theme.colors, rgb = [1, 3, 5].map(i => parseInt(c.editor.slice(i, i + 2), 16)).join(', '), face = theme.fonts.ui.family, font = /@font [^;]+;/.exec([...parts].filter(([name]) => name.endsWith('.css')).map(([, css]) => css).join(' ').split(/(?=@font )/).filter(css => css.startsWith('@font ') && family(css.split(' ')[1]) === face).join(' '))?.[0] ?? '';
        parts.set('plotter.css', `${font}\n* { font-family: '${face}', sans-serif !important; } body, body.dark { --bg-rga: ${rgb}; --chart-bg: transparent; --text-color: ${c.text}; --message-to-board-bg: ${c.frame}; --axis-labels-color: ${c.dim}; --axis-grid-color: ${c.line}; --inputtext-bg-color: ${c.input ?? c.editor}; --inputtext-border-color: ${c.accent}; --inputtext-text-color: ${c.text}; --select-option-selected: ${c.raised}; --select-option-focused: ${c.line}; background: ${c.editor} !important; } .chart-container { box-sizing: border-box; } button:not(.scroll-button):not(.clear-button) { border-radius: 0 !important; border: none !important; color: ${c.onAccent} !important; background: ${c.accent} !important; }\n${parts.get('plotter.css')}`);
    }
    for (const [name, body] of parts) {
        let result = name.endsWith('.css') ? faces(expand(body)) : body;
        // Pictures that are drawn as text in the theme file: url(svg:NAME) puts them into the style sheet
        result = result.replace(/url\(svg:([\w-]+)\)/g, (_, svg) => { const picture = parts.get(`${svg}.svg`); if (!picture) throw new Error(`${id}: no picture ${svg}.svg`); return `url("data:image/svg+xml,${encodeURIComponent(picture.trim().replace(/\s*\n\s*/g, ' ')).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/%22/g, "'")}")`; });
        // Parts of a photo that move are inside of parts.js, because the graphics card may only read pictures of the page itself: '@data fire.webp' is the file src/<id>/fire.webp
        if (name === 'parts.js') result = result.replace(/'@data ([\w.-]+)'/g, (_, picture) => `'data:image/${path.extname(picture).slice(1)};base64,${fs.readFileSync(path.join(path.dirname(file), id, picture)).toString('base64')}'`);
        if (!name.endsWith('.svg')) fs.writeFileSync(path.join(folder, name), result);
    }
    return id;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const only = process.argv.slice(2), files = fs.readdirSync(path.join(here, 'src')).filter(name => name.endsWith('.theme') && (!only.length || only.includes(name.slice(0, -6))));
    for (const name of files) console.log(build(path.join(here, 'src', name)));
    // The list for the Themes tab: only what the cards need. order.txt says who comes first, the rest follows by name.
    const all = new Map(), context = vm.createContext({ AIduinoThemes: { define: theme => all.set(theme.id, theme) } });
    for (const name of fs.readdirSync(path.join(here, 'src'))) if (name.endsWith('.theme')) vm.runInContext(fs.readFileSync(path.join(out, name.slice(0, -6), 'theme.js'), 'utf8'), context);
    const first = fs.readFileSync(path.join(here, 'order.txt'), 'utf8').trim().split(/\s+/), ids = [...first.filter(id => all.has(id)), ...[...all.keys()].filter(id => !first.includes(id)).sort()];
    const lines = ids.map(id => { const { name, group, type, words, mood, layers } = all.get(id); return `    ${JSON.stringify({ id, name, group, type, words, mood, ...(layers && { only: layers }) })}`; });
    // Colour sets, checked against the background the code stands on
    const FULL = {
        light: { type: 'light', colors: { text: '#2b2b2b', dim: '#5f6368', lines: '#8a9099', line: '#d8dce1', editor: '#ffffff', frame: '#f3f4f6', panel: '#f8f9fa', raised: '#dbe7fb', popup: '#ffffff', input: '#ffffff', terminal: '#ffffff', terminalText: '#2b2b2b', accent: '#1f5fd0', accentHover: '#3b78e4', onAccent: '#ffffff', link: '#1f5fd0', selected: '#12305f', selectedHint: '#1f5fd0', selection: '#c3dafc', caret: '#1f5fd0', error: '#c4262e', warning: '#8a5a00', ok: '#1c7a3a', status: '#3c4149' }, syntax: { text: '#2b2b2b', comment: '#5c7a4a', keyword: '#a626a4', type: '#1f5fd0', call: '#7a5a10', string: '#a33a12', number: '#0b7a5a', macro: '#8a3a8a', name: '#1a3a6a', mark: '#4a4f57' } },
        arduino: { type: 'light', colors: { text: '#4e5b61', dim: '#5f6d73', lines: '#7f8c8d', line: '#dae3e3', editor: '#ffffff', frame: '#ecf1f1', panel: '#f7f9f9', raised: '#d5ecec', popup: '#ffffff', input: '#ffffff', terminal: '#ffffff', terminalText: '#4e5b61', accent: '#007c82', accentHover: '#00979d', onAccent: '#ffffff', link: '#007c82', selected: '#0a4a4e', selectedHint: '#007c82', selection: '#b8e4e6', caret: '#00878f', error: '#c4262e', warning: '#8a5a00', ok: '#1c7a3a', status: '#4e5b61' }, syntax: { text: '#434f54', comment: '#5f7071', keyword: '#5a6d00', type: '#007c82', call: '#b04a00', string: '#005c5f', number: '#7a4a00', macro: '#5a6d00', name: '#434f54', mark: '#434f54' } },
        'arduino-dark': { colors: { text: '#dae3e3', dim: '#a3b4b5', lines: '#7f8c8d', line: '#2f3b40', editor: '#1f272a', frame: '#171e21', panel: '#1a2225', raised: '#0a5055', popup: '#1d2528', input: '#141b1e', terminal: '#1a2225', terminalText: '#dae3e3', accent: '#0ca1a6', accentHover: '#2fc4c9', onAccent: '#04191a', link: '#5fd4d8', selected: '#ffffff', selectedHint: '#7fe8ec', selection: '#0f5f64', caret: '#2fc4c9', error: '#ff8a80', warning: '#f1c40f', ok: '#8bd17c', status: '#dae3e3' }, syntax: { text: '#dae3e3', comment: '#8fa1a2', keyword: '#c5d86a', type: '#4fd0d6', call: '#f39c5a', string: '#7fcbcd', number: '#e8b878', macro: '#c5d86a', name: '#e8eeee', mark: '#a9b8b9' } }
    };
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), shine = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, ratio = (a, b) => { const [x, y] = [shine(a), shine(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const readable = (color, backs) => { const a = rgb(color), goal = shine(rgb(backs[0])) > .18 ? 0 : 255; for (let i = 0; i <= 25; i++) { const c = a.map(v => Math.round(v + (goal - v) * i / 25)); if (backs.every(back => ratio(c, rgb(back)) >= 4.55)) return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); } return color; };
    const sets = {}; for (const row of fs.readFileSync(path.join(here, 'colours.txt'), 'utf8').split('\n')) {
        if (!row.trim() || row.startsWith('#')) continue; const [id, name, rest] = row.split('|').map(part => part.trim()), theme = all.get(id); if (!theme) continue; const parts = rest.split(/\s+/), key = part => parts.find(one => one.startsWith(`${part}=`))?.slice(part.length + 1);
        if (FULL[rest]) { (sets[id] ??= []).push({ name, ...FULL[rest] }); continue; }
        const backs = [theme.colors.editor, theme.colors.terminal ?? theme.colors.editor, ...(theme.art?.ground ? [theme.art.ground] : [])], fit = color => parts.includes('exact') ? color : readable(color, backs), [keyword, type, call, string, number, caret, selection] = parts;
        const text = key('text') && fit(key('text')); (sets[id] ??= []).push({ name, syntax: { keyword: fit(keyword), type: fit(type), call: fit(call), string: fit(string), number: fit(number), macro: fit(number), ...(text && { text, name: text, mark: text }), ...(key('comment') && { comment: fit(key('comment')) }) }, colors: { caret, selection } });
    }
    fs.writeFileSync(path.join(out, 'list.js'), `/* AI.duino Plus - All themes, in the order of the Themes tab. Written by tools/themes/build.mjs. The files of a theme are only loaded when it is needed. */\nAIduinoThemes.register([\n${lines.join(',\n')}\n], {\n${Object.entries(sets).map(([id, list]) => `    ${JSON.stringify(id)}: ${JSON.stringify(list)}`).join(',\n')}\n});\n`);
}
