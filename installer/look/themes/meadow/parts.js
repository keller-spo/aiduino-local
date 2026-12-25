(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('meadow', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Assistant', bottom: 'Output' };
    let photo = null; part('art', tools => { photo = tools.photo({ y: .62 }); if (!tools.calm) photo.over('<div id="ai-mw-hills"><i></i><i></i></div>'); tools.onDispose(() => { photo = null; }); });
    part('frame', tools => {
        tools.layerNode('mw-start', { z: 14, html: 'sketch' });
        const windows = tools.paint('mw-windows', { under: true }, (g, places) => {
            const small = innerHeight <= 820, b = small ? 3 : 4, t = small ? 22 : 28, away = document.documentElement.classList.contains('ai-away');
            for (const [name, label] of Object.entries(NAMES)) {
                const p = places[name]; if (!p) continue; const x = p.x - b, y = p.y - t, w = p.w + 2 * b, h = p.h + t + b; g.save(); g.shadowColor = 'rgba(0,20,60,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = '#0a55df'; g.beginPath(); g.roundRect(x, y, w, h, [9, 9, 0, 0]); g.fill(); g.restore();
                const c = g.createLinearGradient(0, y, 0, y + t); for (const [at, color] of away ? [[0, '#8fb0ee'], [.1, '#b4caf5'], [.3, '#9dbbf2'], [1, '#7f9fe0']] : [[0, '#0a52d8'], [.06, '#5aa0ff'], [.16, '#2a78f6'], [.42, '#0a55df'], [.84, '#1263ee'], [1, '#0a3a9c']]) c.addColorStop(at, color); g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, t, [9, 9, 0, 0]); g.fill(); g.fillStyle = away ? '#7f9fe0' : '#0a3a9c'; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y + 9, 1, h - 9); g.fillRect(x + w - 1, y + 9, 1, h - 9);
                if (name === 'main') g.clearRect(p.x, p.y, p.w, p.h);
                if (w < 90) continue; const size = small ? 15 : 19, q = y + (t - size) / 2; for (const [i, color] of [[0, ['#f7a48f', '#d8401a', '#a82c0c']], [1, ['#7aa8ff', '#1c5be0', '#0a3a9c']], [2, ['#7aa8ff', '#1c5be0', '#0a3a9c']]]) { const X = x + w - 7 - (size + 3) * (i + 1) + 3, k = g.createLinearGradient(X, q, X + size, q + size); color.forEach((one, n) => k.addColorStop(n / 2, one)); g.fillStyle = k; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.roundRect(X + .5, q + .5, size - 1, size - 1, 3); g.fill(); g.stroke(); g.lineWidth = 2; g.beginPath(); const m = size * .3; if (i === 0) { g.moveTo(X + m, q + m); g.lineTo(X + size - m, q + size - m); g.moveTo(X + size - m, q + m); g.lineTo(X + m, q + size - m); } else if (i === 1) g.rect(X + m, q + m, size - 2 * m, size - 2 * m); else { g.moveTo(X + m, q + size - m); g.lineTo(X + size * .6, q + size - m); } g.stroke(); }
                g.font = `${small ? 13 : 15}px "AI Varela Round"`; g.textBaseline = 'middle'; const text = name === 'main' ? document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || label : label; g.fillStyle = '#0a2a72'; g.fillText(text, x + 13, y + t / 2 + 2); g.fillStyle = '#fff'; g.fillText(text, x + 12, y + t / 2 + 1);
            }
        }); document.fonts.load('15px "AI Varela Round"').then(() => windows.draw()).catch(() => { }); tools.every(3000, () => windows.draw());
    });
    part('upload', tools => { tools.job('mw-job', { verify: 'Checking your sketch', upload: 'Sending it to your board', good: ['Looks good!', 'Your board is ready to use'], bad: 'There was a little problem' }, '<s></s><b data-name></b><i data-state></i><u></u>', (busy, box) => { if (busy.phase === 'failure') box.querySelector('i').textContent = 'Have a look at the output window.'; }); });
    part('ambient', tools => { tools.layerNode('mw-day', { under: true, z: -2 }); });
    part('sounds', tools => { tools.onBusy(busy => { if (busy.phase === 'success') [[587, 0], [440, .16], [494, .3], [740, .46]].forEach(([p, t]) => tools.tone(p, .6, .05, 'triangle', t)); if (busy.phase === 'failure') { tools.tone(330, .25, .07, 'triangle'); tools.tone(247, .4, .07, 'triangle', .18); } }); tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item')) tools.noise(.02, .08, 1800); }, true); });
    part('extras', tools => { tools.splash('mw-hello', 1650, '<b>hello again</b>'); });
})();
