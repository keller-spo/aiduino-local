(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('see-through', layer, build);
    let photo = null; part('art', tools => { photo = tools.photo({ y: .46 }); photo.over('<i id="ai-st-led"></i>' + (tools.calm ? '' : '<div id="ai-st-glare"></div>')); tools.onDispose(() => { photo = null; }); });
    part('frame', tools => {
        let color = 0; try { color = Math.min(4, Math.max(0, +localStorage.getItem('aiduino.themes.shell') || 0)); } catch { /* fine */ }
        const COLORS = [['126,86,214', 'Grape'], ['40,150,170', 'Lagoon'], ['226,96,34', 'Tangerine'], ['96,168,40', 'Lime'], ['214,50,96', 'Cherry']], round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
        const screw = (g, x, y, a) => { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke(); const metal = g.createRadialGradient(-2, -3, 1, 0, 0, 8); metal.addColorStop(0, '#fff'); metal.addColorStop(.5, '#b9b6c4'); metal.addColorStop(1, '#6b6778'); g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fillStyle = metal; g.fill(); g.rotate(a); g.fillStyle = '#2a2633'; g.fillRect(-5.5, -1.1, 11, 2.2); g.fillRect(-1.1, -5.5, 2.2, 11); g.restore(); };
        const shell = tools.paint('st-shell', { under: true }, (g, places, w, h) => {
            const c = COLORS[color][0], small = h <= 820, lip = small ? 5 : 8; const tint = g.createLinearGradient(0, 0, w, h); tint.addColorStop(0, `rgba(${c},.36)`); tint.addColorStop(.5, `rgba(${c},.46)`); tint.addColorStop(1, `rgba(${c},.34)`); g.fillStyle = tint; g.fillRect(0, 0, w, h);
            const sheen = g.createLinearGradient(0, 0, w * .5, h * .5); sheen.addColorStop(0, 'rgba(255,255,255,.26)'); sheen.addColorStop(.22, 'rgba(255,255,255,.04)'); sheen.addColorStop(.3, 'rgba(255,255,255,.12)'); sheen.addColorStop(.42, 'rgba(255,255,255,0)'); g.fillStyle = sheen; g.fillRect(0, 0, w, h);
            const lips = [...['side', 'main', 'right', 'bottom'].map(name => places[name]), tools.rect('#left-arduino-toolbar .p-Widget, #left-arduino-toolbar')].filter(Boolean);
            lips.slice(0, places.right ? 4 : 3).forEach(p => { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 5; round(g, p.x - lip, p.y - lip, p.w + 2 * lip, p.h + 2 * lip, 14 + lip); g.fillStyle = `rgba(${c},.62)`; g.fill(); g.restore(); const edge = g.createLinearGradient(p.x, p.y - lip, p.x + 40, p.y + p.h + lip); edge.addColorStop(0, 'rgba(255,255,255,.95)'); edge.addColorStop(.3, 'rgba(255,255,255,.25)'); edge.addColorStop(.75, 'rgba(255,255,255,.12)'); edge.addColorStop(1, 'rgba(255,255,255,.75)'); round(g, p.x - lip + .7, p.y - lip + .7, p.w + 2 * lip - 1.4, p.h + 2 * lip - 1.4, 13 + lip); g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke(); round(g, p.x - 1.5, p.y - 1.5, p.w + 3, p.h + 3, 15); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.stroke(); });
            // The screens are holes: the board shows through, smoked by the panels themselves
            if (places.main) { const p = places.main; round(g, p.x, p.y, p.w, p.h, 14); g.save(); g.clip(); g.clearRect(p.x, p.y, p.w, p.h); g.restore(); }
            round(g, 3, 3, w - 6, h - 6, 16); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w * .5 + i * 13, 24 + k * 12, 3.4, 0, 7); g.fill(); }
            const y = (tools.rect('#theia-statusBar')?.y ?? h - 34) + 15; for (const [X, Y, a] of [[18, 18, .4], [w - 18, 18, 1.2], [18, y, .9], [w - 18, y, .2]]) screw(g, X, Y, a);
        });
        const swap = tools.layerNode('st-swap', { z: 14, html: COLORS.map(([c, name], i) => `<button title="${name} shell" aria-label="${name} shell" data-i="${i}" style="background:rgb(${c});--r:${i * 37}deg"></button>`).join('') }); swap.removeAttribute('aria-hidden');
        const pick = i => { color = i; tools.root.dataset.st = i; swap.querySelectorAll('button').forEach((one, k) => one.classList.toggle('on', k === i)); try { localStorage.setItem('aiduino.themes.shell', i); } catch { /* fine */ } shell.draw(); }; pick(color); for (const one of swap.children) tools.on(one, 'click', () => pick(+one.dataset.i)); tools.onDispose(() => { delete tools.root.dataset.st; });
    });
    part('upload', tools => { tools.job('st-job', { verify: 'Checking contacts', upload: 'Charging the board', good: ['Contacts fine', 'Fully charged'], bad: 'Loose contact' }, `<b data-name></b><i data-state></i><u>${'<s></s>'.repeat(12)}</u>`, (busy, box) => box.querySelectorAll('s').forEach((one, i) => one.classList.toggle('in', busy.phase === 'success' || i < (busy.progress ?? 0) * 12))); });
    part('ambient', tools => {
        void tools;
    });
    part('sounds', tools => { const click = () => { tools.noise(.012, .22, 3200); tools.tone([260, 190], .03, .08, 'square'); }; tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab, #ai-st-swap button')) click(); }, true); tools.onBusy(busy => { if (busy.phase === 'success') [1047, 2093].forEach((p, i) => tools.tone(p, i ? .5 : .09, .06, 'square', i * .1)); if (busy.phase === 'failure') tools.tone([220, 110], .3, .09, 'square'); }); });
    part('extras', tools => { tools.splash('st-hello', 1600, '<i></i><i></i>'); });
})();
