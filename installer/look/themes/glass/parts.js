/* Clearlight - the parts that move or are calculated. See theme.js for the idea. */
(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('glass', layer, build);

    part('art', tools => {
        // Where the code stands
        tools.page((g, m) => { const f = y => 74 - y / m.h * 80, edge = m.line(f), page = m.shape(f), out = new Path2D(); out.rect(m.x, m.y, m.w, m.h); out.addPath(page); g.save(); g.clip(out, 'evenodd'); g.shadowColor = '#063a4490'; g.shadowBlur = 30; g.shadowOffsetX = 10; g.fillStyle = '#fff'; g.fill(page); g.restore(); g.save(); g.translate(15, 0); m.trace(edge, [[30, '#ffffff40'], [1.500, '#ffffffc0', 15]]); g.restore(); m.fill(page); g.save(); g.clip(page); for (const [w, a] of [[64, .10], [38, .14], [18, .22]]) { g.lineWidth = w; g.strokeStyle = `rgba(70,170,190,${a})`; g.stroke(edge); } g.restore(); m.trace(edge, [[4, '#ffffff'], [1.200, '#4a9aa8', 2.600], [1, '#8fd0d8', -3.500]]); g.save(); g.clip(m.shape(y => f(y) + 28)); g.globalAlpha = .55; for (const [t, w] of [[.10, 60], [.24, 16], [.70, 90]]) { const y = m.y + m.h * t, shine = g.createLinearGradient(m.e, 0, m.e + 110, 0); shine.addColorStop(0, '#ffffff00'); shine.addColorStop(1, '#fff'); g.fillStyle = shine; g.beginPath(); g.moveTo(m.e, y + 70); g.lineTo(m.e + 120, y - 40); g.lineTo(m.e + 120, y - 40 + w); g.lineTo(m.e, y + 70 + w); g.fill(); } g.restore(); });
        tools.picture(); });

    // ----- Rims of glass: the picture behind them, blurred, under streaks that belong to the room -----
    part('frame', tools => {
        const canvas = tools.layerNode('cl-rims', { tag: 'canvas', under: true }), g = canvas.getContext('2d'); let blurred = null, places = {};
        const bars = tools.layerNode('cl-bars', { under: true, html: '<i></i><i></i>' }), [top, bottom] = bars.children; tools.layerNode('cl-fog', { under: true });
        // Whatever picture lies behind the glass, also one from another theme
        const load = () => {
            const node = document.querySelector('#ai-art > .ai-picture'), address = node && /url\("([^"]+)"\)/.exec(getComputedStyle(node).backgroundImage)?.[1], picture = new Image();
            picture.onload = () => {
                blurred = document.createElement('canvas'); const w = blurred.width = 480, h = blurred.height = Math.max(120, Math.round(480 * innerHeight / innerWidth)), b = blurred.getContext('2d');
                const scale = Math.max(w / picture.width, h / picture.height) * 1.06, W = picture.width * scale, H = picture.height * scale; b.filter = 'blur(5px) saturate(1.35)'; b.drawImage(picture, (w - W) * .6, (h - H) * .5, W, H); draw();
            };
            picture.src = address || `${AIduinoThemes.home}glass/art.webp`;
        };
        const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
        function draw() {
            const s = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * s), H = Math.round(innerHeight * s); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
            g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); const rim = innerHeight <= 820 ? 4 : 6;
            for (const name of ['side', 'main', 'right', 'bottom']) {
                const p = places[name]; if (!p) continue; const x = p.x - rim, y = p.y - rim, w = p.w + 2 * rim, h = p.h + 2 * rim;
                g.save(); g.shadowColor = 'rgba(0,18,34,.75)'; g.shadowBlur = 17 * s; g.shadowOffsetY = 4 * s; g.fillStyle = '#0b3a5a'; round(x, y, w, h, 8); g.fill(); g.restore();
                g.save(); round(x, y, w, h, 8); g.clip(); if (blurred) g.drawImage(blurred, 0, 0, innerWidth, innerHeight);
                const mist = g.createLinearGradient(0, y, 0, y + h); mist.addColorStop(0, 'rgba(255,255,255,.50)'); mist.addColorStop(Math.min(.5, 60 / h), 'rgba(255,255,255,.22)'); mist.addColorStop(1, 'rgba(225,244,255,.34)'); g.fillStyle = mist; g.fillRect(x, y, w, h);
                // The streaks are measured from the window, so they stay still when the panel moves
                for (const [from, wide, strong] of [[-40, 70, .30], [60, 22, .22], [330, 120, .20], [480, 16, .30], [900, 210, .24], [1140, 40, .32], [1500, 90, .20], [1640, 26, .28], [2050, 160, .22], [2500, 60, .26]]) { const lean = innerHeight * .46; g.beginPath(); g.moveTo(from + lean, 0); g.lineTo(from + wide + lean, 0); g.lineTo(from + wide, innerHeight); g.lineTo(from, innerHeight); g.closePath(); const light = g.createLinearGradient(0, 0, 0, innerHeight); light.addColorStop(0, `rgba(255,255,255,${strong + .16})`); light.addColorStop(1, `rgba(255,255,255,${strong * .45})`); g.fillStyle = light; g.fill(); }
                g.restore();
                g.lineWidth = 1; g.strokeStyle = 'rgba(4,28,46,.86)'; round(x + .5, y + .5, w - 1, h - 1, 7.5); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.82)'; round(x + 1.5, y + 1.5, w - 3, h - 3, 6.5); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.5)'; round(p.x - 1.5, p.y - 1.5, p.w + 3, p.h + 3, 4); g.stroke();
            }
            const t = places.toolbar, b = places.status; if (t) top.style.height = `${t.y + t.h}px`; if (b) bottom.style.height = `${innerHeight - b.y}px`;
        }
        tools.onPlaces(rects => { places = rects; draw(); }); load(); tools.onDispose(AIduinoThemes.on(what => { if (what === 'shown') setTimeout(load, 60); }));
    });

    // ----- The light under the mouse -----
    part('buttons', tools => {
        const HOT = '.theia-button, .theia-app-centers .p-TabBar-tab, .theia-app-left .p-TabBar-tab, #theia-statusBar .element, .arduino-boards-toolbar-item-container'; let last = null;
        tools.on(document, 'pointermove', event => { const node = event.target.closest?.(HOT); if (last && last !== node) { last.style.removeProperty('--mx'); last.style.removeProperty('--my'); } last = node; if (!node) return; const box = node.getBoundingClientRect(); node.style.setProperty('--mx', `${event.clientX - box.x}px`); node.style.setProperty('--my', `${event.clientY - box.y}px`); }, { passive: true });
    });

    part('upload', tools => {
        const box = tools.layerNode('cl-job', { z: 60, html: '<header></header><div><i class="ring"></i><p></p><u></u></div>' }), [title, line] = box.querySelectorAll('header, p');
        tools.onBusy(({ phase, kind, progress }) => {
            box.classList.toggle('on', phase !== 'idle'); box.classList.toggle('good', phase === 'success'); box.classList.toggle('bad', phase === 'failure'); if (phase === 'idle') return; const up = kind === 'upload';
            title.textContent = up ? 'Upload' : 'Verify'; line.textContent = phase === 'running' ? `${up ? 'Copying the sketch to your board' : 'Reading your sketch'}${progress === null ? ' ...' : `, ${Math.round(progress * 100)} %`}` : phase === 'success' ? (up ? 'Done. Your board is running it.' : 'Everything is fine.') : 'That did not work. The output says why.';
        });
    });

    part('ambient', tools => { tools.layerNode('cl-drift', { under: true, z: -2 }); });

    part('sounds', tools => {
        const bell = (pitch, delay = 0, loud = .05) => { tools.tone(pitch, 1.1, loud, 'sine', delay); tools.tone(pitch * 2.01, .5, loud * .35, 'sine', delay); };
        tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) { tools.tone(1500, .03, .03); tools.noise(.012, .03, 4200); } }, true);
        tools.onBusy(busy => { if (busy.phase === 'success') [659, 988, 1319].forEach((pitch, i) => bell(pitch, i * .13)); if (busy.phase === 'failure') { bell(392); bell(311, .16); } });
    });

    part('extras', tools => { if (tools.calm || AIduinoThemes.trying) return; const node = tools.layerNode('cl-start', { z: 100000 }); tools.on(node, 'animationend', event => { if (event.animationName === 'cl-gone') node.remove(); }); tools.after(2600, () => node.remove()); });
})();
