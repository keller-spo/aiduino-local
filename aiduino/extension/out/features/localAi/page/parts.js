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

    /**
     * Search over all models of Hugging Face
     * @param {Object} options
     * @param {Function} options.ask - async {text, known, uncensored, from} => {models, more} or {error}
     * @param {Function} options.action - model => button
     * @param {Function} options.link - (text, url) => link
     */
    function searchBox({ ask, action, link }) {
        let models = [], more = false, asked = null, running = 0;
        const input = el('input', { type: 'text', placeholder: 'Name or link, for example gemma', 'aria-label': 'Search models', autocomplete: 'off', spellcheck: false });
        const known = el('input', { type: 'checkbox' }), uncensored = el('input', { type: 'checkbox' });
        const list = el('div'), note = el('p.soft', { 'aria-live': 'polite' });
        const next = el('button.button', { type: 'button', hidden: true, onclick: () => run(true) }, 'Show more');

        function row(model) {
            const facts = [`${size(model.sizeGB)} download`, model.quant, model.license].filter(Boolean).join(', ');
            return el('tr', null,
                el('td', null, el('b', null, link(model.name, model.url)), el('small', null, model.about), el('small', null, facts),
                    !model.mainstream && el('small', null, model.uncensored ? 'Uncensored version. Refuses less, but is not better at code.' : 'Not from a well-known maker.'),
                    fitLine(model.level, model.text, model.usage)),
                el('td', null, model.level === 'none' ? '' : action(model)));
        }
        function draw() {
            list.replaceChildren(models.length ? el('table', null, el('tbody', null, models.map(row))) : '');
            next.hidden = !more;
        }
        async function run(further = false) {
            const mine = ++running;
            if (!further) { asked = { text: input.value.trim(), known: known.checked, uncensored: uncensored.checked, from: 0 }; }
            else asked = { ...asked, from: asked.from + 12 };
            note.textContent = 'Searching Hugging Face';
            next.hidden = true;
            const answer = await ask(asked).catch(error => ({ error: String(error?.message || error) }));
            if (mine !== running) return;       // a newer search is on its way
            if (answer.error) { note.textContent = answer.error; return; }
            models = further ? [...models, ...answer.models] : answer.models;
            more = answer.more;
            note.textContent = models.length ? '' : 'Nothing found that Ollama can run. Try another word' + (known.checked ? ' or untick "Only known makers".' : '.');
            draw();
        }
        const form = el('form.search', { onsubmit: event => { event.preventDefault(); run(); } }, input, el('button.button.primary', { type: 'submit' }, 'Search'));
        for (const box of [known, uncensored]) box.addEventListener('change', () => { if (asked) run(); });
        const node = el('div', { id: 'search' }, el('h2', null, 'Search all of Hugging Face'),
            el('p.soft', null, 'Every model with .gguf files, sorted by how good it should be for Arduino code on this PC.'), form,
            el('div.checks', null, el('label', null, known, 'Only known makers'), el('label', null, uncensored, 'Show uncensored versions')), note, list, next);
        return { node, refresh: draw };
    }

    return { el, icon, size, fitLine, legend, searchBox };
}
