(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('last-call', layer, build); let photo = null;
    /** Where the whole picture lies. The room, the glass and its light hang on it. */
    const picture = m => { const w = Math.max(m.w, m.h * 16 / 9), h = w * 9 / 16; return { x: m.x + m.w - w, y: m.y + (m.h - h) * .31, w, h }; };
    const put = (node, x, y, w, h) => Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    part('art', tools => { photo = tools.photo({ x: 1, y: .31 }); tools.onDispose(() => { photo = null; }); });

    part('frame', tools => {
        const world = tools.layerNode('lc-world', { under: true, z: -4, html: '<i></i>'.repeat(9) }), lines = tools.layerNode('lc-lines', { z: 12, html: '<i></i><i></i><i></i><i></i><b></b>' }), spill = tools.layerNode('lc-spill', { z: 12, html: '<i></i>' }), glow = tools.layerNode('lc-glow', { z: 12, html: '<i></i>' }), run = lines.querySelector('b'), light = glow.firstElementChild;
        tools.onPlaces(places => {
            ['side', 'main', 'bottom', 'right'].forEach((name, i) => { const r = places[name], node = lines.children[i]; node.style.display = r ? '' : 'none'; if (r) put(node, r.x, r.y - 1, r.w, 1); }); const m = places.main, b = places.bottom; run.style.display = b ? '' : 'none'; if (b) put(run, b.x, b.y - 1.5, b.w, 2); spill.style.display = glow.style.display = m ? '' : 'none'; if (!m) return;
            const p = picture(m), w = p.w * 1.2347, h = w * 1005 / 1920, X = p.x - .2170 * p.w, Y = p.y - .0129 * p.w, k = w / 1920;
            world.querySelectorAll('i').forEach((node, i) => { const c = i % 3 - 1, r = (i / 3 | 0) - 1; put(node, X + c * w, Y + r * h, w + .5, h + .5); node.style.transform = `scale(${c ? -1 : 1}, ${r > 0 ? -1 : 1})`; node.style.backgroundSize = r < 0 ? '100% 40000%' : '100% 100%'; }); put(spill.firstElementChild, X, Y, w, h); put(light, X + 1270 * k, Y + 560 * k, 370 * k, 350 * k);
        });
        // The line is the progress, the word above the messages says what it is. Without a percentage there is no number.
        const root = tools.root, says = (word, more = '') => { root.classList.toggle('lc-says', !!word); if (word) { root.style.setProperty('--lc-word', JSON.stringify(word)); root.style.setProperty('--lc-more', JSON.stringify(more)); } }; let turn = 0;
        const much = p => { lines.style.setProperty('--p', p); root.style.setProperty('--lc-p', p); }, shine = p => { light.style.opacity = Math.max(0, Math.min(1, (p - .66) * 6.5)); };
        tools.onBusy(({ phase, progress, kind }) => {
            const send = kind === 'upload';
            if (phase === 'running') { const known = progress !== null && progress !== undefined; if (!lines.classList.contains('busy') || lines.classList.contains('bad')) { lines.classList.remove('bad', 'blind'); much(0); void lines.offsetWidth; lines.classList.add('busy'); turn++; } lines.classList.toggle('blind', !known); much(known ? progress : .9); shine(known ? progress : 0); says(send ? 'Uploading' : 'Compiling', known ? `${Math.round(progress * 100)} %` : ''); }
            if (phase === 'success') { const mine = ++turn; lines.classList.remove('blind'); much(1); shine(1); says(send ? 'Uploaded' : 'Compiled'); tools.after(900, () => { if (mine === turn) lines.classList.remove('busy'); }); tools.after(2600, () => { if (mine === turn) { shine(0); says(''); } }); }
            if (phase === 'failure') { turn++; lines.classList.add('bad'); shine(0); says('Stopped'); }
        });
        tools.on(window, 'keydown', event => { if (lines.classList.contains('bad') && event.target.closest?.('#theia-main-content-panel .monaco-editor')) { lines.classList.remove('bad', 'busy'); says(''); } }, true);
        // As soon as a message reaches the lit part of the table, the strip behind the text gets dark
        tools.every(700, () => { const b = document.querySelector('#theia-bottom-content-panel')?.getBoundingClientRect(); if (!b) return; root.classList.toggle('lc-long', [...document.querySelectorAll('#theia-bottom-content-panel .view-line > span')].some(one => one.getBoundingClientRect().right > b.x + b.width * .425)); });
        tools.onDispose(() => { root.classList.remove('lc-says', 'lc-long'); for (const name of ['--lc-word', '--lc-more', '--lc-p']) root.style.removeProperty(name); });
    });
    part('ambient', () => { photo?.over('<div id="ai-lc-light"></div>'); });
    part('upload', () => { });
    part('sounds', tools => { tools.onBusy(({ phase }) => { if (phase === 'success') { for (const [p, d] of [[2637, 0], [3520, .05], [2093, .11]]) tools.tone(p, .35, .018, 'sine', d); } if (phase === 'failure') tools.noise(.02, .2, 1800); }); });
    part('extras', tools => { tools.splash('lc-hello', 2000, '<b>Last Call</b>'); });
})();
