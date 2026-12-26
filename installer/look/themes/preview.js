/* AI.duino Plus - Fills the small preview and plays a little scene in it while the mouse is on its card (Apache License 2.0) */
(() => {
    'use strict';
    const themes = window.AIduinoThemes, $ = selector => document.querySelector(selector), sheet = $('#aiduino-look'), ORIGINAL = { colors: { text: '#4e5b61', dim: '#5f6d73', lines: '#7f8c8d', line: '#dae3e3', editor: '#ffffff', frame: '#ecf1f1', panel: '#ffffff', raised: '#d5ecec', popup: '#ffffff', input: '#ffffff', terminal: '#000000', terminalText: '#ffffff', accent: '#008184', accentHover: '#005c5f', onAccent: '#ffffff', selection: '#7fcbcd66', caret: '#434f54', error: '#c4262e', warning: '#8a5a00', ok: '#1c7a3a', status: '#4e5b61' }, syntax: { text: '#434f54', comment: '#95a5a6', keyword: '#728e00', type: '#00979d', call: '#d35400', string: '#005c5f', number: '#005c5f', macro: '#728e00', name: '#434f54', mark: '#434f54' } }, CODE = [
        [['macro', '#include '], ['string', '<Servo.h>']], [], [['comment', '// blink, then wave']], [['type', 'const int '], ['name', 'LED '], ['mark', '= '], ['number', '13'], ['mark', ';']], [], [['type', 'void '], ['call', 'setup'], ['mark', '() {']],
        [['text', '  '], ['call', 'pinMode'], ['mark', '('], ['name', 'LED'], ['mark', ', '], ['name', 'OUTPUT'], ['mark', ');']], [['mark', '}']], [], [['type', 'void '], ['call', 'loop'], ['mark', '() {']],
        [['text', '  '], ['call', 'digitalWrite'], ['mark', '('], ['name', 'LED'], ['mark', ', '], ['name', 'HIGH'], ['mark', ');']], [['text', '  '], ['call', 'delay'], ['mark', '('], ['number', '250'], ['mark', ');']], [['mark', '}']]];
    let row = 20, step = 8;
    const ide = {
        colours(ui, syntax) {
            const look = themes.theme(ui) ?? { type: 'light', ...ORIGINAL }, code = themes.theme(syntax) ?? look; document.body.className = look.type === 'light' ? 'theia-light vs' : 'theia-dark vs-dark'; document.documentElement.classList.toggle('original', !themes.theme(ui)); sheet.disabled = !themes.theme(ui);
            for (const [name, value] of Object.entries(window.AIduinoColours.window(look))) if (value) document.body.style.setProperty(`--theia-${name.replace(/\./g, '-')}`, value);
            for (const [name, value] of Object.entries(code.syntax)) document.body.style.setProperty(`--c-${name}`, value.split(' ')[0]);
        },
        async editor(ids) {
            const theme = themes.theme(ids.font), font = theme?.fonts?.code, size = Math.round(14 * (font?.size ?? 1) * 2) / 2; row = Math.round(size * (font?.line ?? 1.4)); const root = document.body.style;
            root.setProperty('--size', `${size}px`); root.setProperty('--row', `${row}px`); root.setProperty('--font', font ? `"${font.family}", monospace` : 'Consolas, Menlo, monospace'); if (font) await document.fonts.load(`16px "${font.family}"`).catch(() => { });
            const caret = $('.cursor'), block = themes.theme(ids.caret)?.caret?.cursorStyle === 'block', probe = document.createElement('span'); probe.textContent = '0000000000'; probe.style.cssText = 'position:absolute;visibility:hidden'; $('.view-lines').append(probe); step = probe.getBoundingClientRect().width / 10; probe.remove(); if (block) caret.style.width = `${step}px`; draw();
        }, measure() { }
    };
    function draw(line = 6, column = 21, extra = '', list = false) {
        const lines = $('#theia-main-content-panel .view-lines'), margin = $('.margin-view-overlays'), over = $('.view-overlays'), caret = $('.cursor'), menu = $('.suggest-widget'); lines.innerHTML = margin.innerHTML = '';
        CODE.forEach((parts, i) => { const node = document.createElement('div'); node.className = 'view-line'; for (const [kind, text] of parts) { const span = document.createElement('span'); span.textContent = text; span.style.color = `var(--c-${kind}, var(--c-text))`; node.append(span); } if (i === line && extra) node.append(extra); lines.append(node); const n = document.createElement('div'); n.className = `line-numbers${i === line ? ' active-line-number' : ''}`; n.textContent = i + 1; n.style.top = `${i * row}px`; margin.append(n); });
        over.innerHTML = `<div class="current-line" style="top:${line * row}px"></div>${extra ? '' : `<div class="selected-text" style="top:${3 * row}px;left:${10 * step}px;width:${8 * step}px"></div>`}`; const mark = document.createElement('div'); mark.className = 'current-line-margin'; mark.style.top = `${line * row}px`; margin.prepend(mark);
        caret.style.top = `${line * row}px`; caret.style.left = `${(column + extra.length) * step}px`; menu.classList.toggle('show', list); menu.style.left = `${58 + column * step}px`; menu.style.top = `${(line + 1) * row + 3}px`;
        $('.monaco-list').innerHTML = [['Ser', 'ial'], ['ser', 'vo_t'], ['Ser', 'vo'], ['SER', 'IAL_8N1']].map(([a, b], i) => `<div class="monaco-list-row${i ? '' : ' focused'}"><span class="label-name"><span class="monaco-highlighted-label"><span class="highlight">${a}</span>${b}</span></span></div>`).join('');
    }
    // The scene: some letters, the list, an upload
    let playing = 0;
    async function scene() {
        const mine = ++playing, wait = time => new Promise(resolve => setTimeout(resolve, time)), go = () => mine === playing;
        while (go()) {
            for (const letters of ['s', 'se', 'ser']) { draw(8, 2, letters, letters.length === 3); await wait(190); if (!go()) return; }
            await wait(1300); if (!go()) break; draw(); await wait(500); if (!go()) break; await window.AIduinoStage.busy.play(true, 'upload', 1900); await wait(3600);
        }
    }
    const leave = () => { playing++; draw(); if (window.AIduinoStage.busy.phase !== 'running') window.AIduinoStage.busy.set('idle', null); };
    addEventListener('message', async event => { const { mix, play } = event.data ?? {}; if (mix) await themes.show(mix); if (play === true) scene(); if (play === false) leave(); });
    themes.preview = true; themes.connect(ide).then(() => { const id = decodeURIComponent(location.hash.slice(1)); return id && id !== 'original' ? themes.show({ base: id, layers: {}, art: {} }) : null; }).then(() => { draw(); window.AIduinoStage.code($('#theia-main-content-panel > .theia-editor'), 330); document.documentElement.classList.add('ready'); parent.postMessage({ aiduinoPreview: location.hash.slice(1) }, '*'); }).catch(error => console.error('[AI.duino] Preview:', error));
})();
