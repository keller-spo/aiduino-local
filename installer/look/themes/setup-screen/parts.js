(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('setup-screen', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Help', bottom: 'Messages' };
    part('art', tools => { tools.picture(); });
    part('frame', tools => {
        const title = tools.layerNode('ss-title', { z: 13, html: '<b></b>AI.duino Setup Utility<i></i>' }), [left, right] = title.querySelectorAll('b, i'); let typed = 0;
        tools.layerNode('ss-keys', { z: 13, html: [['Ctrl+R', 'Verify'], ['Ctrl+U', 'Upload'], ['Ctrl+S', 'Save'], ['Ctrl+Shift+M', 'Serial'], ['Ctrl+Space', 'Suggest'], ['Esc', 'Back']].map(([key, name]) => `<span><b>${key}</b> ${name}</span>`).join('') });
        // Lines from letters: how many fit is counted, the rest is stretched away between them
        const page = tools.paint('ss-lines', { z: 12 }, (g, places, W, H) => {
            g.font = '16px "AI Dotgothic16", monospace'; g.textBaseline = 'middle'; g.textAlign = 'center'; const cell = 8, rowHigh = 16;
            const frame = (x, y, w, h, set, color, label) => { const [tl, tr, bl, br, across, down] = set, n = Math.max(2, Math.round(w / cell)), m = Math.max(1, Math.round(h / rowHigh)), dx = w / n, dy = h / m; g.strokeStyle = g.fillStyle = color; g.lineWidth = 1; const twice = set[4] === '═', o = twice ? [1.5, -1.5] : [0];
                for (const k of o) g.strokeRect(Math.round(x) + .5 - k, Math.round(y) + .5 - k, Math.round(w) + 2 * k, Math.round(h) + 2 * k); void [tl, tr, bl, br, across, down, dx, dy];
                if (label) { const text = ` ${label} `, wide = g.measureText(text).width; g.fillStyle = '#0000a8'; g.fillRect(x + w / 2 - wide / 2, y - 7, wide, 14); g.fillStyle = '#fff'; g.fillText(text, x + w / 2, y + 1); } };
            frame(7, 34, W - 14, H - 34 - 58, ['╔', '╗', '╚', '╝', '═', '║'], '#d8d8d8'); for (const [name, label] of Object.entries(NAMES)) { const p = places[name]; if (p) frame(p.x - 7, p.y - 7, p.w + 14, p.h + 14, ['┌', '┐', '└', '┘', '─', '│'], '#8c9cf0', p.w > 120 ? label : ''); }
        }); document.fonts.load('16px "AI Dotgothic16"').then(() => page.draw()).catch(() => { });
        const tell = () => { left.textContent = document.querySelector('.arduino-boards-toolbar-item--label')?.textContent.slice(0, 28) ?? ''; right.textContent = `${typed} lines typed   ${new Date().toTimeString().slice(0, 8)}`; }; tell(); tools.every(1000, tell); tools.on(window, 'keydown', event => { if (event.key === 'Enter') { typed++; tell(); } }, true);
    });
    part('upload', tools => { tools.job('ss-job', {}, '', (busy, box) => { const n = Math.round((busy.phase === 'success' ? 1 : busy.progress ?? 0) * 44), bar = '█'.repeat(n) + '░'.repeat(44 - n), up = busy.kind === 'upload'; box.textContent = busy.phase === 'running' ? `${up ? 'Writing the sketch into the chip.' : 'Testing the sketch.'} Do not switch off.\n\n${bar}\n${busy.progress === null ? '' : `${Math.round(busy.progress * 100)} %`}` : busy.phase === 'success' ? `${up ? 'Written and running.' : 'All tests passed.'}\n\n${bar}` : 'Test failed.\n\nSee Messages. Press any key to try again.'; }); });
    part('sounds', tools => { tools.onBusy(busy => { if (busy.phase === 'success') tools.tone(1000, .12, .08, 'square'); if (busy.phase === 'failure') for (let i = 0; i < 3; i++) tools.tone(1000, .22, .08, 'square', i * .32); }); });
    part('extras', tools => { tools.splash('ss-boot', 1500, 'AI.duino Setup Utility, Release 4.2\n\nMain processor ....... yours\nMemory test .......... 65536K OK\nBoards ............... looking\n\nPress DEL to enter setup_'); });
})();
