(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('disk-bench', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Helper', bottom: 'Output' };
    part('art', tools => { tools.picture(); });
    part('frame', tools => {
        const depth = tools.layerNode('db-depth', { z: 14, tag: 'button' }), drive = tools.layerNode('db-drive', { z: 14, html: '<span>DF0:</span><i></i>' }); depth.title = 'Behind and in front'; depth.removeAttribute('aria-hidden');
        const windows = tools.paint('db-windows', { under: true }, (g, places) => {
            const t = innerHeight <= 820 ? 20 : 24, fill = (c, ...r) => { g.fillStyle = c; g.fillRect(...r.map(Math.round)); };
            for (const [name, label] of Object.entries(NAMES)) {
                const p = places[name]; if (!p) continue; const x = Math.round(p.x) - 4, y = Math.round(p.y) - t, w = Math.round(p.w) + 8, h = Math.round(p.h) + t + 4; fill('#fff', x, y, w, h); fill('#0055aa', x + 2, y + t - 2, w - 4, h - t);
                fill('#fff', x, y, w, t - 2); if (w > 100) { for (let i = 0; i < 4; i++) fill('#0055aa', x + 34, y + 3 + i * 4, w - 100, 2); fill('#0055aa', x + 5, y + 3, 18, t - 8); fill('#fff', x + 7, y + 5, 14, t - 12); fill('#000', x + 11, y + 8, 6, t - 18);
                    g.font = '16px "AI Workbench"'; g.textBaseline = 'middle'; const text = name === 'main' ? document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || label : label, wide = g.measureText(text).width; fill('#fff', x + 44, y, wide + 14, t - 3); g.fillStyle = '#0055aa'; g.fillText(text, x + 51, y + t / 2);
                    for (const [i, front] of [[0, true], [1, false]]) { const X = x + w - 58 + i * 27; fill('#0055aa', X, y + 3, 23, t - 8); fill('#fff', X + 2, y + 5, 19, t - 12); fill(front ? '#000' : '#0055aa', X + 4, y + 6, 10, t - 16); fill(front ? '#0055aa' : '#ff8a1e', X + 9, y + 9, 10, t - 17); } }
                if (name === 'bottom') Object.assign(depth.style, { left: `${x + w - 60}px`, top: `${y}px`, width: '56px', height: `${t}px`, display: 'block' });
            } if (!places.bottom) depth.style.display = 'none';
        }); document.fonts.load('16px "AI Workbench"').then(() => windows.draw()).catch(() => { }); tools.every(3000, () => windows.draw());
        tools.on(depth, 'click', () => tools.root.classList.toggle('ai-behind')); tools.onDispose(() => tools.root.classList.remove('ai-behind')); tools.onBusy(busy => { drive.classList.toggle('on', busy.phase === 'running' && Math.round((busy.progress ?? 0) * 80) % 2 === 0); if (busy.phase === 'failure') tools.root.classList.remove('ai-behind'); });
        tools.on(window, 'keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key === 's') { drive.classList.add('on'); tools.after(500, () => drive.classList.remove('on')); } }, true);
    });
    part('upload', tools => { tools.job('db-job', { verify: 'Reading', upload: 'Writing', good: ['No errors', 'Write protect me!'], bad: 'Sketch failure.  Look at the output to continue.' }, `<b data-name></b><span></span><u>${'<i></i>'.repeat(80)}</u>`, (busy, box) => { const track = Math.round((busy.progress ?? 0) * 80), cells = box.querySelectorAll('u i'); cells.forEach((cell, i) => { cell.className = i < track ? 'done' : i === track ? 'now' : ''; }); box.querySelector('span').textContent = busy.phase === 'running' ? `cylinder ${String(track).padStart(2, '0')} of 80` : busy.phase === 'failure' ? `Meditation #0000${(4096 + Math.floor(Math.random() * 4000)).toString(16).toUpperCase()}.DEAD` : 'finished'; }); });
    part('sounds', tools => { let last = -1; tools.onBusy(busy => { const track = Math.round((busy.progress ?? 0) * 80); if (busy.phase === 'running' && track !== last) { last = track; tools.noise(.03, .16, 500); } if (busy.phase === 'success') [440, 554, 659, 880].forEach((p, i) => tools.tone(p, .12, .05, 'square', i * .09)); if (busy.phase === 'failure') { tools.tone(110, .3, .08, 'square'); tools.tone(110, .3, .08, 'square', .4); } }); });
    part('extras', tools => { tools.splash('db-hello', 1550, '<b></b>'); });
})();
