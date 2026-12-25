(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('under-construction', layer, build);
    part('art', tools => {
        tools.picture(); });
    part('frame', tools => {
        tools.paint('uc-tables', { under: true }, (g, places) => {
            const small = innerHeight <= 820, b = small ? 6 : 8; for (const name of ['side', 'main', 'right', 'bottom']) { const p = places[name]; if (!p) continue; const x = Math.round(p.x) - b, y = Math.round(p.y) - b, w = Math.round(p.w) + 2 * b, h = Math.round(p.h) + 2 * b, half = b / 2;
                const ring = (i, t, a, c) => { g.fillStyle = a; g.fillRect(x + i, y + i, w - 2 * i, t); g.fillRect(x + i, y + i, t, h - 2 * i); g.fillStyle = c; g.beginPath(); g.moveTo(x + i, y + h - i); g.lineTo(x + w - i, y + h - i); g.lineTo(x + w - i, y + i); g.lineTo(x + w - i - t, y + i + t); g.lineTo(x + w - i - t, y + h - i - t); g.lineTo(x + i + t, y + h - i - t); g.fill(); }; ring(0, half, '#e8e8e8', '#707070'); ring(half, half, '#707070', '#e8e8e8');
                if (name === 'bottom') { g.save(); g.beginPath(); g.rect(x, y - 9, w, 8); g.clip(); for (let X = x - 20; X < x + w + 20; X += 22) { g.fillStyle = '#ffd000'; g.fillRect(X, y - 9, 22, 8); g.fillStyle = '#111'; g.beginPath(); g.moveTo(X, y - 1); g.lineTo(X + 8, y - 9); g.lineTo(X + 19, y - 9); g.lineTo(X + 11, y - 1); g.fill(); } g.restore(); } }
        });
        let visits = 1; try { visits = (+localStorage.getItem('aiduino.themes.visits') || 0) + (window.AIduinoThemes?.trying || window.AIduinoVisited ? 0 : 1); window.AIduinoVisited = true; localStorage.setItem('aiduino.themes.visits', visits); } catch { /* fine */ }
        const foot = tools.layerNode('uc-foot', { z: 14, html: `<span>Visitor</span><s>${String(visits).padStart(6, '0').split('').map(d => `<u>${d}</u>`).join('')}</s><button data-to="-1">&lt;prev</button><button data-to="1">next&gt;</button>` }); foot.removeAttribute('aria-hidden');
        for (const one of foot.querySelectorAll('button')) tools.on(one, 'click', () => { const all = [...document.querySelectorAll('#theia-main-content-panel .p-TabBar-tab')], now = all.findIndex(tab => tab.classList.contains('p-mod-current')), next = all[(now + +one.dataset.to + all.length) % all.length], r = next?.getBoundingClientRect(); if (r) for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) next.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: r.x + 8, clientY: r.y + 8 })); });
        const title = tools.layerNode('uc-title', { z: 13, html: '<b>~*~ Welcome to my Sketch ~*~</b><i></i><p><span>Thanks for stopping by!!! This page is ALWAYS under construction. Blink an LED, sign the guestbook, and check back soon for more cool stuff...</span></p>' });
        tools.onPlaces(() => { const left = tools.rect('#left-arduino-toolbar'), right = tools.rect('#right-arduino-toolbar'), x = (left ? left.x + left.w : 380) + 30, w = (right ? right.x : innerWidth - 200) - 30 - x, small = innerHeight <= 820; title.style.cssText = `inset:auto;left:${x}px;top:${small ? 4 : 8}px;width:${Math.max(0, w)}px;display:${w < 330 ? 'none' : 'block'}`; });
        if (tools.calm) title.querySelectorAll('b,span').forEach(one => { one.style.animation = 'none'; });
    });
    part('upload', tools => { tools.job('uc-job', { verify: 'Checking my HTML... I mean C++', upload: 'Uploading via 56k modem', good: ['It is VALID!!!', 'My board is ONLINE!!!'], bad: '404 - Sketch not working' }, '<b data-name></b> <span data-state></span><p><u></u><i></i></p>'); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab, #ai-uc-foot button')) tools.tone(988, .05, .06, 'square'); }, true); const tune = notes => notes.forEach(([p, d], i) => tools.tone(p, d, .05, 'square', i * .13)); tools.onBusy(busy => { if (busy.phase === 'success') tune([[523, .1], [523, .1], [784, .1], [659, .1], [1047, .3]]); if (busy.phase === 'failure') tune([[392, .1], [370, .1], [349, .3]]); }); });
    part('extras', tools => { tools.splash('uc-hello', 1400, '<b>Loading images...</b>'); });
})();
