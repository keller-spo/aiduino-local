(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('winter-recital', layer, build); let photo = null;
    part('art', tools => { photo = tools.photo({ x: .5, y: .09 }); tools.onDispose(() => { photo = null; }); });

    part('frame', tools => {
        const names = ['side', 'right', 'bottom', 'main'], cells = names.map(name => `<div class="${name}"></div>`).join(''), ground = tools.layerNode('wr-ground', { under: true, z: -4, html: '<i></i>'.repeat(4) }), frame = tools.layerNode('wr-frame', { z: 12, html: cells });
        const garland = tools.layerNode('wr-garland', { z: 13, html: `<div>${Array.from({ length: 54 }, (_, i) => `<i style="left:${1.6 + i * 1.812}%;top:${(34 + 9 * Math.sin(i * 1.9) + 8 * Math.sin(i * .7)).toFixed(1)}px"></i>`).join('')}</div>` }).firstElementChild, lamps = [...garland.children], keys = tools.layerNode('wr-keys', { z: 12, html: '<div></div>' }).firstElementChild; let count = 0;
        const put = (node, r, more) => { node.style.display = r ? '' : 'none'; if (r) Object.assign(node.style, { left: `${r.x - more}px`, top: `${r.y - more}px`, width: `${r.w + 2 * more}px`, height: `${r.h + 2 * more}px` }); };
        tools.onPlaces(places => {
            names.forEach((name, i) => { put(frame.children[i], places[name], 8); put(ground.children[i], places[name], 9); }); const m = places.main, b = places.bottom; garland.style.display = m ? '' : 'none'; keys.style.display = m && b ? '' : 'none'; if (!m) return;
            Object.assign(garland.style, { left: `${m.x - 22}px`, top: `${m.y - 47}px`, width: `${m.w + 44}px` }); if (!b) return; Object.assign(keys.style, { left: `${m.x}px`, width: `${m.w}px`, top: `${m.y + m.h + (b.y - m.y - m.h) / 2 - 12}px` });
            const n = Math.ceil(m.w / 15.15); if (n === count) return; count = n; let all = ''; for (let i = 0; i < n; i++) { all += `<i style="left:${(i * 15.15).toFixed(2)}px"></i>`; if (i % 7 !== 2 && i % 7 !== 6) all += `<i class="b" style="left:${(i * 15.15 + 10.6).toFixed(2)}px"></i>`; } keys.innerHTML = all;
        });
        // Each letter is one key
        tools.on(window, 'keydown', event => { if (event.ctrlKey || event.metaKey || event.altKey || !event.target.closest?.('.monaco-editor') || !(event.key.length === 1 || ['Enter', 'Backspace', 'Tab'].includes(event.key))) return; const key = keys.children[(event.key.charCodeAt(0) * 37) % (keys.children.length || 1)]; if (!key) return; key.classList.add('d'); tools.after(260, () => key.classList.remove('d')); }, true);
        // The lamps are the true progress. After success they stay on for a moment.
        const light = p => lamps.forEach((lamp, i) => lamp.classList.toggle('l', i < p * lamps.length)); tools.onBusy(({ phase, progress }) => light(phase === 'running' ? progress ?? 0 : phase === 'success' ? 1 : 0));
    });

    part('ambient', tools => {
        if (!photo) return; for (const [x, y, w, h, late] of [[57.7, 10.2, 24.1, 33.9, 0], [41.4, 40, 17.8, 28.2, 3.4], [96, 39, 17.8, 28.2, 2.1]]) photo.over(`<div class="wr-light" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;animation-delay:-${late}s"></div>`);
        if (tools.calm || tools.light) return; const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); canvas.id = 'ai-wr-snow'; let W = 1, H = 1; photo.over('', size => { W = canvas.width = Math.round(size.w); H = canvas.height = Math.round(size.h); }).append(canvas);
        const flakes = Array.from({ length: 150 }, () => ({ x: .44 + Math.random() * .53, y: Math.random() * .52, r: .7 + Math.random() ** 3 * 2, v: 9 + Math.random() * 13, p: Math.random() * 7 })); let time = 0;
        tools.every(40, () => { time += .04; const k = W / 1576; g.clearRect(0, 0, W, H); g.fillStyle = '#f0c8a4'; for (const f of flakes) { f.y += f.v * .04 * (.6 + f.r * .5) / 886; f.x -= .2 / 1576; if (f.y > .5) { f.y = .045; f.x = .455 + Math.random() * .52; } g.globalAlpha = Math.min(1, .35 + f.r * .2); g.beginPath(); g.arc(f.x * W + Math.sin(time / 1.8 + f.p) * 5 * k, f.y * H, f.r * k, 0, 7); g.fill(); } });
    });

    part('upload', tools => {
        const off = photo?.over('<div id="ai-wr-off"></div>').firstElementChild; let sending = false;
        tools.onBusy(({ phase, kind, progress }) => { if (!off) return; const what = kind ?? tools.busy.kind ?? tools.busy.what; if (phase === 'running') { if (what === 'upload' && !sending) { sending = true; off.classList.add('on'); } if (sending) off.style.setProperty('--p', progress ?? 0); } else { sending = false; if (phase === 'success') off.style.setProperty('--p', 1.09); off.classList.remove('on'); } });
        tools.job('wr-job', { verify: 'Lighting the garland', upload: 'Lighting the tree', good: ['The sketch is fine', 'The star is lit'], bad: 'It went dark' }, '<b data-name></b><i></i>', ({ phase, progress }, box) => { if (phase !== 'idle') box.querySelector('i').textContent = phase === 'failure' ? 'Output says why' : phase === 'success' ? 'Done' : progress === null || progress === undefined ? 'Working on it' : `${Math.round(progress * 100)} %`; });
    });
    part('sounds', tools => { const notes = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880], piano = (p, v, d = 0) => { tools.tone(p, .9, v, 'triangle', d); tools.tone(p * 2, .4, v * .3, 'sine', d); }; tools.on(window, 'keydown', event => { if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.target.closest?.('.monaco-editor')) piano(notes[event.key.charCodeAt(0) % notes.length], .010); }, true); tools.onBusy(({ phase }) => { if (phase === 'success') [262, 330, 392, 523].forEach((p, i) => piano(p, .028, i * .05)); }); });
    part('extras', tools => { tools.splash('wr-hello', 2000, '<b>Winter Recital</b>'); });
})();
