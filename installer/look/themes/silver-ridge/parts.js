(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('silver-ridge', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Assistant', bottom: 'Output' };
    part('art', tools => { tools.picture(); });
    part('frame', tools => {
        const small = () => innerHeight <= 820, shade = tools.layerNode('sr-shade', { z: 14, tag: 'button' }); shade.title = 'Double click: roll up or down'; shade.removeAttribute('aria-hidden');
        const windows = tools.paint('sr-windows', { under: true }, (g, places) => {
            const away = document.documentElement.classList.contains('ai-away'), b = 5, t = small() ? 21 : 25;
            for (const [name, label] of Object.entries(NAMES)) {
                const p = places[name]; if (!p) continue; const x = Math.round(p.x) - b, y = Math.round(p.y) - t, w = Math.round(p.w) + 2 * b, h = Math.round(p.h) + t + b, fill = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); };
                fill('rgba(0,0,0,.4)', x + 3, y + 3, w, h); fill('#000', x - 1, y - 1, w + 2, h + 2); fill('#dddddd', x, y, w, h); fill('#fff', x, y, w - 1, 1); fill('#fff', x, y, 1, h - 1); fill('#888', x + 1, y + h - 1, w - 1, 1); fill('#888', x + w - 1, y + 1, 1, h - 1); fill('#000', x + b - 1, y + t - 1, w - 2 * b + 2, h - t - b + 2);
                const mid = y + Math.round(t / 2), text = name === 'main' ? document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || label : label; g.font = '600 13px "AI Tomorrow"'; g.textBaseline = 'middle'; g.textAlign = 'center'; const wide = g.measureText(text).width + 22, center = x + w / 2;
                if (!away) for (let i = 0; i < 6; i++) for (const [from, to] of w > 90 ? [[x + 24, center - wide / 2], [center + wide / 2, x + w - 42]] : [[x + 8, x + w - 8]]) if (to > from) { fill('#fff', from, mid - 6 + i * 2, to - from, 1); fill('#777', from + 1, mid - 5 + i * 2, to - from, 1); }
                if (w > 90) { for (const X of [x + 7, x + w - 18, x + w - 34]) { fill('#fff', X + 1, mid - 5, 12, 12); fill('#000', X, mid - 6, 12, 12); const c = g.createLinearGradient(X, mid - 6, X + 11, mid + 5); c.addColorStop(0, '#fff'); c.addColorStop(1, '#9a9a9a'); g.fillStyle = c; g.fillRect(X + 1, mid - 5, 10, 10); } fill('#555', x + w - 18 + 1, mid - 1, 10, 1); fill('#555', x + w - 18 + 1, mid + 1, 10, 1); fill('#555', x + w - 34 + 1, mid - 5, 6, 6); fill('#ddd', x + w - 34 + 1, mid - 5, 5, 5); g.fillStyle = away ? '#777' : '#000'; g.fillText(text, center, mid + 1); }
                if (name === 'bottom') Object.assign(shade.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${t}px`, display: 'block' });
            }
            if (!places.bottom) shade.style.display = 'none';
        }); document.fonts.load('600 13px "AI Tomorrow"').then(() => windows.draw()).catch(() => { }); tools.every(3000, () => windows.draw());
        tools.on(shade, 'dblclick', () => { tools.root.classList.toggle('ai-shade'); }); tools.onDispose(() => tools.root.classList.remove('ai-shade'));
    });
    part('upload', tools => {
        const runner = tools.layerNode('sr-runner', { z: 61 }); let going = null, x = 0;
        tools.job('sr-job', { verify: 'Checking', upload: 'Sending', good: ['No mistakes found.', 'The board is running.'], bad: 'There is a mistake' }, '<b data-name></b><i></i><u></u>', (busy, box) => {
            box.toggleAttribute('data-known', busy.progress !== null); box.querySelector('i').textContent = busy.phase === 'running' ? 'One moment, please.' : busy.phase === 'failure' ? 'The output window has the details.' : 'Thank you for waiting.';
            if (busy.phase === 'running' && !going && !tools.calm) { x = 0; runner.className = 'ai-node on'; going = tools.loop(step => { if (tools.busy.phase !== 'running' && tools.busy.phase !== 'success') { going = null; runner.classList.toggle('fell', tools.busy.phase === 'failure'); runner.classList.toggle('on', tools.busy.phase === 'failure'); return false; } x = (x + step * (tools.busy.phase === 'success' ? 700 : 210)) % (innerWidth + 40); runner.style.transform = `translate(${Math.round(x / 4) * 4 - 20}px, 22px)`; return true; }); }
            if (busy.phase === 'idle') { runner.className = 'ai-node'; }
        });
    });
    part('sounds', tools => { tools.onBusy(busy => { if (busy.phase === 'success') [262, 330, 392, 523, 659].forEach(p => tools.tone(p, 1.1, .03, 'triangle')); if (busy.phase === 'failure') tools.tone(196, .35, .1, 'square'); }); tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) tools.tone(1900, .012, .06, 'square'); }, true); });
    part('extras', tools => { tools.splash('sr-hello', 1600, '<b>AI.duino</b>'); });
})();
