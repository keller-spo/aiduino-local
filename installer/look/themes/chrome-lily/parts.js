(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('chrome-lily', layer, build);
    part('art', tools => {
        const art = tools.picture('<div class="ai-picture ai-aside"><div class="cl-number" data-n="1"></div><div class="cl-lily"><div><div></div><i></i></div><b style="left:14%;top:39%;--s:17%;--d:-9s"></b><b style="left:56.6%;top:18.8%;--s:14%;--d:-4.500s"></b><b style="left:42%;top:92%;--s:10%;--d:-1s"></b></div></div>');
        const number = art.querySelector('.cl-number'), lily = art.querySelector('.cl-lily'), flower = lily.querySelector('i'); let line = 1, runs = false, now = 1, goal = 1, closing = false, moving = null;
        const show = n => { if (number.textContent === String(n)) return; number.textContent = n; number.dataset.n = String(n).length; };
        // The line of the cursor in the open sketch
        const look = () => { const one = window.monaco?.editor?.getEditors?.().find(e => { const node = e.getDomNode(); return node?.offsetParent && node.closest('#theia-main-content-panel'); }); line = one?.getPosition()?.lineNumber ?? 1; if (!runs) show(line); };
        look(); const bar = document.querySelector('#theia-statusBar'); if (bar) tools.watch(bar, { childList: true, characterData: true, subtree: true }, look); tools.every(900, look); tools.on(document, 'keyup', look, true); tools.on(document, 'mouseup', () => setTimeout(look, 30), true);
        const paint = () => { const k = Math.round(now * 23); flower.style.backgroundPosition = `${(k % 4) * 100 / 3}% ${Math.floor(k / 4) * 20}%`; };
        const move = () => { if (moving?.going) return; moving = tools.loop(step => { const to = closing ? 0 : goal, way = to - now; now += Math.sign(way) * Math.min(Math.abs(way), step * (closing ? 1.55 : 1.3)); paint(); if (closing && now <= 0) closing = false; if (!closing && now === goal) { if (!runs) lily.classList.remove('bloom'); return false; } return true; }); };
        // It closes when something starts, opens with the true progress, and is open again at the end, whatever the end was
        tools.onBusy(({ phase, progress }) => {
            if (phase === 'running') { if (!runs) { runs = true; closing = true; lily.classList.add('bloom'); } goal = Math.max(0, Math.min(1, progress ?? 0)); show(progress === null || progress === undefined ? line : Math.round(progress * 100)); move(); }
            else if (runs) { runs = false; closing = false; goal = 1; if (phase === 'success') { show(100); tools.after(1400, () => { if (!runs) show(line); }); } else show(line); move(); }
        });
    });
    part('frame', tools => { const lines = tools.layerNode('cl-lines', { z: 12, html: '<i></i>'.repeat(4) }); tools.onPlaces(places => ['side', 'main', 'bottom', 'right'].forEach((name, i) => { const r = places[name], node = lines.children[i]; node.style.display = r ? '' : 'none'; if (r) Object.assign(node.style, { left: `${r.x}px`, top: `${r.y - 1}px`, width: `${r.w}px` }); })); });
    part('upload', tools => { const about = () => [document.title.split(' | ')[0].trim(), document.querySelector('.arduino-boards-toolbar-item--label')?.textContent.trim()].filter(one => one && !/^select/i.test(one)).join(', '); tools.job('cl-job', { verify: 'Checking the sketch', upload: 'Uploading', good: ['No errors', 'Upload finished'], bad: 'Something is wrong' }, '<b data-name></b><p></p>', ({ phase }, box) => { if (phase !== 'idle') box.querySelector('p').textContent = phase === 'failure' ? 'Output says what it is' : about(); }); });
    part('extras', tools => { tools.splash('cl-hello', 1900, '<b>Chrome Lily</b>'); });
})();
