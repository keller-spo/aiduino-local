/*
 * AI.duino Plus - Theme engine for Arduino IDE (Apache License 2.0)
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
        if (value?.art?.own === true) good.art.own = true;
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
        if (wanted.art.own) await own.open();
        const mineOwn = !!(wanted.art.own && own.there), on = active.size > 0 || mineOwn;
        root.classList.toggle('ai-on', on);
        for (const layer of ['art', 'frame', 'panel', 'terminal', 'tabs']) root.classList.toggle(`ai-${layer}`, active.has(layer) || (layer === 'art' && mineOwn));
        root.classList.toggle('ai-own', mineOwn); mineOwn ? root.style.setProperty('--ai-own', `url("${ownAddress}")`) : root.style.removeProperty('--ai-own');
        settings();
        await paintAgain();
        if (mine !== turn) return false;
        if (on) stage().start(); else stage().stop();
        for (const layer of IDS) startPart(layer);
        // Without a theme there is nobody who hangs the picture up
        const wall = document.getElementById('ai-own-wall'); if (mineOwn && !active.has('art')) { if (!wall) { const node = document.createElement('div'); node.id = 'ai-own-wall'; node.innerHTML = '<div id="ai-art" class="ai-node"><div class="ai-picture"></div></div>'; document.body.append(node); } } else wall?.remove();
        if (changed.length) { ide?.measure(); stage().measure(); }
        tell('shown');
        // On slow computers the letters and the edges come a moment later, and then the panels have to fit once more
        if (changed.length) for (const time of [450, 1600]) setTimeout(() => { if (mine === turn) { ide?.measure(); stage().measure(); } }, time);
        return true;
    }
    /** Sliders and the switches for everything */
    function settings() {
        const art = themes.get(active.get('art')?.theme)?.art ?? {}, own = mix?.art ?? {}, set = (name, value) => value === undefined ? root.style.removeProperty(name) : root.style.setProperty(name, value);
        const on = active.has('art') || (mix?.art.own && ownAddress), dim = own.dim ?? art.dim ?? 34;
        // A picture leaves its own letters readable. Letters of another theme need a veil in their own colour.
        const whole = !mix?.art.own && ['ui', 'syntax'].every(layer => active.get(layer)?.theme === active.get('art')?.theme);
        set('--ai-art-blur', on ? `${own.blur ?? art.blur ?? 0}px` : undefined);
        set('--ai-art-opacity', on ? (own.opacity ?? art.opacity ?? 100) / 100 : undefined);
        set('--ai-veil', on ? `${dim}%` : undefined); set('--ai-veil-text', on ? `${Math.max(dim, whole ? art.text ?? 86 : Math.max(90, art.text ?? 86))}%` : undefined);
        set('--ai-ground', on && whole ? art.ground : undefined);
        root.classList.toggle('ai-calm', active.size > 0 && (options.calm || matchMedia('(prefers-reduced-motion: reduce)').matches));
        root.classList.toggle('ai-light', active.size > 0 && options.light);
    }

    // ----- Colours of your own. Every theme remembers its set and the single colours that were changed. -----
    //   { "tape-deck": { set: "Cherry", own: { comment: "#6a5a4a", caret: "#d03028" } } }
    let sets = {}, picks = read('aiduino.themes.colours', {});
    /** A theme as it looks with the chosen colours */
    function dressed(id) {
        const theme = themes.get(id), pick = picks[id]; if (!theme?.syntax || !pick) return theme;
        const set = sets[id]?.find(one => one.name === pick.set) ?? {}, own = pick.own ?? {}, colors = { ...theme.colors, ...set.colors }, syntax = { ...theme.syntax, ...set.syntax };
        for (const [name, color] of Object.entries(own)) if (name === 'caret' || name === 'selection') colors[name] = color; else { syntax[name] = color; if (name === 'text') { syntax.name = syntax.parameter = color; syntax.mark = color; } if (name === 'keyword' && !own.macro) syntax.macro = color; }
        const result = { ...theme, type: set.type ?? theme.type, colors, syntax };
        // Selected letters stay readable on another colour. Without a colour of their own every letter keeps its own.
        if ((own.selection ?? set.colors?.selection) && result.type === theme.type) { const back = colors.selection.slice(0, 7), plain = theme.selection?.text ?? syntax.text; if (theme.selection?.text || contrast(rgb(syntax.text), rgb(back)) < 4.5) result.selection = { ...theme.selection, text: legible(plain.slice(0, 7), back) }; }
        return result;
    }
    /** The cursor and the selection of a theme can be anything: a flame, a drop, chrome. A filter gives them another colour and keeps light and shadow. */
    function tint(name, layer) {
        const id = active.get(layer)?.theme, from = themes.get(id)?.colors?.[name], to = id && dressed(id).colors?.[name], on = !!(from && to && picks[id] && !themes.get(id).follows && from.slice(0, 7).toLowerCase() !== to.slice(0, 7).toLowerCase());
        root.classList.toggle(`ai-tint-${name}`, on); let box = document.getElementById(`ai-tint-${name}`); if (!on) { box?.closest('svg').remove(); return; }
        if (!box) { const holder = document.createElement('div'); holder.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="ai-tint-${name}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter></svg>`; document.body.append(holder.firstChild); box = document.getElementById(`ai-tint-${name}`); }
        const goal = rgb(to.slice(0, 7)).map(v => v / 255), [r, g, b] = rgb(from.slice(0, 7)).map(v => v / 255), grey = .2126 * r + .7152 * g + .0722 * b;
        const line = c => grey < .08 ? `0 0 0 0 ${c.toFixed(3)}` : `${[.2126, .7152, .0722].map(k => (k * c / grey).toFixed(3)).join(' ')} 0 0`;
        box.firstElementChild.setAttribute('values', `${goal.map(line).join(' ')} 0 0 0 1 0`);
    }
    async function paintAgain() {
        tint('caret', 'caret'); tint('selection', 'selection'); ide?.colours(active.get('ui')?.theme, active.get('syntax')?.theme);
        await ide?.editor({ font: active.get('codeFont')?.theme, caret: active.get('caret')?.theme, selection: active.get('selection')?.theme }); settings();
    }
    const colours = {
        /** Words for people who never wrote a theme */
        NAMES: [['text', 'Text'], ['comment', 'Comments'], ['keyword', 'Words like if and return'], ['type', 'Types like int'], ['call', 'Functions'], ['string', 'Text in quotes'], ['number', 'Numbers'], ['caret', 'Cursor and its line'], ['selection', 'Selection']],
        sets: id => sets[id] ?? [], get: id => picks[id] ?? {}, get key() { return JSON.stringify(picks); },
        /** What is seen now, for example of('tape-deck', 'comment') */
        of: (id, name) => { const theme = dressed(id); return String((name === 'caret' || name === 'selection' ? theme?.colors : theme?.syntax)?.[name] ?? '#888888').slice(0, 7); },
        async set(id, pick) { const own = Object.fromEntries(Object.entries(pick?.own ?? {}).filter(([name, value]) => colours.NAMES.some(([known]) => known === name) && /^#[0-9a-f]{6}$/i.test(value))); if (pick?.set || Object.keys(own).length) picks[id] = { ...(typeof pick.set === 'string' && { set: pick.set.slice(0, 40) }), own }; else delete picks[id]; write('aiduino.themes.colours', picks); await paintAgain(); tell('colours'); },
        /** The choices that belong to a mix, for a saved or exported one */
        for: value => Object.fromEntries(['ui', 'syntax', 'caret', 'selection'].map(layer => source(value, layer)).filter(id => id && picks[id]).map(id => [id, picks[id]]))
    };

    // ----- A picture of your own. It stays in this program: made smaller once, kept in its database, never in an exported mix. -----
    let ownAddress = null; const box = () => new Promise((resolve, reject) => { const ask = indexedDB.open('aiduino-themes', 1); ask.onupgradeneeded = () => ask.result.createObjectStore('pictures'); ask.onsuccess = () => resolve(ask.result); ask.onerror = () => reject(ask.error); });
    const store = async (how, action) => { const base = await box(); try { return await new Promise((resolve, reject) => { const ask = action(base.transaction('pictures', how).objectStore('pictures')); ask.onsuccess = () => resolve(ask.result); ask.onerror = () => reject(ask.error); }); } finally { base.close(); } };
    const own = {
        get there() { return !!ownAddress; },
        async open() { if (ownAddress) return; try { const blob = await store('readonly', pictures => pictures.get('own')); if (blob) ownAddress = URL.createObjectURL(blob); } catch { /* no picture then */ } },
        async set(file) {
            const picture = await createImageBitmap(file), scale = Math.min(1, 2880 / picture.width, 1800 / picture.height), canvas = new OffscreenCanvas(Math.round(picture.width * scale), Math.round(picture.height * scale)); canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
            const blob = await canvas.convertToBlob({ type: 'image/webp', quality: .9 }); await store('readwrite', pictures => pictures.put(blob, 'own')); if (ownAddress) URL.revokeObjectURL(ownAddress); ownAddress = URL.createObjectURL(blob);
        },
        async remove() { await store('readwrite', pictures => pictures.delete('own')).catch(() => { }); if (ownAddress) URL.revokeObjectURL(ownAddress); ownAddress = null; }
    };

    const options = Object.assign({ calm: false, light: false }, read('aiduino.themes.options', {}));
    const saved = () => read('aiduino.themes.mix', null);
    let before = null, trying = null;

    const api = window.AIduinoThemes = {
        LAYERS, home: HOME, options, legible, contrast: (a, b) => contrast(rgb(a), rgb(b)),
        get list() { return list; }, get mix() { return mix ?? empty(); }, get active() { return active; }, get trying() { return !!trying || api.preview; }, preview: false, get before() { return before; },
        // Called by the files of the themes
        register(entries, choices = {}) { list = entries; sets = choices; }, define(theme) { themes.set(theme.id, theme); }, part(id, layer, build) { parts.set(`${id}/${layer}`, build); },
        own, load, show, source: layer => source(mix, layer), theme: dressed, original: id => themes.get(id), colours,
        /** For good: is kept and comes back at the next start */
        async apply(value) {
            const now = trying ?? api.mix; trying = null;
            before = JSON.parse(JSON.stringify(now));
            for (const [id, pick] of Object.entries(value?.colours ?? {})) if (list.some(theme => theme.id === id)) await colours.set(id, pick);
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
        exportMix(value) { const mix = clean(value); delete mix.art.own; return JSON.stringify({ app: 'AI.duino Plus themes', version: 1, ...mix, colours: colours.for(mix) }, null, 2); },
        importMix(text) { const value = JSON.parse(text); if (!['AI.duino Plus themes', 'AI.duino themes'].includes(value?.app)) throw new Error('This is not a mix from the Themes tab.'); return { ...clean(value), ...(value.colours && typeof value.colours === 'object' && { colours: value.colours }) }; },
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
