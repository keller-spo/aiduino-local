/*
 * AI.duino Local - Theme engine for Arduino IDE (Apache License 2.0)
 *
 * A theme is a folder with a manifest (theme.js), one style sheet for each layer and its own art.
 * Every layer can be off (then Arduino IDE looks as usual there) or come from another theme.
 * Nothing in this file knows a certain theme. How to make one: see README.md in this folder.
 *
 * The same file runs in the small previews of the Themes tab, where there is no Arduino IDE around it.
 */
(() => {
    'use strict';
    const HOME = new URL('./', document.currentScript.src).href, root = document.documentElement;

    // The order is also the order of the style sheets. css: has a style sheet, part: can have a program part.
    const LAYERS = [
        ['ui', 'Window colours'], ['syntax', 'Code colours'], ['art', 'Background picture'], ['terminal', 'Output and serial monitor'],
        ['plotter', 'Serial plotter'], ['panel', 'Panel material'], ['frame', 'Borders and frames'], ['tabs', 'Tabs, scroll bars, map, status bar'],
        ['buttons', 'Buttons'], ['icons', 'Icons'], ['codeFont', 'Editor font'], ['uiFont', 'Window font'], ['caret', 'Cursor in the text'],
        ['selection', 'Selection and current line'], ['suggest', 'Suggestion list'], ['motion', 'Movement of the window'], ['upload', 'Verify and upload effects'],
        ['ambient', 'Ambient effects'], ['sounds', 'Sounds'], ['extras', 'Extras: mouse, start picture, empty editor']
    ];
    const IDS = LAYERS.map(([id]) => id), NO_CSS = new Set(['ui', 'syntax', 'plotter', 'sounds']), OFF_AT_FIRST = new Set(['sounds']);

    const themes = new Map(), waiting = new Map();       // manifests, and the ones that are being loaded
    const parts = new Map();                             // "theme/layer" -> function that builds the moving things
    const active = new Map();                            // layer -> { theme, link, dispose }
    let list = [], ide = null, mix = null, turn = 0;
    const listeners = new Set();
    const tell = what => { for (const listener of [...listeners]) try { listener(what); } catch (error) { console.error('[AI.duino] Themes:', error); } };

    // ----- Files. The page is a local file, so everything comes as a script or a style sheet, never with fetch. -----
    const file = path => HOME + path;
    const script = path => new Promise((resolve, reject) => {
        const node = document.createElement('script');
        node.src = file(path); node.onload = () => { node.remove(); resolve(); }; node.onerror = () => { node.remove(); reject(new Error(`${path} is missing`)); };
        document.head.append(node);
    });
    const sheet = (path, layer) => new Promise(resolve => {
        const node = document.createElement('link');
        node.rel = 'stylesheet'; node.href = file(path); node.dataset.aiLayer = layer;
        node.onload = () => resolve(node); node.onerror = () => { node.remove(); console.error('[AI.duino] Themes: missing', path); resolve(null); };
        // The sheets stand in the order of the layers, whatever was switched on first
        const place = IDS.indexOf(layer), next = [...document.querySelectorAll('link[data-ai-layer]')].find(other => IDS.indexOf(other.dataset.aiLayer) > place);
        next ? next.before(node) : document.head.append(node);
    });
    /** The values that all layers of a theme share */
    const shared = new Map();
    const variables = id => { if (!shared.has(id)) shared.set(id, sheet(`${id}/vars.css`, 'ui')); return shared.get(id); };
    function load(id) {
        if (themes.has(id)) return Promise.resolve(themes.get(id));
        if (!waiting.has(id)) waiting.set(id, script(`${id}/theme.js`).then(() => { if (!themes.has(id)) throw new Error(`${id} has no manifest`); return themes.get(id); }).finally(() => waiting.delete(id)));
        return waiting.get(id);
    }

    // ----- What is chosen -----
    const read = (name, other) => { try { return JSON.parse(localStorage.getItem(name)) ?? other; } catch { return other; } };
    const write = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)); } catch { /* only for this time then */ } };
    const empty = () => ({ base: null, layers: {}, art: {} });
    const clean = value => {
        const good = empty(), known = id => typeof id === 'string' && list.some(theme => theme.id === id);
        if (known(value?.base)) good.base = value.base;
        for (const id of IDS) { const from = value?.layers?.[id]; if (typeof from === 'boolean' || known(from)) good.layers[id] = from; }
        for (const [name, low, high] of [['blur', 0, 40], ['dim', 0, 100], ['opacity', 0, 100]]) if (Number.isFinite(value?.art?.[name])) good.art[name] = Math.min(high, Math.max(low, value.art[name]));
        if (typeof value?.name === 'string') good.name = value.name.slice(0, 60);
        return good;
    };
    /** Where a layer comes from: the name of a theme, or null for the look of Arduino IDE */
    const source = (value, layer) => { const from = value?.layers?.[layer]; if (typeof from === 'string') return from; if (from === false || !value?.base) return null; return from === true || !OFF_AT_FIRST.has(layer) ? value.base : null; };

    // ----- Colours that stay readable, also when window and code colours come from different themes -----
    const rgb = hex => { const s = hex.replace('#', ''), l = s.length < 6 ? [...s].map(c => c + c).join('') : s; return [0, 2, 4].map(i => parseInt(l.slice(i, i + 2), 16)); };
    const hex = color => '#' + color.map(c => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('');
    const light = color => { const [r, g, b] = color.map(c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    function legible(color, back, least = 4.5) {
        const a = rgb(color), b = rgb(back), goal = light(b) > .18 ? 0 : 255;
        for (let step = 0; step <= 20; step++) { const c = a.map(v => v + (goal - v) * step / 20); if (contrast(c, b) >= least) return hex(c); }
        return hex([goal, goal, goal]);
    }

    // ----- The layers -----
    const stage = () => window.AIduinoStage;
    async function setLayer(layer, id, mine) {
        const old = active.get(layer);
        if ((old?.theme ?? null) === id) return false;
        let next = null;
        if (id) {
            const theme = await load(id);
            if (theme.layers && !theme.layers.includes(layer)) id = null;
            else {
                if (theme.parts && !theme.partsReady) theme.partsReady = script(`${id}/parts.js`).catch(error => console.error('[AI.duino] Themes:', error));
                await theme.partsReady;
                const [, link] = NO_CSS.has(layer) ? [] : await Promise.all([variables(id), sheet(`${id}/${layer}.css`, layer)]);
                next = { theme: id, link };
            }
        }
        if (mine !== turn) { next?.link?.remove(); return false; }      // something else was picked in the meantime
        try { old?.dispose?.(); } catch (error) { console.error('[AI.duino] Themes:', error); }
        old?.link?.remove();
        active.delete(layer);
        if (next && id) { active.set(layer, next); root.setAttribute(`data-ai-${layer.toLowerCase()}`, id); } else root.removeAttribute(`data-ai-${layer.toLowerCase()}`);
        return true;
    }
    function startPart(layer) {
        const entry = active.get(layer), build = entry && parts.get(`${entry.theme}/${layer}`);
        if (!build || entry.dispose) return;
        const tools = stage().tools(layer);
        entry.dispose = () => tools.dispose();
        try { const stop = build(tools, themes.get(entry.theme)); if (typeof stop === 'function') tools.onDispose(stop); } catch (error) { console.error(`[AI.duino] Themes: ${entry.theme}/${layer}`, error); tools.dispose(); }
    }

    /** Shows a mix. Only the layers that differ are touched. */
    async function show(value) {
        const mine = ++turn, wanted = clean(value), changed = [];
        await Promise.all(IDS.map(async layer => { if (await setLayer(layer, source(wanted, layer), mine)) changed.push(layer); }));
        if (mine !== turn) return false;
        for (const [id, link] of shared) if (![...active.values()].some(entry => entry.theme === id)) { shared.delete(id); link.then(node => node?.remove()); }
        mix = wanted;
        const on = active.size > 0;
        root.classList.toggle('ai-on', on);
        for (const layer of ['art', 'frame', 'panel', 'terminal', 'tabs']) root.classList.toggle(`ai-${layer}`, active.has(layer));
        settings();
        ide?.colours(active.get('ui')?.theme, active.get('syntax')?.theme);
        await ide?.editor({ font: active.get('codeFont')?.theme, caret: active.get('caret')?.theme, selection: active.get('selection')?.theme });
        if (mine !== turn) return false;
        if (on) stage().start(); else stage().stop();
        for (const layer of IDS) startPart(layer);
        if (changed.length) { ide?.measure(); stage().measure(); }
        tell('shown');
        return true;
    }
    /** Sliders and the switches for everything */
    function settings() {
        const art = themes.get(active.get('art')?.theme)?.art ?? {}, own = mix?.art ?? {}, set = (name, value) => value === undefined ? root.style.removeProperty(name) : root.style.setProperty(name, value);
        const on = active.has('art'), dim = own.dim ?? art.dim ?? 34;
        set('--ai-art-blur', on ? `${own.blur ?? art.blur ?? 0}px` : undefined);
        set('--ai-art-opacity', on ? (own.opacity ?? art.opacity ?? 100) / 100 : undefined);
        set('--ai-veil', on ? `${dim}%` : undefined); set('--ai-veil-text', on ? `${Math.max(dim, art.text ?? 86)}%` : undefined);
        root.classList.toggle('ai-calm', active.size > 0 && (options.calm || matchMedia('(prefers-reduced-motion: reduce)').matches));
        root.classList.toggle('ai-light', active.size > 0 && options.light);
    }

    const options = Object.assign({ calm: false, light: false }, read('aiduino.themes.options', {}));
    const saved = () => read('aiduino.themes.mix', null);
    let before = null, trying = null;

    const api = window.AIduinoThemes = {
        LAYERS, home: HOME, options, legible, contrast: (a, b) => contrast(rgb(a), rgb(b)),
        get list() { return list; }, get mix() { return mix ?? empty(); }, get active() { return active; }, get trying() { return !!trying || api.preview; }, preview: false, get before() { return before; },
        // Called by the files of the themes
        register(entries) { list = entries; }, define(theme) { themes.set(theme.id, theme); }, part(id, layer, build) { parts.set(`${id}/${layer}`, build); },
        load, show, source: layer => source(mix, layer), theme: id => themes.get(id),
        /** For good: is kept and comes back at the next start */
        async apply(value) {
            const now = trying ?? api.mix; trying = null;
            before = JSON.parse(JSON.stringify(now));
            write('aiduino.themes.mix', clean(value)); await show(value); tell('applied');
        },
        /** Only for a look. leave() goes back. */
        async tryOut(value) { trying = trying ?? JSON.parse(JSON.stringify(api.mix)); await show(value); },
        async leave() { if (!trying) return; const back = trying; trying = null; await show(back); },
        async revert() { if (before) await api.apply(before); },
        change(edit) { const next = JSON.parse(JSON.stringify(trying ?? api.mix)); edit(next); return api.apply(next); },
        slide(name, value) { mix.art[name] = value; settings(); write('aiduino.themes.mix', mix); },
        option(name, value) { options[name] = value; write('aiduino.themes.options', options); settings(); stage().refresh(); tell('options'); },
        collection: { get: () => read('aiduino.themes.saved', []), set: value => { write('aiduino.themes.saved', value); tell('saved'); } },
        favourites: { get: () => read('aiduino.themes.favourites', []), set: value => { write('aiduino.themes.favourites', value); tell('favourites'); } },
        exportMix: value => JSON.stringify({ app: 'AI.duino themes', version: 1, ...clean(value) }, null, 2),
        importMix(text) { const value = JSON.parse(text); if (value?.app !== 'AI.duino themes') throw new Error('This is not a mix from the Themes tab.'); return clean(value); },
        on(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        /** Called by ide.js when Arduino IDE is ready */
        async connect(bridge) {
            ide = bridge;
            ide.colours(active.get('ui')?.theme, active.get('syntax')?.theme);
            await ide.editor({ font: active.get('codeFont')?.theme, caret: active.get('caret')?.theme, selection: active.get('selection')?.theme });
            ide.measure(); stage().measure();
        },
        get ide() { return ide; },
        begin() { const value = saved(); if (value) show(value).catch(error => { console.error('[AI.duino] Themes:', error); show(empty()); }); }
    };
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', settings);
})();
