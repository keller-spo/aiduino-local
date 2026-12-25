(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('insert-coin', layer, build); let photo = null;
    part('art', tools => { photo = tools.photo({ y: .30 }); photo.over('<div id="ai-ic-ring"></div>'); tools.onDispose(() => { photo = null; }); });
    part('frame', tools => {
        // Black laminate with a band of light all around, and a glass plate for the title
        tools.paint('ic-box', { z: 12 }, (g, places, w, h) => {
            const small = h <= 820, all = ['side', 'main', 'right', 'bottom'].map(name => places[name]).filter(Boolean); if (!all.length) return; g.save(); g.beginPath(); g.rect(0, 0, w, h); for (const p of all) g.roundRect(p.x + p.w, p.y, -p.w, p.h, 9); g.clip('evenodd');
            const base = g.createLinearGradient(0, 0, 0, h); base.addColorStop(0, '#141c2c'); base.addColorStop(.12, '#0b111e'); base.addColorStop(1, '#070b14'); g.fillStyle = base; g.fillRect(0, 0, w, h); const shine = g.createRadialGradient(w * .74, 0, 20, w * .74, 0, w * .42); shine.addColorStop(0, '#2c4a7440'); shine.addColorStop(1, '#2c4a7400'); g.fillStyle = shine; g.fillRect(0, 0, w, h * .4);
            let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; g.fillStyle = '#ffffff07'; for (let i = 0; i < w * 1.3; i++) g.fillRect(r() * w, r() * h, 1.2, 1.2);
            g.lineJoin = 'round'; for (const p of all) { g.beginPath(); g.roundRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8, 13); g.strokeStyle = '#000'; g.lineWidth = 9; g.stroke(); g.save(); g.shadowColor = '#3aa0eb'; g.shadowBlur = small ? 7 : 11; g.strokeStyle = '#4fb4f4'; g.lineWidth = 1.6; g.stroke(); g.restore(); g.strokeStyle = '#d8f0ff'; g.globalAlpha = .55; g.lineWidth = .7; g.stroke(); g.globalAlpha = 1; } g.restore();
            g.save(); g.shadowColor = '#ff9a20'; g.shadowBlur = 16; g.strokeStyle = '#ffb347'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.restore(); g.strokeStyle = '#fff0c8'; g.lineWidth = 1; g.strokeRect(2, 2, w - 4, h - 4);
        });
        const name = tools.layerNode('ic-name', { z: 13 }), tell = () => { const now = (document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || 'insert coin').replace(/\.ino$/, '').replace(/[_-]+/g, ' ').slice(0, 22); if (name.textContent !== now) name.textContent = now; }; tell(); tools.every(1500, tell);
        tools.onPlaces(places => { const left = tools.rect('#left-arduino-toolbar'), right = tools.rect('#right-arduino-toolbar'), a = (left ? left.x + left.w : 460) + 20, b = (right?.x ?? innerWidth - 180) - 20, top = (places.main?.y ?? 80) - 8; name.style.cssText = `inset:auto;left:${a}px;top:4px;width:${b - a}px;height:${top - 4}px`; name.hidden = b - a < 260; });
    });
    part('ambient', tools => {
        // Every key hits one button of the photo
        if (!photo || tools.calm) return; const AT = [[36.6, 12.6], [39.8, 21.8], [43.3, 31.6], [54.9, 42.0], [54.4, 11.6], [58.2, 20.8]], box = photo.over(AT.map(([x, y]) => `<i class="ic-lamp" style="left:${x}%;top:${y}%"></i>`).join('')), lamps = [...box.children]; let last = -1;
        const hit = n => { const lamp = lamps[n]; lamp.classList.add('on'); tools.after(70, () => lamp.classList.remove('on')); }; tools.on(window, 'keydown', event => { if (event.repeat || (event.key.length > 1 && !['Enter', 'Backspace', 'Tab'].includes(event.key))) return; let n = Math.floor(Math.random() * 6); if (n === last) n = (n + 1) % 6; last = n; hit(n); }, true);
        const ring = document.querySelector('#ai-ic-ring'); let turn = 0; tools.every(50, () => { if (tools.busy.phase !== 'running') return; turn += 14; ring.style.background = `conic-gradient(from ${turn}deg, transparent 0 8%, #ffcf80 14% 20%, transparent 30% 50%, #ffb347 60% 66%, transparent 76%)`; }); tools.onBusy(({ phase }) => { if (phase !== 'running' && ring) ring.style.background = ''; if (phase === 'success') lamps.forEach((_, i) => tools.after(i * 80, () => hit(i))); });
    });
    part('upload', tools => { tools.job('ic-job', { verify: 'Checking', upload: 'Loading', good: ['Clean run', 'Loaded'], bad: 'Try again' }, `<b data-name></b><i data-state></i><p>${'<s></s>'.repeat(10)}</p>`, ({ phase, progress }, box) => box.querySelectorAll('s').forEach((one, i) => one.classList.toggle('in', phase === 'running' && i < (progress ?? 0) * 10))); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) { tools.noise(.02, .16, 1800); tools.tone([180, 120], .05, .08, 'triangle'); } }, true); tools.onBusy(busy => { if (busy.phase === 'success') [392, 523, 659, 784].forEach((p, i) => tools.tone(p, .12, .05, 'square', i * .08)); if (busy.phase === 'failure') tools.tone([300, 90], .5, .08, 'sawtooth'); }); });
    part('extras', tools => { tools.splash('ic-hello', 1650, '<b>Insert Coin</b>'); });
})();
