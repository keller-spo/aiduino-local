(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('meadow', layer, build), NAMES = { side: 'Files', main: 'Sketch', right: 'Assistant', bottom: 'Output' };
    // The hill, for the hour of the day and the length of the sketch
    const HILL = lib => `${lib.noise}${lib.point} uniform float uHour, uClouds;
        void main() { vec2 p = at() / uSize; float asp = uSize.x / uSize.y; vec2 q = vec2(p.x * asp, 1. - p.y); float day = smoothstep(5.5, 8., uHour) * smoothstep(21., 18.5, uHour), warm = smoothstep(16.5, 19., uHour) * smoothstep(21.5, 19., uHour) + smoothstep(5., 6.5, uHour) * smoothstep(8.5, 7., uHour);
            vec3 top = mix(vec3(.01, .02, .09), vec3(.05, .24, .72), day), low = mix(vec3(.05, .09, .24), vec3(.62, .84, 1.), day); low = mix(low, vec3(1., .62, .34), warm * .8); top = mix(top, vec3(.24, .22, .55), warm * .6); vec3 c = mix(low, top, smoothstep(.28, 1.05, q.y));
            float n = fbm(vec2(q.x * 1.5 + 2., q.y * 4.2)) * .65 + fbm(vec2(q.x * 4., q.y * 10.) + 5.) * .35; float cl = smoothstep(.62 - uClouds * .22, .78 - uClouds * .16, n + .10 * sin(q.x * 1.7)) * smoothstep(.34, .55, q.y) * smoothstep(1.1, .8, q.y); vec3 white = mix(vec3(.12, .15, .28), vec3(1.), day); white = mix(white, vec3(1., .74, .62), warm * .7); c = mix(c, mix(white * .86, white, fbm(vec2(q.x * 3., q.y * 8.) + 9.)), cl * .92);
            if (day < .9) { vec2 g = floor(q * 150.); float s = step(.9965, hash(g)) * (.4 + .6 * hash(g + 3.)); c += s * (1. - day) * (1. - cl) * smoothstep(.4, .6, q.y); }
            float back = .335 + .028 * sin(q.x * 1.3 + 2.2), hill = .26 + .11 * sin(q.x * .92 - .55) + .012 * sin(q.x * 3.1); vec3 green = mix(vec3(.02, .07, .05), vec3(.26, .56, .10), day); green = mix(green, vec3(.52, .47, .10), warm * .5);
            if (q.y < back) { float t = (back - q.y) * 9.; c = mix(mix(green * .72, low, .45), green * .7, clamp(t, 0., 1.)); }
            if (q.y < hill) { float t = hill - q.y, g = noise(vec2(q.x * 260., q.y * 90.)) * .5 + noise(vec2(q.x * 60., q.y * 60.)) * .5; float slope = .5 + .5 * cos(q.x * .92 - .55); vec3 k = mix(green * vec3(1.55, 1.42, 1.1), green * .72, smoothstep(0., .34, t)); k *= .80 + .34 * g; k *= .82 + .38 * slope; k += vec3(.20, .22, .04) * day * smoothstep(.018, 0., t); c = k; if (hash(floor(q * vec2(220., 220.) / (1. + t * 2.))) > .9985 && t > .02) c = mix(c, vec3(1., .98, .85), .8 * day + .1); }
            result = vec4(pow(clamp(c, 0., 1.), vec3(.88)), 1.); }`;
    part('art', tools => {
        const art = tools.picture('<div class="ai-picture"><canvas></canvas></div>'); let clouds = .5; const program = tools.shader(art.querySelector('canvas'), HILL(tools.GLSL)); if (!program) { art.firstElementChild.style.background = 'linear-gradient(180deg,#2f74dc,#a9d6ff 62%,#58a52c 62.500%,#3f8f1d)'; return; }
        const draw = () => { const now = new Date(); program.draw({ uHour: now.getHours() + now.getMinutes() / 60, uClouds: clouds, scale: Math.min(devicePixelRatio || 1, 1.25) }); }; draw(); tools.onWake(draw); tools.on(window, 'resize', draw);
        const look = () => { const editor = window.monaco?.editor.getEditors().find(one => one.getContainerDomNode?.()?.closest?.('.theia-editor')), next = editor ? Math.min(1, (editor.getModel()?.getLineCount() ?? 60) / 260) : .5; if (Math.abs(next - clouds) > .04) { clouds = next; } draw(); }; look(); tools.every(60000, look);
    });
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
