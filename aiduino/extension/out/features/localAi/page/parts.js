/*
 * AI.duino Local - Parts that the chat page and the setup window share
 *
 * Licensed under the Apache License, Version 2.0
 */

function makeParts(ICONS) {
    'use strict';

    /** el('button.primary', {title, onclick}, 'text', child) */
    function el(what, options, ...children) {
        const [tag, ...classes] = what.split('.');
        const node = document.createElement(tag || 'div');
        if (classes.length) node.className = classes.join(' ');
        for (const [name, value] of Object.entries(options || {})) {
            if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
            else if (name in node && name !== 'list') node[name] = value;
            else node.setAttribute(name, value);
        }
        node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false && child !== ''));
        return node;
    }

    function icon(name) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', ICONS[name]);
        svg.append(path);
        return svg;
    }

    const size = gb => gb >= 0.95 ? `${gb.toFixed(1)} GB` : `${Math.max(1, Math.round(gb * 1000))} MB`;

    /** Coloured dot, words and a bar for the memory */
    function fitLine(level, text, use) {
        const bar = use && el('i');
        if (bar) bar.style.width = `${Math.round(use.share * 100)}%`;
        return el(`span.fit.${level}`, null, el('span', null, text), bar && el('span.meter', { 'aria-hidden': 'true' }, bar), use && el('small', null, use.text));
    }

    function legend() {
        return el('div.legend', null, fitLine('green', 'Fits easily and is fast'), fitLine('orange', 'Fits, less room or slower'), fitLine('red', 'Very tight, not recommended'));
    }

    /** The three questions that matter when choosing. They count for the recommendations and for the search. */
    function filterRow(filters, change) {
        const box = (name, text, title) => el('label', { title }, el('input', { type: 'checkbox', checked: filters[name], onchange: event => change(name, event.target.checked) }), text);
        return el('div.checks.filters', { role: 'group', 'aria-label': 'Which models to show' },
            box('known', 'Known makers only', 'Google, Qwen, NVIDIA and others with a name to lose. Without it, versions by unknown people take part too, and the same tests decide.'),
            box('pictures', 'Can see pictures', 'For photos of your wiring, parts and screenshots of errors'),
            box('uncensored', 'Uncensored only', 'Every model that is suggested or found is an uncensored one then. They refuse less, but are not better at code.'));
    }

    /** Where the recommendations come from */
    function origin({ looking, offline, exam, searched, tested }) {
        if (looking) return 'Looking for the best ones for this PC';
        if (offline) return `${offline} This is the ${exam ? `list of our exam from ${day(exam.date)}` : 'built-in list'}.`;
        if (exam) return `The best of ${exam.tested} models that took our Arduino exam on ${day(exam.date)}`;
        return searched ? `The best of ${searched} models on Hugging Face${tested ? `, compared by the test scores of ${tested} models` : ''}` : '';
    }
    const day = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    /** Why this one is among the three */
    const ROLES = { smartest: 'Smartest for this PC', known: 'Smartest by a known maker', quick: 'Quicker answers', other: 'Also good here', bigger: 'Bigger, not in our exam' };
    const role = model => model.role === 'known' && model.uncensored ? 'From a well-known model' : ROLES[model.role] || (model.best ? 'Best for this PC' : '');

    /** The small second model for suggestions. on: ticked, both: there is room for two */
    function helperRow({ helper, on, change, installed, single, only }) {
        if (installed) return el('p.soft.beside', null, `Suggestions while you type: ${installed} is installed for them.`);
        if (!helper) return single ? el('p.soft.beside', null, 'This PC has room for one model at a time, so the first one does both: the chat and the suggestions while you type.') : '';
        return el('label.card.beside', null, el('input', { type: 'checkbox', checked: on, onchange: event => change(event.target.checked) }),
            el('div', null, el('b', null, 'Add a small second model for suggestions while you type'),
                el('small', null, `${helper.name}, ${size(helper.sizeGB)} download. Both run at the same time.`)),
            only && el('button.button', { type: 'button', onclick: event => { event.preventDefault(); only(); } }, 'Install only this'));
    }

    /**
     * Search over all models of Hugging Face
     * @param {Object} options
     * @param {Function} options.ask - async {text, from} => {models, more, hidden} or {error}
     * @param {Function} options.action - model => button
     * @param {Function} options.link - (text, url) => link
     * @param {Function} options.showAll - switches "known makers only" off
     */
    function searchBox({ ask, action, link, showAll }) {
        let models = [], more = false, hidden = 0, asked = null, running = 0;
        const input = el('input', { type: 'text', placeholder: 'Name or link, or leave it empty for the smartest', 'aria-label': 'Search models', autocomplete: 'off', spellcheck: false });
        const list = el('div'), note = el('p.soft', { 'aria-live': 'polite' });
        const next = el('button.button', { type: 'button', hidden: true, onclick: () => run(true) }, 'Show more');

        function row(model) {
            const facts = [`${size(model.sizeGB)} download`, model.quant, model.looks && 'sees pictures', model.license].filter(Boolean).join(', ');
            return el('tr', null,
                el('td', null, el('b', null, link(model.name, model.url)), el('small', null, model.about), model.proof && el('small.proof', null, model.proof), el('small', null, facts),
                    !model.uncensored && !model.mainstream && el('small', null, 'Not from a well-known maker.'),
                    fitLine(model.level, model.text, model.usage)),
                el('td', null, model.level === 'none' ? '' : action(model)));
        }
        function draw() {
            list.replaceChildren(models.length ? el('table', null, el('tbody', null, models.map(row))) : '');
            next.hidden = !more;
        }
        async function run(further = false) {
            const mine = ++running;
            asked = further ? { ...asked, from: asked.from + 12 } : { text: input.value.trim(), from: 0 };
            note.textContent = 'Searching Hugging Face';
            next.hidden = true;
            const answer = await ask(asked).catch(error => ({ error: String(error?.message || error) }));
            if (mine !== running) return;       // a newer search is on its way
            if (answer.error) { note.textContent = answer.error; return; }
            models = further ? [...models, ...answer.models] : answer.models;
            ({ more, hidden = 0 } = answer);
            note.replaceChildren(...[!models.length && 'Nothing found that Ollama can run. ',
                hidden > 0 && `${hidden} ${hidden === 1 ? 'version' : 'versions'} by unknown makers left out. `, hidden > 0 && el('button.link', { type: 'button', onclick: showAll }, 'Show them')].filter(Boolean));
            draw();
        }
        const form = el('form.search', { onsubmit: event => { event.preventDefault(); run(); } }, input, el('button.button.primary', { type: 'submit' }, 'Search'));
        const node = el('div', { id: 'search' }, el('h2', null, 'Choose another model'),
            el('p.soft', null, 'Every model on Hugging Face with .gguf files. The smartest ones that fit this PC come first.'), form, note, list, next);
        return { node, refresh: draw, again: () => { if (asked) run(); } };
    }

    return { el, icon, size, role, fitLine, legend, filterRow, origin, helperRow, searchBox };
}
