(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('gray-bevel', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Assistant', bottom: 'Messages' };
    part('art', tools => { tools.picture(); });
    part('frame', tools => {
        const task = tools.layerNode('gb-task', { z: 14 });
        const windows = tools.paint('gb-windows', { under: true }, (g, places) => {
            const small = innerHeight <= 820, B = small ? 3 : 4, T = small ? 19 : 22, away = document.documentElement.classList.contains('ai-away'), focus = document.activeElement?.closest?.('#theia-bottom-content-panel') ? 'bottom' : document.activeElement?.closest?.('#theia-left-content-panel') ? 'side' : 'main';
            const box = (x, y, w, h, raised = true) => { const line = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); }; line('#c0c0c0', x, y, w, h); const [a, b, c, d] = raised ? ['#dfdfdf', '#000', '#fff', '#808080'] : ['#808080', '#fff', '#000', '#dfdfdf']; line(a, x, y, w - 1, 1); line(a, x, y, 1, h - 1); line(b, x, y + h - 1, w, 1); line(b, x + w - 1, y, 1, h); line(c, x + 1, y + 1, w - 3, 1); line(c, x + 1, y + 1, 1, h - 3); line(d, x + 1, y + h - 2, w - 2, 1); line(d, x + w - 2, y + 1, 1, h - 2); };
            for (const [name, label] of Object.entries(NAMES)) {
                const p = places[name]; if (!p) continue; const x = Math.round(p.x) - B, y = Math.round(p.y) - B - T, w = Math.round(p.w) + 2 * B, h = Math.round(p.h) + 2 * B + T; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 3, y + 3, w, h); box(x, y, w, h);
                const on = !away && name === focus, bar = g.createLinearGradient(x, 0, x + w, 0); bar.addColorStop(0, on ? '#000080' : '#808080'); bar.addColorStop(1, on ? '#1084d0' : '#b5b5b5'); g.fillStyle = bar; g.fillRect(x + 3, y + 3, w - 6, T - 3);
                const c = 16, q = y + 3 + Math.round((T - 3 - 14) / 2); if (w > 110) for (let i = 0; i < 3; i++) { const bx = x + w - 5 - c * (i + 1) - (i ? 2 : 0); box(bx, q, c, 14); g.fillStyle = '#000'; if (i === 0) for (let k = 0; k < 7; k++) { g.fillRect(bx + 4 + k, q + 3 + k, 2, 1); g.fillRect(bx + 10 - k, q + 3 + k, 2, 1); } else if (i === 1) { g.fillRect(bx + 3, q + 2, 9, 2); g.fillRect(bx + 3, q + 2, 1, 9); g.fillRect(bx + 11, q + 2, 1, 9); g.fillRect(bx + 3, q + 10, 9, 1); } else g.fillRect(bx + 4, q + 9, 6, 2); }
                if (w > 60) { g.fillStyle = on ? '#fff' : '#dfdfdf'; g.font = `600 ${small ? 13 : 14}px "AI Pixelify Sans"`; g.textBaseline = 'middle'; g.fillText(name === 'main' ? document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || label : label, x + 9, y + 3 + (T - 3) / 2 + 1); }
            }
            task.innerHTML = Object.entries(NAMES).filter(([name]) => places[name] && places[name].w > 60).map(([, label]) => `<b>${label}</b>`).join('') + `<b style="min-width:0;background:#c0c0c0;box-shadow:inset 1px 1px 0 #808080,inset -1px -1px 0 #fff">${new Date().toTimeString().slice(0, 5)}</b>`; task.style.display = innerWidth < 900 ? 'none' : '';
        });
        tools.every(5000, () => windows.draw()); tools.on(document, 'focusin', () => windows.draw()); document.fonts.load('600 14px "AI Pixelify Sans"').then(() => windows.draw()).catch(() => { });
    });
    part('upload', tools => { tools.job('gb-job', { verify: 'Checking...', upload: 'Copying...', good: ['Done', 'Done'], bad: 'Error' }, '<b data-name></b><i></i><i></i><s></s><s></s><p></p><u></u>', (busy, box) => { box.querySelector('p').textContent = busy.phase === 'running' ? `${busy.kind === 'upload' ? 'From this computer to the board' : 'Looking for mistakes'}${busy.progress === null ? '' : `, ${Math.round(busy.progress * 100)}%`}` : busy.phase === 'success' ? 'Finished without problems.' : 'This sketch has done something it should not do. See Messages for details.'; }); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item')) tools.noise(.012, .12, 2500); }, true); tools.onBusy(busy => { if (busy.phase === 'success') [523, 659, 784].forEach((p, i) => tools.tone(p, .4, .05, 'triangle', i * .02)); if (busy.phase === 'failure') { tools.tone(220, .5, .08, 'square'); tools.tone(277, .5, .05, 'square'); } }); });
    part('extras', tools => { tools.splash('gb-start', 1500, `<b>Memory test ......... 640K OK\n</b><b>Keyboard ............ found\n</b><b>Coffee .............. not found\n</b><b>\nStarting AI.duino ...</b>`); });
})();
