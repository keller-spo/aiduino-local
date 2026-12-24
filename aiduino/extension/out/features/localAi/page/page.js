/*
 * AI.duino Local - Local AI: the chat page
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The same page runs in the tab on the right, in a tab above the sketch and in its own
 * window. All text from the model is set as text and never as HTML.
 */

(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const inWindow = document.body.classList.contains('window');
    let state = null, open = null, toastTimer = null, sure = null;

    // ===== CONNECTION =====

    let send;
    if (inWindow) {
        send = message => fetch('message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message) }).catch(gone);
        const events = new EventSource('events');
        events.onmessage = event => receive(JSON.parse(event.data));
        events.onopen = () => { $('gone').hidden = true; send({ type: 'ready' }); };
        events.onerror = () => { if (events.readyState !== EventSource.OPEN) gone(); };
    } else {
        const host = acquireVsCodeApi();
        send = message => host.postMessage(message);
        window.addEventListener('message', event => receive(event.data));
        // The separate window has no colours of the theme, so it gets them from here
        const theme = () => {
            const variables = {}, style = document.documentElement.style;
            for (let i = 0; i < style.length; i++) if (style[i].startsWith('--vscode-')) variables[style[i]] = style.getPropertyValue(style[i]);
            const kind = document.body.className.match(/vscode-(light|dark|high-contrast)/)?.[1] || 'dark';
            send({ type: 'theme', variables, kind });
        };
        new MutationObserver(() => { clearTimeout(theme.timer); theme.timer = setTimeout(theme, 200); })
            .observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        theme();
        // Arduino IDE also calls a tab visible that is closed or behind another one
        new IntersectionObserver(entries => send({ type: 'shown', value: entries[entries.length - 1].isIntersecting })).observe(document.body);
        send({ type: 'ready' });
    }

    function gone() { $('gone').hidden = false; }

    function receive(message) {
        switch (message.type) {
            case 'state': state = message; draw(); break;
            case 'words': words(message); break;
            case 'sketch': if (state) { state.sketch = message.sketch; drawSketch(); } break;
            case 'job': if (state) { state.setup.job = message.job; drawJob(); } break;
            case 'toast': toast(message.text, message.bad); break;
            case 'focus': $('input').focus(); break;
            case 'picture': showPicture(message); break;
            case 'found': waitingFor.get(message.ask)?.(message); waitingFor.delete(message.ask); break;
            case 'theme': {
                const root = document.documentElement.style;
                for (const name in message.variables) if (name.startsWith('--vscode-')) root.setProperty(name, message.variables[name]);
                root.colorScheme = message.kind === 'light' ? 'light' : 'dark';
                break;
            }
        }
    }

    // ===== SMALL HELPERS =====

    const { el, icon, size, role, fitLine, legend, filterRow, helperRow, searchBox } = makeParts(ICONS);

    function toast(text, bad) {
        const box = $('toast');
        box.textContent = text;
        box.className = bad ? 'bad' : '';
        box.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { box.hidden = true; }, 5000);
    }

    function show(name) {
        open = open === name ? null : name;
        $('menu').hidden = open !== 'menu';
        $('settings').hidden = open !== 'settings';
        if (open === 'menu') drawMenu();
        if (open === 'settings') drawSettings();
    }

    const close = () => { if (open) show(open); };

    // ===== TEXT OF THE MODEL =====

    const KEYWORDS = /^(void|int|long|short|char|float|double|bool|boolean|byte|word|unsigned|signed|const|static|volatile|return|if|else|for|while|do|switch|case|break|continue|default|struct|class|enum|public|private|protected|new|delete|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t)$/;

    function colour(code, target) {
        const pattern = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#\s*\w+)|(\b(?:0x[\da-fA-F]+|\d+\.?\d*)[uUlLfF]*\b)|([A-Za-z_]\w*)(?=(\s*\()?)/g;
        let at = 0, match;
        while ((match = pattern.exec(code))) {
            if (match.index > at) target.append(code.slice(at, match.index));
            const kind = match[1] ? 'c' : match[2] ? 's' : match[3] ? 'k' : match[4] ? 'n' : KEYWORDS.test(match[5]) ? 'k' : match[6] !== undefined ? 'f' : '';
            target.append(kind ? el(`span.${kind}`, null, match[0]) : match[0]);
            at = pattern.lastIndex;
        }
        target.append(code.slice(at));
    }

    function inline(text) {
        const parts = [];
        const pattern = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|__([^_\n]+)__|(?<![*\w])\*([^*\s][^*\n]*)\*(?!\w)|\[([^\]\n]+)\]\((https:\/\/[^)\s]+)\)/g;
        let at = 0, match;
        while ((match = pattern.exec(text))) {
            if (match.index > at) parts.push(text.slice(at, match.index));
            if (match[1]) parts.push(el('code', null, match[1]));
            else if (match[2] || match[3]) parts.push(el('b', null, ...inline(match[2] || match[3])));
            else if (match[4]) parts.push(el('i', null, match[4]));
            else parts.push(el('a', { href: '#', title: match[6], onclick: (url => event => { event.preventDefault(); send({ type: 'openLink', url }); })(match[6]) }, match[5]));
            at = pattern.lastIndex;
        }
        if (at < text.length) parts.push(text.slice(at));
        return parts;
    }

    function codeBlock(language, code, finished) {
        const pre = el('pre');
        colour(code, pre);
        const isCode = !/^(text|txt|bash|sh|shell|console|output|json|yaml|diff)$/i.test(language);
        return el('div.block', null,
            el('div', null, el('span', null, isCode ? state.sketch.name || 'Arduino code' : language), el('span.space'),
                el('button', { type: 'button', title: 'Copy', onclick: () => { send({ type: 'copy', text: code }); toast('Copied'); } }, icon('copy'), 'Copy'),
                isCode && finished && el('button.put', { type: 'button', title: 'Replaces functions that are already there, the rest goes to the cursor', onclick: () => send({ type: 'insert', code }) }, icon('put'), 'Put in sketch')),
            pre);
    }

    /** Markdown, as far as models use it */
    function markdown(text, finished) {
        const nodes = [];
        const lines = text.replace(/\r/g, '').split('\n');
        let paragraph = [], items = null;
        const endParagraph = () => { if (paragraph.length) nodes.push(el('p', null, ...inline(paragraph.join('\n')))); paragraph = []; };
        const endList = () => { items = null; };
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const fence = line.match(/^\s*(```+|~~~+)\s*([\w+-]*)/);
            if (fence) {
                endParagraph(); endList();
                const code = [];
                let closed = false;
                for (i++; i < lines.length; i++) {
                    if (lines[i].trim().startsWith(fence[1])) { closed = true; break; }
                    code.push(lines[i]);
                }
                nodes.push(codeBlock(fence[2] || 'cpp', code.join('\n'), closed || finished));
                continue;
            }
            const heading = line.match(/^#{1,6}\s+(.+)/), bullet = line.match(/^\s*[-*•]\s+(.+)/), number = line.match(/^\s*(\d+)[.)]\s+(.+)/);
            if (heading) { endParagraph(); endList(); nodes.push(el('h3', null, ...inline(heading[1].replace(/\*\*/g, '')))); }
            else if (bullet || number) {
                endParagraph();
                const kind = bullet ? 'UL' : 'OL';
                if (!items || items.tagName !== kind) { items = el(kind.toLowerCase(), number && number[1] !== '1' ? { start: Number(number[1]) } : null); nodes.push(items); }
                items.append(el('li', null, ...inline(bullet ? bullet[1] : number[2])));
            } else if (!line.trim()) { endParagraph(); if (!/^\s*([-*•]|\d+[.)])\s/.test(lines[i + 1] || '')) endList(); }
            else if (items && /^\s{2,}/.test(line)) items.lastChild.append(' ', ...inline(line.trim()));
            else { endList(); paragraph.push(line); }
        }
        endParagraph();
        return nodes;
    }

    // ===== CHAT =====

    function answer(message, busy) {
        const box = el('div.answer');
        if (message.thinking) box.append(el('details', { open: busy && !message.content }, el('summary', null, busy && !message.content ? 'Thinking' : 'What it thought'), el('div', null, message.thinking.trim())));
        box.append(...markdown(message.content, !busy));
        if (busy && !message.content) box.append(el('span.waiting', { title: 'The model is reading' }, el('i'), el('i'), el('i')));
        if (message.error) box.append(el('div.problem', null, icon('warning'), el('div', null, message.error)));
        return box;
    }

    function meta(message, last) {
        const parts = [];
        if (message.stopped) parts.push('Stopped');
        if (message.cut) parts.push('Cut off, the answer was too long');
        if (message.perSecond) parts.push(`${message.perSecond < 10 ? message.perSecond.toFixed(1) : Math.round(message.perSecond)} tokens per second`);
        if (message.waited > 1500) parts.push(`started after ${Math.round(message.waited / 1000)} s`);
        if (message.model && last) parts.push(message.model);
        return el('div.meta', null, el('span', null, parts.join(', ')),
            message.content && el('button.icon', { type: 'button', title: 'Copy the answer', 'aria-label': 'Copy the answer', onclick: () => { send({ type: 'copy', text: message.content }); toast('Copied'); } }, icon('copy')),
            last && el('button.icon', { type: 'button', title: 'Try again', 'aria-label': 'Try again', onclick: () => send({ type: 'retry' }) }, icon('retry')));
    }

    function hello() {
        const ideas = state.sketch.name
            ? ['Explain what this sketch does', 'Find mistakes in my sketch', 'Make this work without delay()']
            : ['How do I read a button?', 'What does PWM mean?', 'Show me how to blink two LEDs at different speeds'];
        const ready = state.models.some(model => model.chat);
        return el('div.hello', null, el('h1', null, ready ? 'What are you building?' : 'No model yet'),
            el('p', null, ready ? (state.sketch.name && state.settings.sketch ? `I can see ${state.sketch.name}. Nothing leaves this PC.` : 'Ask anything about Arduino. Nothing leaves this PC.')
                : 'Pick one that fits your PC. It takes a few clicks.'),
            ready ? el('div.ideas', null, ideas.map(text => el('button', { type: 'button', onclick: () => send({ type: 'ask', text }) }, text)))
                : el('button.button.primary', { type: 'button', onclick: () => send({ type: 'openSetup' }) }, 'Set up local AI'));
    }

    // Pictures of the chat are asked for once and then kept
    const album = new Map();
    function sent(name) {
        const image = el('img', { alt: 'Picture you have sent', onclick: () => image.classList.toggle('big') });
        image.dataset.name = name;
        if (album.get(name)) image.src = album.get(name);
        else if (!album.has(name)) { album.set(name, ''); send({ type: 'picture', name }); }
        return image;
    }
    function showPicture({ name, url }) {
        const area = $('chat'), atEnd = area.scrollHeight - area.scrollTop - area.clientHeight < 60;
        album.set(name, url);
        for (const image of document.querySelectorAll('.sent img')) if (image.dataset.name === name) { image.onload = () => { if (atEnd) area.scrollTop = area.scrollHeight; }; image.src = url; }
    }

    let live = null, waiting = null;

    function drawChat() {
        const box = $('messages'), area = $('chat');
        const atEnd = area.scrollHeight - area.scrollTop - area.clientHeight < 60 || box.dataset.chat !== (state.chat?.id || '');
        box.dataset.chat = state.chat?.id || '';
        const messages = state.chat?.messages || [];
        live = null;
        if (!messages.length) { box.replaceChildren(hello()); return; }
        box.replaceChildren(...messages.map((message, i) => {
            const last = i === messages.length - 1;
            if (message.role === 'user') return el('div.user', null, message.pictures?.length && el('div.sent', null, message.pictures.map(sent)), message.shown || message.content);
            const busy = last && state.busyHere;
            const body = answer(message, busy);
            const node = el('div', null, body, !busy && meta(message, last));
            if (busy) live = { node: body, message };
            return node;
        }));
        if (atEnd) area.scrollTop = area.scrollHeight;
    }

    /** New words: only the last answer is drawn again */
    function words(message) {
        if (!live || state.chat?.id !== message.chat) return;
        live.message.content = message.content;
        live.message.thinking = message.thinking;
        waiting ??= requestAnimationFrame(() => {
            waiting = null;
            if (!live) return;
            const area = $('chat');
            const atEnd = area.scrollHeight - area.scrollTop - area.clientHeight < 60;
            const next = answer(live.message, true);
            live.node.replaceWith(next);
            live.node = next;
            if (atEnd) area.scrollTop = area.scrollHeight;
        });
    }

    function drawSketch() {
        const chip = $('sketch'), { name, label } = state.sketch;
        const on = state.settings.sketch;
        chip.hidden = !name;
        chip.classList.toggle('off', !on);
        chip.lastElementChild.textContent = /selected/.test(label) && on ? label : name;
        chip.title = on ? 'The model sees this sketch as it is now. Click to leave it out.' : 'The model does not see the sketch. Click to show it.';
        chip.setAttribute('aria-pressed', on);
        if (!state.chat?.messages.length && state.view === 'chat') drawChat();
    }

    function drawChats() {
        $('chats').replaceChildren(...state.groups.flatMap(group => [
            el('h2', { title: group.sketch }, group.sketch),
            ...group.chats.map(chat => el(`div.entry${chat.id === state.chat?.id ? '.on' : ''}`, null,
                el('button.open', { type: 'button', title: chat.title, onclick: () => { document.body.classList.remove('side-open'); send({ type: 'openChat', id: chat.id }); } }, chat.title),
                sure === chat.id
                    ? el('button.icon.sure', { type: 'button', onclick: () => { sure = null; send({ type: 'deleteChat', id: chat.id }); }, onblur: () => { sure = null; drawChats(); } }, 'Delete?')
                    : el('button.icon', { type: 'button', title: 'Delete', 'aria-label': `Delete ${chat.title}`, onclick: () => { sure = chat.id; drawChats(); $('chats').querySelector('.sure')?.focus(); } }, icon('trash'))))
        ]));
        if (!state.groups.length) $('chats').append(el('div.empty', null, 'Your chats show up here, sorted by sketch.'));
    }

    function current() {
        return state.models.find(model => model.id === state.model?.id && model.engine === state.model?.engine);
    }

    function drawHeader() {
        const model = current();
        $('model-name').textContent = model ? model.name : state.engine === 'unknown' ? 'Looking for models' : 'No model';
        $('dot').className = model?.loaded ? 'on' : '';
        const { power } = state, own = model?.engine === 'ollama', memory = state.models.reduce((sum, one) => sum + (one.loaded?.sizeGB || 0), 0);
        $('power').hidden = !own;
        $('power').disabled = power === 'starting' || power === 'stopping';
        $('power').classList.toggle('on', power === 'on' || power === 'starting');
        $('power').title = power === 'on' ? `Stop the local AI${memory ? ` and free ${size(memory)} of memory` : ''}. Arduino IDE stays open.` : 'Start the local AI';
        $('power').setAttribute('aria-label', power === 'on' ? 'Stop the local AI' : 'Start the local AI');
        $('model-info').textContent = !model ? '' : own && power === 'starting' ? 'Starting' : own && power === 'stopping' ? 'Stopping' : own && power === 'off' ? 'Off, the memory is free. A question starts it.' : model.loaded ? `Loaded, ${size(model.loaded.sizeGB)} on the ${model.loaded.on}` : model.sizeGB ? `${size(model.sizeGB)}, loads with the first question` : model.server;
        $('picker').title = $('model-info').textContent;
    }

    function drawMenu() {
        const menu = $('menu');
        const usable = state.models.filter(model => model.chat), servers = [...new Set(usable.map(model => model.server))];
        const helpers = state.models.filter(model => model.engine === 'ollama' && model.suggest);
        const facts = model => [model.sizeGB && size(model.sizeGB), model.sees && 'sees pictures', model.fit && !model.fit.fits ? model.fit.text.toLowerCase() : model.loaded && 'loaded'].filter(Boolean).join(', ');
        const option = (model, chosen, pick) => el('button.option', { type: 'button', role: 'option', 'aria-selected': chosen, onclick: () => { close(); pick(); } },
            el('span', null, el('span.name', null, model.name), el('small', null, facts(model))), chosen && icon('check'));
        menu.replaceChildren(...[
            ...servers.flatMap(server => [
                el('h2', null, servers.length > 1 ? `Chat, from ${server}` : 'Chat'),
                ...usable.filter(model => model.server === server).map(model => option(model, model.id === state.model?.id && model.engine === state.model?.engine, () => send({ type: 'selectModel', id: model.id, engine: model.engine })))
            ]),
            state.models.length > 0 && el('h2', null, 'Suggestions while you type'),
            ...helpers.map(model => option(model, model.id === state.suggestModel, () => send({ type: 'useForSuggestions', id: model.id }))),
            state.models.length > 0 && !helpers.length && el('div.off', null, 'No model for them yet. A small one is enough.'),
            state.together && fitLine(state.together.level, state.together.text, state.together.usage),
            state.models.length > 0 && el('hr'),
            el('button.option', { type: 'button', onclick: () => { close(); send({ type: 'openSetup' }); } }, el('span', null, 'Get or remove models'))
        ].filter(Boolean));
    }

    function drawSettings() {
        const { settings } = state, model = current();
        const output = (text, id) => el('output', { id }, text);
        const creative = value => value < 0.25 ? 'Exact' : value < 0.7 ? 'Balanced' : 'Free';
        const contexts = [4096, 8192, 16384, 32768];
        const step = Math.max(0, contexts.findIndex(value => value >= settings.context));
        const words = value => `about ${Math.round(value * 0.75 / 500) / 2 * 1000} words`;
        $('settings').replaceChildren(
            el('div.setting', null, el('label', { htmlFor: 'temperature' }, 'Creativity', output(creative(settings.temperature), 'temperature-text')),
                el('input', { id: 'temperature', type: 'range', min: 0, max: 1, step: 0.1, value: settings.temperature,
                    oninput: event => { $('temperature-text').textContent = creative(Number(event.target.value)); }, onchange: event => send({ type: 'setting', name: 'temperature', value: Number(event.target.value) }) }),
                el('small', null, 'Lower is better for code.')),
            model?.engine !== 'ollama' ? '' : el('div.setting', null, el('label', { htmlFor: 'context' }, 'How much it remembers', output(words(contexts[step]), 'context-text')),
                el('input', { id: 'context', type: 'range', min: 0, max: contexts.length - 1, step: 1, value: step,
                    oninput: event => { $('context-text').textContent = words(contexts[event.target.value]); }, onchange: event => send({ type: 'setting', name: 'context', value: contexts[event.target.value] }) }),
                el('small', null, 'More needs more memory and makes the first answer slower.')),
            !model?.thinks ? '' : el('div.setting', null, el('label', null, 'Think before it answers', el('input', { type: 'checkbox', checked: settings.think, onchange: event => send({ type: 'setting', name: 'think', value: event.target.checked }) })),
                el('small', null, 'Slower, but better with hard questions.')),
            el('div.setting', null, el('label', null, 'Show it my sketch', el('input', { type: 'checkbox', checked: settings.sketch, onchange: event => send({ type: 'setting', name: 'sketch', value: event.target.checked }) })),
                el('small', null, 'Also the other tabs, the board and the functions of your libraries.')));
    }

    // ===== SETUP =====

    let search = null, asks = 0, more = false;
    const waitingFor = new Map();
    const webLink = (text, url) => el('a', { href: '#', title: url, onclick: event => { event.preventDefault(); send({ type: 'openLink', url }); } }, text);

    /** The search keeps its results while the rest of the page is drawn again */
    function searchPart() {
        search ??= searchBox({
            link: webLink,
            action: model => installButton(model),
            showAll: () => filter('known', false),
            ask: question => new Promise(resolve => { const ask = ++asks; waitingFor.set(ask, resolve); send({ type: 'searchModels', ask, ...question }); })
        });
        search.refresh();
        return search.node;
    }

    /** A filter counts for the recommendations and for the search */
    function filter(name, value) {
        send({ type: 'filter', name, value });
        search?.again();
    }

    function drawJob() {
        const place = $('job'), { job } = state.setup;
        if (!place) return;
        if (!job) { place.replaceChildren(); return; }
        const known = job.total > 0;
        const share = known ? Math.min(100, job.done / job.total * 100) : 0;
        const left = job.left ? (job.left < 60 ? 'less than a minute left' : `about ${Math.round(job.left / 60)} min left`) : '';
        const bar = el(`div.bar${known ? '' : '.open'}`, { role: 'progressbar', 'aria-label': job.title, 'aria-valuemin': 0, 'aria-valuemax': 100, ...(known && { 'aria-valuenow': Math.round(share) }) }, el('i'));
        if (known) bar.firstChild.style.width = `${share}%`;
        const old = place.querySelector('.bar i');
        if (old && known) { bar.firstChild.style.width = old.style.width; requestAnimationFrame(() => { bar.firstChild.style.width = `${share}%`; }); }
        place.replaceChildren(el('div.job', null, el('b', null, job.title), bar,
            el('div.row', null, el('span', null, [job.text + (known && job.total > 1e6 ? ` ${size(job.done / 1e9)} of ${size(job.total / 1e9)}` : ''), left].filter(Boolean).join(', ')), el('span.space'),
                el('button.button', { type: 'button', onclick: () => send({ type: 'stopJob' }) }, 'Stop'))));
    }

    const uses = model => model.looks ? 'Chat with pictures' : model.suggest && !state.setup.helper ? 'Chat and suggestions while you type' : 'Chat';
    const installed = id => state.models.find(model => model.id === id);

    function installButton(model, main) {
        if (installed(model.id)) {
            return el('button.button', { type: 'button', onclick: () => { send({ type: 'selectModel', id: model.id, engine: 'ollama' }); send({ type: 'closeSetup' }); } }, icon('check'), 'Installed, chat with it');
        }
        return el(`button.button${main ? '.primary' : ''}`, { type: 'button', onclick: () => state.setup.job ? toast('One at a time. Wait until the first one is done.') : send({ type: 'install', id: model.id }) }, icon('download'), 'Install');
    }

    function drawSetup() {
        const { setup, engine } = state;
        const box = el('div');
        const scroll = $('setup').scrollTop;
        if (state.models.some(model => model.chat) || state.groups.length) box.append(el('button.back', { type: 'button', onclick: () => send({ type: 'closeSetup' }) }, icon('back'), 'Back to the chat'));
        box.append(el('h1', null, 'Local AI on this PC'), el('p.soft', null, 'Free, no account, and your code stays here.'));
        if (!setup.hardware) { box.append(el('p.soft', null, 'Checking what your PC can run')); $('setup').replaceChildren(box); return; }
        box.append(el('div.pc', null, setup.parts.map(part => el('span.chip.small.plain', null, el('span', null, part)))));
        if (setup.oldDriver) box.append(el('p.soft', null, 'Your NVIDIA driver is too old for local AI, so the graphics card is not counted. Update the driver and open this page again.'));
        if (setup.note) box.append(el('div.note', { role: 'status' }, setup.note));
        if (setup.error) box.append(el('div.problem', { role: 'alert', style: 'margin-top:14px' }, icon('warning'), el('div', null, setup.error)));
        box.append(el('div', { id: 'job' }));

        box.append(filterRow(state.filters, filter));
        if (state.warning) box.append(el('div.problem', { style: 'margin-top:14px' }, icon('warning'), el('div', null, state.warning)));
        if (setup.picks.length) {
            box.append(el('h2', null, setup.picks.length > 1 ? `${setup.picks.length === 2 ? 'Two' : 'Three'} models that run safely here` : 'This model runs safely here'),
                el('p.soft', { 'aria-live': 'polite' }, setup.looking ? 'Looking on Hugging Face for the best ones for this PC' : setup.offline ? `${setup.offline} This is the built-in list.`
                    : setup.searched ? `The best of ${setup.searched} models on Hugging Face${setup.tested ? `, compared by the test scores of ${setup.tested} models` : ''}.` : ''));
            box.append(el(`div.cards${setup.looking ? '.waits' : ''}`, null, setup.picks.map(model => el(`div.card${model.best ? '.best' : ''}`, null,
                el('span.badge', null, role(model)), el('h3', null, model.url ? webLink(model.name, model.url) : model.name), el('p', null, model.about),
                el('ul', null, model.proof && el('li.proof', null, model.proof), el('li', null, [`${size(model.sizeGB)} download`, model.quant].filter(Boolean).join(', ')), el('li', null, uses(model)), model.license && el('li', null, model.license)),
                fitLine(model.level, model.text, model.usage), installButton(model, model.best)))),
                helperRow({
                    helper: setup.helper, on: state.withHelper, change: value => send({ type: 'filter', name: 'helper', value }),
                    installed: state.models.find(model => model.id === state.suggestModel)?.name, single: state.withHelper && setup.picks[0].suggest,
                    only: state.models.some(model => model.chat) && (() => send({ type: 'installHelper' }))
                }), legend());
            if (engine === 'missing') box.append(el('p.soft', { style: 'margin-top:10px' }, state.windows
                ? 'Ollama, the free program that runs the models, is installed along with it. It needs about 4 GB and no administrator rights.'
                : 'You also need Ollama, the free program that runs the models. Its download page opens when you click Install.'));
        } else if (setup.why === 'weak') {
            box.append(el('h2', null, 'Good enough for suggestions while you type, too weak for a good chat'),
                el('p', null, 'For questions and for fixing code, use Claude Code or another online AI.'),
                setup.helper && !state.models.some(model => model.id === state.suggestModel) ? el('div.card.beside', null, el('div', null, el('b', null, setup.helper.name), el('small', null, `Writes the suggestions while you type. ${size(setup.helper.sizeGB)} download.`)),
                    el('button.button.primary', { type: 'button', onclick: () => setup.job ? toast('One at a time. Wait until the first one is done.') : send({ type: 'installHelper' }) }, icon('download'), 'Install')) : '');
        } else if (!setup.why) {
            box.append(el('p', null, setup.looking ? 'Looking on Hugging Face' : 'No model with these filters fits this PC. Untick one of them.'));
        } else {
            box.append(el('h2', null, setup.why === 'disk' ? 'Not enough free space' : 'This PC cannot run local AI safely'),
                el('p', null, setup.why === 'disk'
                    ? 'A model needs a few gigabytes, and the disk has too little left. Free some space, then open this page again.'
                    : 'Even the smallest model would leave too little memory for Windows and Arduino IDE, and the PC could freeze.'),
                el('p', null, 'That is okay. The smart suggestion list, the pin checker, the themes and Claude Code work without it.'));
        }
        box.append(more ? searchPart() : el('p', { style: 'margin-top:14px' }, el('button.link', { type: 'button', onclick: () => { more = true; drawSetup(); $('search').querySelector('input').focus(); } }, 'Choose another model')));

        box.append(el('h2', null, 'Your own model'));
        if (setup.file) {
            const { file } = setup;
            const chat = el('input', { type: 'checkbox', checked: file.chat }), suggest = el('input', { type: 'checkbox', checked: file.suggest && !file.chat, disabled: !file.canSuggest });
            box.append(el('div.card', null, el('h3', null, file.name),
                el('ul', null, el('li', null, [size(file.sizeGB), file.size, file.quant].filter(Boolean).join(', ')),
                    file.plain && el('li', null, 'The file does not say that it can chat. It may give strange answers.')),
                fitLine(file.level, file.text, file.usage),
                el('div.checks', null, el('label', null, chat, 'Use for the chat'), el('label', { title: file.canSuggest ? '' : 'This model cannot complete code' }, suggest, 'Use for suggestions while you type')),
                !file.fits && !file.blocked && el('p.soft', null, 'You can still add it, but the PC may become slow or freeze.'),
                el('div.row', null, el('button.button.primary', { type: 'button', disabled: file.blocked, onclick: () => send({ type: 'addFile', chat: chat.checked, suggest: suggest.checked }) }, 'Add it'),
                    el('button.button', { type: 'button', onclick: () => send({ type: 'dropFile' }) }, 'Cancel'))));
        } else {
            box.append(el('p.soft', null, 'Have a .gguf file? Pick it and you see right away if your PC can run it. Ollama keeps its own copy, so it needs the space twice until you delete your file.'),
                el('button.button', { type: 'button', onclick: () => { if (inWindow) toast('Pick the file in the Arduino IDE window'); send({ type: 'pickFile' }); } }, icon('folder'), 'Pick a .gguf file'));
        }

        const own = state.models.filter(model => model.engine === 'ollama');
        if (own.length) {
            box.append(el('h2', null, 'On this PC'), el('table', null, el('tbody', null, own.map(model => el('tr', null,
                el('td', null, model.name, el('small', null, [size(model.sizeGB), model.id === state.model?.id && 'used for the chat', model.id === state.suggestModel && 'used for suggestions'].filter(Boolean).join(', '))),
                el('td', null,
                    model.suggest && model.id !== state.suggestModel ? el('button.button', { type: 'button', onclick: () => send({ type: 'useForSuggestions', id: model.id }) }, 'Use for suggestions') : '', ' ',
                    sure === model.id ? el('button.button', { type: 'button', onclick: () => { sure = null; send({ type: 'removeModel', id: model.id }); } }, 'Really remove?')
                        : el('button.button', { type: 'button', onclick: () => { sure = model.id; drawSetup(); } }, 'Remove')))))));
        }
        const elsewhere = [...new Set(state.models.filter(model => model.engine !== 'ollama').map(model => model.server))];
        box.append(el('p.soft', { style: 'margin-top:22px' }, elsewhere.length ? `${elsewhere.join(' and ')} is running too. Its models are in the list at the top.`
            : 'You use LM Studio? Start its server, and its models show up in the list at the top.'),
            el('h2', null, 'No thanks?'), el('p.soft', null, 'Then this tab goes away and nothing is started on this PC. Claude Code, the smart suggestion list, the pin checker and the themes work without it. You can bring it back in the File menu: AI.duino Local.'),
            el('button.button', { type: 'button', onclick: () => send({ type: 'noThanks' }) }, 'Do not use local AI'));
        const typing = document.activeElement;
        $('setup').replaceChildren(box);
        $('setup').scrollTop = scroll;
        if (search?.node.contains(typing)) typing.focus();
        drawJob();
    }

    // ===== ALL =====

    function draw() {
        const setup = state.view === 'setup';
        $('setup').hidden = !setup;
        $('chat').hidden = $('composer').hidden = setup;
        drawHeader();
        drawChats();
        if (setup) drawSetup(); else { drawChat(); drawPictures(); }
        drawSketch();
        if (open === 'menu') drawMenu();
        const button = $('send');
        button.replaceChildren(icon(state.busy ? 'stop' : 'send'));
        button.title = state.busy ? 'Stop' : 'Send (Enter)';
        button.setAttribute('aria-label', state.busy ? 'Stop' : 'Send');
    }

    const input = $('input');
    const grow = () => { input.style.height = 'auto'; input.style.height = `${input.scrollHeight}px`; };
    input.addEventListener('input', grow);
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); if (!state?.busy) submit(); }
    });
    function submit() {
        const text = input.value.trim();
        if (!text && !pictures.length) return;
        if (pictures.length && current()?.sees === false) { drawPictures(); return; }
        input.value = '';
        grow();
        send({ type: 'ask', text, ...(pictures.length && { pictures }) });
        pictures = [];
        drawPictures();
    }

    // ===== PICTURES =====

    const MAX_PICTURES = 3, LONG_SIDE = 1280;     // models make them smaller anyway
    let pictures = [];

    /** Small enough for the model, and without the place and time that phones put into photos */
    function shrink(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = reject;
            reader.onload = () => {
                const image = new Image();
                image.onerror = reject;
                image.onload = () => {
                    const scale = Math.min(1, LONG_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
                    const canvas = el('canvas', { width: Math.max(1, Math.round(image.naturalWidth * scale)), height: Math.max(1, Math.round(image.naturalHeight * scale)) });
                    const context = canvas.getContext('2d');
                    context.fillStyle = '#fff';
                    context.fillRect(0, 0, canvas.width, canvas.height);
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.88));
                };
                image.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function addPictures(files) {
        for (const file of [...files].filter(one => one.type.startsWith('image/'))) {
            if (pictures.length >= MAX_PICTURES) { toast(`${MAX_PICTURES} pictures at a time`, true); break; }
            try { pictures.push(await shrink(file)); } catch { toast('This picture cannot be opened.', true); }
        }
        drawPictures();
        input.focus();
    }

    function drawPictures() {
        const box = $('pictures'), blind = $('blind'), model = current();
        box.hidden = !pictures.length;
        box.replaceChildren(...pictures.map((url, i) => el('span.shot', null, el('img', { src: url, alt: `Picture ${i + 1}` }),
            el('button', { type: 'button', title: 'Remove', 'aria-label': `Remove picture ${i + 1}`, onclick: () => { pictures.splice(i, 1); drawPictures(); } }, icon('close')))));
        const cannot = pictures.length > 0 && model?.sees === false;
        blind.hidden = !cannot;
        if (!cannot) return;
        const other = state.models.filter(one => one.chat && one.sees).sort((a, b) => (b.fit?.fits !== false) - (a.fit?.fits !== false) || (b.sizeGB || 0) - (a.sizeGB || 0))[0];
        blind.replaceChildren(`${model.name} cannot see pictures. `, other
            ? el('button.link', { type: 'button', onclick: () => send({ type: 'selectModel', id: other.id, engine: other.engine }) }, `Use ${other.name}`)
            : el('button.link', { type: 'button', onclick: () => send({ type: 'openSetup', pictures: true }) }, 'Get one that can'));
    }

    $('add-picture').addEventListener('click', () => $('picture-file').click());
    $('picture-file').addEventListener('change', event => { addPictures([...event.target.files]); event.target.value = ''; });
    document.addEventListener('paste', event => {
        const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/'));
        if (files.length && state?.view === 'chat') { event.preventDefault(); addPictures(files); }
    });
    for (const kind of ['dragenter', 'dragover']) document.addEventListener(kind, event => {
        if (![...(event.dataTransfer?.items || [])].some(item => item.kind === 'file')) return;
        event.preventDefault();
        document.body.classList.add('drop');
    });
    document.addEventListener('dragleave', event => { if (!event.relatedTarget) document.body.classList.remove('drop'); });
    document.addEventListener('drop', event => {
        document.body.classList.remove('drop');
        if (!event.dataTransfer?.files.length) return;
        event.preventDefault();
        if (state?.view === 'chat') addPictures([...event.dataTransfer.files]);
    });
    $('composer').addEventListener('submit', event => { event.preventDefault(); if (state?.busy) send({ type: 'stop' }); else submit(); });
    $('sketch').addEventListener('click', () => send({ type: 'setting', name: 'sketch', value: !state.settings.sketch }));
    for (const id of ['new', 'new-small']) $(id).addEventListener('click', () => { document.body.classList.remove('side-open'); send({ type: 'newChat' }); input.focus(); });
    $('manage').addEventListener('click', () => { document.body.classList.remove('side-open'); send({ type: 'openSetup' }); });
    $('toggle-side').addEventListener('click', () => document.body.classList.toggle('side-open'));
    $('shade').addEventListener('click', () => document.body.classList.remove('side-open'));
    $('picker').addEventListener('click', () => show('menu'));
    $('open-settings').addEventListener('click', () => show('settings'));
    $('popout').addEventListener('click', () => send({ type: 'openWindow' }));
    $('power').addEventListener('click', () => send({ type: 'power', on: state.power !== 'on' }));
    document.addEventListener('mousedown', event => { if (open && !event.target.closest('.popup, #picker, #open-settings')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { close(); document.body.classList.remove('side-open'); } });
    for (const svg of document.querySelectorAll('svg[data-icon]')) svg.replaceWith(icon(svg.dataset.icon));
})();
