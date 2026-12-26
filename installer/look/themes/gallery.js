/*
 * AI.duino Plus - The Themes tab (Apache License 2.0)
 * Cards with a small living Arduino IDE in every theme, and below them all layers with their switches.
 */
window.AIduinoGallery = node => {
    'use strict';
    const themes = window.AIduinoThemes, stage = window.AIduinoStage, undo = [];
    if (!document.querySelector('link[data-ai-gallery]')) { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = `${themes.home}gallery.css`; link.dataset.aiGallery = '1'; document.head.append(link); }
    const make = (tag, props = {}, ...children) => { const e = document.createElement(tag); for (const [name, value] of Object.entries(props)) name.startsWith('on') ? e.addEventListener(name.slice(2), value) : name in e && name !== 'list' ? e[name] = value : e.setAttribute(name, value); e.append(...children); return e; };
    const copy = value => JSON.parse(JSON.stringify(value)), nameOf = id => themes.list.find(theme => theme.id === id)?.name ?? id;
    const plain = themes.list.filter(theme => theme.group === 'Simple'), designs = themes.list.filter(theme => theme.group !== 'Simple'); let word = '', group = 'All'; const views = new Map();

    node.innerHTML = ''; const inside = make('div', { className: 'aig-in' }), root = make('div', { className: 'aig' }, inside); node.append(root);

    // ----- Top -----
    const back = make('button', { className: 'b', textContent: 'Go back one step', title: 'The look before the last change', onclick: () => themes.revert() });
    const search = make('input', { type: 'search', placeholder: 'Search themes', ariaLabel: 'Search themes', oninput: () => { word = search.value.trim().toLowerCase(); cards(); } }), chips = make('div', { className: 'aig-find' }, search), grid = make('div', { className: 'aig-cards' });
    for (const name of ['All', 'Favourites', ...new Set(designs.map(theme => theme.group))]) chips.append(make('button', { className: 'aig-chip', textContent: name, ariaPressed: String(name === group), onclick: event => { group = name; for (const chip of chips.querySelectorAll('.aig-chip')) chip.ariaPressed = String(chip === event.currentTarget); cards(); } }));
    const simple = make('div', { className: 'aig-cards aig-simple' }); inside.append(make('div', { className: 'aig-top' }, make('h1', { textContent: 'Themes' }), back), simple, make('h2', { textContent: `${designs.length} designs` }), chips, grid);

    // ----- Cards. The previews are only alive while they can be seen. -----
    const scale = view => { const frame = view.querySelector('iframe'); if (frame) frame.style.transform = `scale(${view.clientWidth / 960})`; };
    const size = new ResizeObserver(entries => { for (const entry of entries) scale(entry.target); }); undo.push(() => size.disconnect());
    const seen = new IntersectionObserver(entries => { for (const { target, isIntersecting } of entries) { const frame = target.querySelector('iframe'); if (isIntersecting && !frame) { const next = make('iframe', { src: `${themes.home}preview.html#${target.dataset.id}`, tabIndex: -1, title: '' }); target.prepend(next); scale(target); } else if (!isIntersecting && frame) frame.remove(); } }, { root, rootMargin: '300px' }); undo.push(() => seen.disconnect());
    const ready = event => { const id = event.data?.aiduinoPreview; if (id && views.has(id)) views.get(id).querySelector('iframe')?.classList.add('ready'); }; addEventListener('message', ready); undo.push(() => removeEventListener('message', ready));
    function card(theme) {
        const view = make('div', { className: 'aig-view' }); view.dataset.id = theme.id ?? 'original'; views.set(view.dataset.id, view);
        const say = play => view.querySelector('iframe')?.contentWindow?.postMessage({ play }, '*'); let timer = 0;
        const heart = make('button', { className: 'aig-heart', textContent: '♥', title: 'Favourite', onclick: event => { event.stopPropagation(); const now = themes.favourites.get(); themes.favourites.set(now.includes(theme.id) ? now.filter(id => id !== theme.id) : [...now, theme.id]); } });
        const use = () => themes.apply({ base: theme.id, layers: {}, art: {} });
        const one = make('div', { className: 'aig-card', tabIndex: 0, title: `Use ${theme.name}`, onclick: use, onkeydown: event => { if (event.target === one && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); use(); } }, onpointerenter: () => { timer = setTimeout(() => say(true), 250); }, onpointerleave: () => { clearTimeout(timer); say(false); } }, view, heart, make('div', { className: 'aig-name' }, make('b', { textContent: theme.name }), make('i')), make('p', { textContent: theme.mood }));
        one.setAttribute('role', 'button'); one.dataset.id = view.dataset.id; if (theme.id === null || theme.group === 'Simple') heart.remove(); size.observe(view); seen.observe(view); return one;
    }
    const all = new Map(designs.map(theme => [theme.id, card(theme)]));
    // The three simple ones on top: Arduino IDE as it comes, and the look of VS Code in light and dark
    const easy = new Map([{ id: null, name: 'Original Arduino IDE', mood: 'The look you know' }, ...plain].map(theme => [theme.id, card(theme)])); simple.append(...easy.values());
    function cards() {
        const liked = themes.favourites.get(), shown = designs.filter(theme => (group === 'All' || (group === 'Favourites' ? liked.includes(theme.id) : theme.group === group)) && (!word || `${theme.name} ${theme.mood} ${theme.words} ${theme.group} ${theme.type}`.toLowerCase().includes(word)));
        const wanted = shown.map(theme => all.get(theme.id)); for (const child of [...grid.children]) if (!wanted.includes(child)) child.remove(); wanted.forEach((child, i) => { if (grid.children[i] !== child) grid.insertBefore(child, grid.children[i] ?? null); });
        if (!wanted.length) grid.append(make('div', { className: 'aig-none', textContent: group === 'Favourites' && !word ? 'No favourites yet. Click the heart on a theme.' : 'Nothing found.' }));
        for (const [id, one] of [...easy, ...all]) { const on = themes.mix.base === id, own = on && Object.keys(themes.mix.layers).length > 0; one.classList.toggle('on', on); one.querySelector('.aig-name i').textContent = on ? (own ? 'in use, changed' : 'in use') : ''; if (id && all.has(id)) one.querySelector('.aig-heart').ariaPressed = String(liked.includes(id)); }
        back.disabled = !themes.before;
    }

    // ----- Colours: ready sets first, then every single one -----
    const paletteTitle = make('h2'), chipsOf = make('div', { className: 'aig-sets' }), single = make('div', { className: 'aig-two' }), undress = make('button', { className: 'b', textContent: 'Back to the colours of the theme', onclick: () => themes.colours.set(themes.source('syntax'), null) });
    const pickers = themes.colours.NAMES.map(([id, label]) => { const input = make('input', { type: 'color', ariaLabel: label, oninput: () => { clearTimeout(input.timer); input.timer = setTimeout(() => edit(id, input.value), 60); } }), off = make('button', { className: 'aig-x', textContent: '×', title: 'Back to the set', ariaLabel: `Reset ${label}`, onclick: () => edit(id, null) }); single.append(make('div', { className: 'aig-row' }, make('span', { textContent: label }), off, input)); return { id, input, off }; });
    const edit = (name, value) => { const id = themes.source('syntax'), pick = copy(themes.colours.get(id)); pick.own = { ...pick.own }; if (value) pick.own[name] = value; else delete pick.own[name]; return themes.colours.set(id, pick); };
    const palette = make('div', {}, paletteTitle, chipsOf, single, make('div', { className: 'aig-bar' }, undress));
    function colours() {
        const id = themes.source('syntax'), theme = id && themes.theme(id); palette.style.display = theme?.syntax ? '' : 'none'; if (!theme?.syntax) return; const pick = themes.colours.get(id); paletteTitle.textContent = `Colours of ${nameOf(id)}`; chipsOf.innerHTML = '';
        const chip = (name, dots, back, use, on) => { const row = make('span', { className: 'aig-dots' }, ...dots.map(color => { const dot = make('i'); dot.style.background = color; return dot; })); row.style.background = back; const one = make('button', { className: 'aig-set', onclick: use, ariaPressed: String(on) }, row, make('b', { textContent: name })); return one; };
        const first = themes.original(id), back = first.colors.editor, dots = s => [s.syntax.keyword, s.syntax.type, s.syntax.call, s.syntax.string, s.syntax.number, s.colors.caret].map(color => String(color).split(' ')[0]);
        chipsOf.append(chip(first.setName ?? 'Original', dots(first), back, () => themes.colours.set(id, null), !pick.set), ...themes.colours.sets(id).map(set => chip(set.name, dots({ syntax: { ...first.syntax, ...set.syntax }, colors: { ...first.colors, ...set.colors } }), set.colors?.editor ?? back, () => themes.colours.set(id, { set: set.name }), pick.set === set.name)));
        for (const { id: name, input, off } of pickers) { if (document.activeElement !== input) input.value = themes.colours.of(id, name); off.style.visibility = pick.own?.[name] ? '' : 'hidden'; } undress.style.display = pick.set || Object.keys(pick.own ?? {}).length ? '' : 'none';
    }
    inside.append(palette);

    // ----- Make it your own -----
    const rows = new Map(), layers = make('div', { className: 'aig-two' }), note = make('p', { className: 'aig-note', style: 'margin:0 0 8px' }); note.style.margin = '0 0 8px';
    const change = edit => themes.change(edit), carriers = () => themes.list;
    for (const [id, label] of themes.LAYERS) {
        const toggle = make('button', { className: 'aig-switch', onclick: () => change(mix => { const from = mix.layers[id], on = !!themes.source(id); if (on) mix.layers[id] = false; else if (id === 'sounds') mix.layers[id] = true; else if (mix.base) delete mix.layers[id]; else mix.layers[id] = from || (themes.list.find(theme => !theme.only) ?? themes.list[0]).id; if (id === 'sounds' && on) delete mix.layers[id]; }) }); toggle.setAttribute('role', 'switch'); toggle.setAttribute('aria-label', label);
        const from = make('select', { ariaLabel: `${label} from`, onchange: () => change(mix => { if (from.value === 'own') { if (id === 'sounds') mix.layers[id] = true; else delete mix.layers[id]; } else mix.layers[id] = from.value; }) });
        rows.set(id, { toggle, from }); layers.append(make('div', { className: 'aig-row' }, make('span', { textContent: label }), from, toggle));
    }
    const sliders = [['blur', 'Blur', 0, 40, ' px'], ['dim', 'Dim beside the code', 0, 100, ' %'], ['opacity', 'Strength', 0, 100, ' %']].map(([id, label, min, max, unit]) => { const value = make('output'), input = make('input', { type: 'range', min, max, ariaLabel: label, oninput: () => { value.textContent = input.value + unit; themes.slide(id, +input.value); } }); return { id, input, value, unit, row: make('div', { className: 'aig-row' }, make('span', { textContent: label }), input, value) }; });
    const pick = make('input', { type: 'file', accept: 'image/*' }), ownButton = make('button', { className: 'b', textContent: 'Use your own picture', onclick: () => pick.click() }), ownAway = make('button', { className: 'b', textContent: 'Take it down', onclick: async () => { await themes.own.remove(); change(mix => { delete mix.art.own; }); } }); pick.style.display = 'none';
    pick.addEventListener('change', async () => { const one = pick.files[0]; pick.value = ''; if (!one) return; try { await themes.own.set(one); await change(mix => { mix.art.own = true; }); } catch { tell('This picture cannot be opened.'); } });
    const options = [['calm', 'Reduce motion'], ['light', 'Performance mode, for slow computers']].map(([id, label]) => { const toggle = make('button', { className: 'aig-switch', onclick: () => themes.option(id, !themes.options[id]) }); toggle.setAttribute('role', 'switch'); toggle.setAttribute('aria-label', label); return { id, toggle, row: make('div', { className: 'aig-row' }, make('span', { textContent: label }), toggle) }; });
    const name = make('input', { type: 'text', placeholder: 'Name of your mix', ariaLabel: 'Name of your mix' }), saved = make('div', { className: 'aig-saved' }), message = make('span', { className: 'aig-note' }), file = make('input', { type: 'file', accept: '.json,application/json', style: 'display:none' }); file.style.display = 'none';
    const tell = text => { message.textContent = text; clearTimeout(tell.timer); tell.timer = setTimeout(() => { message.textContent = ''; }, 5000); };
    file.addEventListener('change', async () => { const one = file.files[0]; file.value = ''; if (!one) return; try { const mix = themes.importMix(await one.text()); await themes.apply(mix); tell(`${mix.name || one.name} is in use.`); } catch (error) { tell(error instanceof SyntaxError ? 'This file is not a mix from the Themes tab.' : error.message); } });
    const keep = () => { const title = name.value.trim() || `My mix ${themes.collection.get().length + 1}`; themes.collection.set([...themes.collection.get().filter(mix => mix.name !== title), { ...copy(themes.mix), name: title, colours: themes.colours.for(themes.mix) }]); name.value = ''; tell(`${title} is saved.`); };
    const give = () => { const link = make('a', { href: URL.createObjectURL(new Blob([themes.exportMix({ ...themes.mix, name: name.value.trim() || nameOf(themes.mix.base) })], { type: 'application/json' })), download: 'my-theme-mix.json' }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 2000); };
    inside.append(make('h2', { textContent: 'Make it your own' }), note, layers, make('h2', { textContent: 'Background picture' }), make('div', { className: 'aig-two' }, ...sliders.map(slider => slider.row)), make('div', { className: 'aig-bar' }, ownButton, ownAway, pick, make('span', { className: 'aig-note', textContent: 'It stays on this computer.' })), make('h2', { textContent: 'For all themes' }), make('div', { className: 'aig-two' }, ...options.map(option => option.row)),
        make('div', { className: 'aig-bar' }, make('button', { className: 'b', textContent: 'Show an upload', onclick: () => stage.busy.play(true) }), make('button', { className: 'b', textContent: 'Show an error', onclick: () => stage.busy.play(false, 'verify', 1600) })),
        make('h2', { textContent: 'Your mixes' }), make('div', { className: 'aig-bar' }, name, make('button', { className: 'b main', textContent: 'Save this mix', onclick: keep }), make('button', { className: 'b', textContent: 'Export', onclick: give }), make('button', { className: 'b', textContent: 'Import', onclick: () => file.click() }), file, message), saved);

    function state() {
        const base = themes.mix.base; note.textContent = base ? `Switch parts of ${nameOf(base)} off, or take them from another theme.` : 'Pick a design above, or take single parts from any of them.';
        for (const [id, { toggle, from }] of rows) {
            const now = themes.source(id); toggle.setAttribute('aria-checked', String(!!now)); from.innerHTML = '';
            if (base) from.append(new Option(nameOf(base), 'own')); for (const theme of carriers(id)) if (theme.id !== base && !(theme.only && !theme.only.includes(id))) from.append(new Option(theme.name, theme.id)); from.value = now && now !== base ? now : base ? 'own' : from.options[0]?.value; from.style.visibility = now ? '' : 'hidden';
        }
        ownAway.style.display = themes.mix.art.own ? '' : 'none'; ownButton.textContent = themes.mix.art.own ? 'Use another picture' : 'Use your own picture';
        const own = themes.mix.art, art = themes.theme(themes.source('art'))?.art ?? {}; for (const { id, input, value, unit, row } of sliders) { input.disabled = !themes.source('art') && !own.own; row.style.opacity = input.disabled ? .5 : 1; input.value = own[id] ?? art[id] ?? { blur: 0, dim: 34, opacity: 100 }[id]; value.textContent = input.value + unit; }
        for (const { id, toggle } of options) toggle.setAttribute('aria-checked', String(!!themes.options[id]));
        saved.innerHTML = ''; for (const mix of themes.collection.get()) saved.append(make('span', {}, make('button', { textContent: mix.name, title: 'Use this mix', onclick: () => themes.apply(mix) }), make('button', { textContent: '×', title: `Delete ${mix.name}`, ariaLabel: `Delete ${mix.name}`, onclick: () => themes.collection.set(themes.collection.get().filter(other => other.name !== mix.name)) })));
        colours(); cards();
    }
    undo.push(themes.on(state)); state();
    return { dispose() { while (undo.length) undo.pop()(); node.innerHTML = ''; } };
};
