(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('garnet-blossom', layer, build); let photo = null, moved = new Set();
    const put = (node, box) => { node.style.display = box ? '' : 'none'; if (box) { const [x, y, w, h] = box; node.style.left = `${x}px`; node.style.top = `${y}px`; if (w !== undefined) { node.style.width = `${w}px`; node.style.height = `${h}px`; } } };
    const tabs = () => document.querySelector('#theia-main-content-panel > .p-TabBar')?.getBoundingClientRect();
    /** Where the whole picture lies in the window. Everything outside the editor hangs on it, so that the branches stay joined. */
    const picture = m => { const w = Math.max(m.w, m.h * 16 / 9), h = w * 9 / 16; return { x: m.x + m.w - w, y: m.y + (m.h - h) * .43, w, h }; };

    part('art', tools => {
        photo = tools.photo({ x: 1, y: .43 }); tools.onDispose(() => { photo = null; });
        tools.onPlaces(({ main: m }) => { if (!m) return; photo.picture.style.setProperty('--gb-tabs', `${Math.round(tabs()?.height || 0)}px`); photo.picture.classList.toggle('arch', m.w > 760 && m.h > 440); });
    });

    part('frame', tools => {
        const world = tools.layerNode('gb-world', { under: true, z: -4, html: '<i></i>'.repeat(9) }), over = tools.layerNode('gb-over', { z: 12, html: '<div class="up"><i></i></div><div class="down"><i></i></div><div class="twig"></div>' });
        const wire = tools.layerNode('gb-wire', { z: 12, html: '<div class="rim"></div><div class="side"></div><div class="right"></div><div class="bottom"></div><div class="main"></div><div class="ct"></div><div class="cb"></div><div class="divider"></div><div class="crest"><b></b><span></span></div><div class="lit"></div><div class="litcrest"></div>' }), $ = name => wire.querySelector(`.${name}`);
        const names = () => { const [name, board] = [wire.querySelector('b'), wire.querySelector('span')], label = document.querySelector('.arduino-boards-toolbar-item--label')?.textContent.trim(); const a = document.title.split(' | ')[0].trim(), b = !label || /^select/i.test(label) ? 'No board selected' : label; if (name.textContent !== a) name.textContent = a; if (board.textContent !== b) board.textContent = b; };
        let last = null; const place = places => {
            last = places; const m = places.main, at = r => r && [r.x - 7, r.y - 7, r.w + 14, r.h + 14]; for (const name of ['side', 'right', 'bottom', 'main']) put($(name), at(places[name])); put($('lit'), at(m)); names(); if (!m) { for (const name of ['ct', 'cb', 'divider', 'crest', 'litcrest']) put($(name), null); return; }
            const bar = Math.round(tabs()?.height || 34), wide = m.w > 760 && m.h > 440, end = m.x + m.w; put($('ct'), wide && [end - 235, m.y + bar - 1]); put($('cb'), wide && [end - 235, m.y + m.h - 189]); put($('divider'), places.bottom && m.w > 700 && [m.x + 222, m.y + m.h + (places.bottom.y - m.y - m.h) / 2 - 11]);
            // The arch needs room between the board and the buttons on the right
            const x = m.x + m.w / 2 - 330, board = document.querySelector('.arduino-boards-toolbar-item-container')?.getBoundingClientRect(), right = document.querySelector('#right-arduino-toolbar')?.getBoundingClientRect(), arch = m.y > 90 && x + 60 > (board?.right ?? 0) && x + 600 < (right?.x ?? innerWidth); put($('crest'), arch && [x, m.y - 97]); put($('litcrest'), arch && [x, m.y - 97]);
            // Green glass: the same picture, mirrored where it ends
            const p = picture(m), w = p.w * 1.2347, h = w * 1005 / 1920, X = p.x - .2170 * p.w, Y = p.y + .0028 * p.w; world.querySelectorAll('i').forEach((node, i) => { const c = i % 3 - 1, r = (i / 3 | 0) - 1; put(node, [X + c * w, Y + r * h, w + .5, h + .5]); node.style.transform = `scale(${c ? -1 : 1}, ${r ? -1 : 1})`; });
            // What grows over the brass above and below the editor. It keeps clear of the tabs and of the small buttons on the right.
            const tab = [...document.querySelectorAll('#theia-main-content-panel > .p-TabBar .p-TabBar-tab')].reduce((x, one) => Math.max(x, one.getBoundingClientRect().right), m.x), up = over.querySelector('.up'), down = over.querySelector('.down'), start = Math.max(m.x, Math.min(tab + 24, end)); const low = m.y + m.h;
            put(up, [start, m.y - 40, end - start, bar + 40]); put(up.firstElementChild, [p.x - start, p.y - m.y + 40, p.w, p.h]); up.style.mask = `linear-gradient(transparent, #000 ${36}px), linear-gradient(90deg, transparent, #000 60px calc(100% - 96px), transparent calc(100% - 52px))`; up.style.maskComposite = 'intersect';
            put(down, [m.x, low - 3, m.w, 78]); put(down.firstElementChild, [p.x - m.x, p.y - low + 3, p.w, p.h]); down.style.mask = `linear-gradient(#000 14px, transparent), radial-gradient(74px 24px at calc(100% - 62px) ${places.bottom ? places.bottom.y - low + 19 : 200}px, transparent 70%, #000)`; down.style.maskComposite = 'intersect';
            const s = places.side, twig = over.querySelector('.twig'); put(twig, s && s.w > 200 && [s.x + 36, s.y + s.h - 398]); if (s) twig.style.clipPath = `polygon(${s.w - 36}px 0, 100% 0, 100% 100%, 0 100%, 0 398px, ${s.w - 36}px 398px)`;
        };
        tools.onPlaces(place); tools.every(1200, () => last && place(last)); const title = document.querySelector('title'); if (title) tools.watch(title, { childList: true, characterData: true, subtree: true }, names);
        tools.onBusy(({ phase, progress }) => { if (phase === 'running') wire.style.setProperty('--p', progress ?? 0); if (phase === 'success') wire.style.setProperty('--p', 1); });
    });

    part('ambient', tools => {
        if (!photo) return; photo.over('<div id="ai-gb-light"></div>'); if (tools.calm || tools.light) return;
        // A loose petal now and then, always beside the code
        const falling = new Set(); let turn = null; const fall = (delay = 0) => { const node = document.createElement('div'), size = 26 + Math.random() * 18; node.className = `gb-petal ${'abcd'[Math.random() * 4 | 0]}`; Object.assign(node.style, { width: `${size}px`, height: `${size}px`, transform: 'translateY(-99px)' }); photo.picture.append(node); falling.add({ node, x: .58 + Math.random() * .36, time: 15 + Math.random() * 7, way: Math.random() * 6, t: -delay });
            if (!turn?.going) turn = tools.loop(step => { const W = photo.picture.clientWidth, H = photo.picture.clientHeight; for (const p of falling) { p.t += step; const q = p.t / p.time; if (q >= 1) { p.node.remove(); falling.delete(p); continue; } if (q < 0) continue; const sway = Math.sin(q * 9 + p.way); p.node.style.transform = `translate(${(p.x - q * .10) * W + sway * 46}px, ${-50 + q * (H + 90) + Math.cos(q * 18 + p.way) * 8}px) rotate(${p.way * 57 + q * 200 + sway * 34}deg) scaleX(${.45 + .55 * Math.abs(Math.cos(q * 7 + p.way))})`; } return falling.size > 0; }); };
        tools.onDispose(() => { for (const p of falling) p.node.remove(); falling.clear(); }); tools.after(5000, () => fall()); tools.every(38000, () => { if (!tools.root.classList.contains('ai-away')) fall(); }); tools.onBusy(({ phase }) => { if (phase === 'success') for (let i = 0; i < 7; i++) fall(i * .42); });
    });

    part('upload', tools => {
        const bud = `<s>${[0, 1, 2, 3].map(k => `<span style="background-position: ${k * 33.3333}% 0"></span>`).join('')}</s>`; let much = 0;
        tools.job('gb-job', { verify: 'Compiling', upload: 'Uploading', good: ['In full bloom', 'In full bloom'], bad: 'Stopped' }, `<b data-name></b><i data-state></i><div>${bud.repeat(5)}</div>`, ({ phase, progress }, box) => { much = phase === 'success' ? 1 : phase === 'running' ? progress ?? 0 : much; box.querySelectorAll('s').forEach((one, i) => { const k = Math.max(0, Math.min(3, Math.floor((much * 5 - i) * 3.999))); [...one.children].forEach((stage, j) => stage.classList.toggle('in', j === k)); }); });
    });
    part('sounds', tools => { const glass = (p, v, d = 0) => { tools.tone(p, 1.2, v, 'sine', d); tools.tone(p * 2.76, .4, v * .3, 'sine', d); }; tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) glass(2093, .012); }, true); tools.onBusy(busy => { if (busy.phase === 'success') glass(1318, .035); if (busy.phase === 'failure') { tools.tone(140, .25, .05, 'triangle'); tools.noise(.05, .1, 300); } }); });
    part('extras', tools => { tools.splash('gb-hello', 2000, '<b>Garnet Blossom</b>'); });
})();
