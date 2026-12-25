(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('hard-candy', layer, build);
    part('art', tools => {
        // Where the code stands
        tools.page((g, m) => { const f = y => 14 + 15 * Math.sin(y / m.h * 5.2 + .4) + 15, zip = y => f(y) + 12, page = m.shape(zip); g.save(); g.shadowColor = '#000c'; g.shadowBlur = 20; g.shadowOffsetX = 8; g.shadowOffsetY = 5; g.fillStyle = '#140309'; g.fill(page); g.restore(); m.trace(m.line(zip), [[2, '#5a1c3a']]); m.fill(m.shape(y => f(y) - 9)); g.save(); g.setLineDash([7, 5]); m.trace(m.line(y => f(y) - 5), [[1.800, '#ff8ac4']]); g.restore(); const slope = y => Math.atan((f(y + 2) - f(y - 2)) / 4), step = m.small ? 9 : 11, at = Math.round(m.h * .74 / step) * step; for (let y = 3; y < m.h + 8; y += step) { g.save(); g.translate(m.e + f(y) + 9, m.y + y); g.rotate(-slope(y)); const steel = g.createLinearGradient(0, -step * .3, 0, step * .32); steel.addColorStop(0, '#ffffff'); steel.addColorStop(.35, '#d8a8c0'); steel.addColorStop(.6, '#6a3a52'); steel.addColorStop(1, '#f8d8e8'); g.fillStyle = steel; g.strokeStyle = '#2a0818'; g.lineWidth = 1; g.beginPath(); g.roundRect(-3, -step * .29, 17, step * .58, [1, 3, 3, 1]); g.fill(); g.stroke(); g.restore(); } g.save(); g.translate(m.e + f(at) + 10, m.y + at); g.rotate(-slope(at)); g.shadowColor = '#000c'; g.shadowBlur = 9; g.shadowOffsetY = 5; const chrome = g.createLinearGradient(-14, 0, 16, 0); chrome.addColorStop(0, '#fff'); chrome.addColorStop(.3, '#b88aa0'); chrome.addColorStop(.5, '#fff'); chrome.addColorStop(1, '#5a2c44'); g.fillStyle = chrome; g.beginPath(); g.moveTo(-14, -17); g.lineTo(16, -17); g.quadraticCurveTo(18, 6, 9, 15); g.lineTo(-7, 15); g.quadraticCurveTo(-16, 6, -14, -17); g.fill(); g.lineWidth = 1.200; g.strokeStyle = '#2a0818'; g.stroke(); g.beginPath(); g.ellipse(1, 15, 5, 8, 0, 0, 7); g.lineWidth = 3; g.strokeStyle = '#f4dce8'; g.stroke(); g.translate(1, 46); const pink = g.createLinearGradient(0, -24, 0, 24); pink.addColorStop(0, '#ffc4e0'); pink.addColorStop(.5, '#ff4fa0'); pink.addColorStop(1, '#b0185c'); g.fillStyle = pink; g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-34, 2, -20, -26, 0, -12); g.bezierCurveTo(20, -26, 34, 2, 0, 26); g.fill(); g.strokeStyle = '#fff0f8'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(-9, -7, 5, 3, -.7, 0, 7); g.fill(); g.restore(); });
        tools.picture(); });

    // Blown-up vinyl between the panels, pinched by straps with a stud
    const VINYL = lib => `${lib.noise}${lib.box}${lib.point}
        float air(vec2 p) { float s = 0.; for (int i = 0; i < uCount; i++) s += exp(-clamp(box(p, uRects[i], uCuts[i].x), -60., 200.) / 5.); s += exp(-(min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y)) + 2.) / 5.); return -5. * log(s + 1e-20); }
        // Along the tube: x how far from the next strap, y which direction
        vec2 strap(vec2 p) { float e = 1.5; vec2 g = vec2(air(p + vec2(e, 0)) - air(p - vec2(e, 0)), air(p + vec2(0, e)) - air(p - vec2(0, e))); float up = step(abs(g.y), abs(g.x)); float s = mix(p.x + 60., p.y + 40., up); return vec2(abs(fract(s / 236.) - .5) * 236., up); }
        float height(vec2 p, vec2 st) {
            float d = air(p), t = clamp(d / 13., 0., 1.), w = smoothstep(14., 30., d), h = 11. * sqrt(max(0., 1. - (1. - t) * (1. - t)));
            float near = exp(-st.x / 11.) * (1. - w), s = mix(p.y, p.x, st.y); h *= 1. - .42 * near;
            h += near * 1.5 * sin(s * 1.15 + noise(p * .1) * 4.) * t; h += t * 1.3 * noise(p * .045);
            vec2 q = vec2(p.x + p.y, p.x - p.y) / 40.; q = abs(fract(q) - .5) * 2.; float quilt = pow(max(q.x, q.y), 5.); h += w * (9. * (1. - quilt) + 1.2 * noise(p * .09)); return h; }
        void main() { vec2 p = at(); float d = air(p), a = smoothstep(-.5, .6, d); if (a <= 0.) { float s = smoothstep(-15., 0., d); result = vec4(.05, 0., .02, 1.) * s * s * .7; return; }
            vec3 c = vec3(0.); vec2 st = strap(p); for (int i = 0; i < 2; i++) { vec2 o = p + (i == 0 ? vec2(-.25, .2) : vec2(.25, -.2)) / uScale; float e = .7; vec3 n = normalize(vec3(height(o - vec2(e, 0), st) - height(o + vec2(e, 0), st), height(o - vec2(0, e), st) - height(o + vec2(0, e), st), 2. * e * 1.25));
                vec3 L = normalize(vec3(-.42, -.75, .62)); float light = max(0., dot(n, L)); vec3 r = reflect(vec3(0, 0, -1), n); vec3 k = vec3(1., .20, .46) * (.20 + .95 * light) + vec3(.9, .10, .30) * .22 * pow(1. - n.z, 1.5);
                k += vec3(1., .86, .93) * (.95 * pow(max(0., dot(r, L)), 34.) + .22 * smoothstep(.55, .75, -r.y * .8 - r.x * .3) * (1. - smoothstep(.8, .95, -r.y))) + vec3(1., .5, .75) * .16 * smoothstep(.3, .9, r.y);
                if (st.x < 8.5 && d < 17.) { vec2 m = vec2(st.x, 0.); float x = st.x; k = vec3(.020, .014, .020) + vec3(.35) * pow(max(0., dot(r, L)), 9.) + .05 * light; k *= smoothstep(8.5, 7., x) * .8 + .2; }
                c += k * .5; }
            // A pyramid of steel in the middle of every strap
            if (st.x < 7. && d > 2.4 && d < 17.) { float e = 1.; float across = 6.5 - d; vec2 g = vec2(air(p + vec2(e, 0)) - air(p - vec2(e, 0)), air(p + vec2(0, e)) - air(p - vec2(0, e))); float sd = sign(st.y > .5 ? g.x : g.y); float along = (fract((mix(p.x + 60., p.y + 40., st.y)) / 236.) - .5) * 236.; float u = across * sd, v = along; if (st.y < .5) { float q = u; u = v; v = q; } float m = abs(u) + abs(v); if (m < 7.) { vec3 k = v > abs(u) ? vec3(.10, .09, .12) : v < -abs(u) ? vec3(1.) : u > 0. ? vec3(.24, .22, .28) : vec3(.62, .60, .68); k = mix(k, vec3(1.), smoothstep(1.6, .3, m)); c = mix(k * .85, vec3(.01), smoothstep(6., 7., m)); } }
            c = c / (1. + c * .22); c = pow(clamp(c, 0., 1.), vec3(1. / 2.1)); c *= mix(.22, 1., smoothstep(0., 2.6, d)); result = vec4(c * a, a); }`;
    part('frame', tools => {
        const small = () => innerHeight <= 820; tools.metal('hc-vinyl', { z: 12 }, VINYL(tools.GLSL), { boxes: places => [tools.rect('#left-arduino-toolbar'), tools.rect('#right-arduino-toolbar'), ...['side', 'main', 'right', 'bottom'].map(name => places[name]), places.status].filter(Boolean).map((box, i) => ({ ...box, cut: [i > 1 ? 14 : 16, 0, 0, 0] })) });
        const name = tools.layerNode('hc-name', { z: 13, html: '<span>Hard Candy</span>' }), place = () => { name.style.opacity = innerWidth < 900 ? 0 : 1; }; tools.onPlaces(place); void small;
    });
    part('caret', tools => {
        if (!window.monaco?.editor) return; const seen = new WeakSet(), follow = editor => { if (seen.has(editor)) return; seen.add(editor); const one = editor.onDidChangeModelContent(event => {
            if (tools.calm || !event.changes.some(change => /^\r?\n/.test(change.text))) return; const layer = editor.getContainerDomNode()?.querySelector('.cursors-layer'), caret = layer?.querySelector('.cursor'); if (!caret) return; const heart = document.createElement('i'); heart.className = 'hc-heart'; heart.style.left = caret.style.left; heart.style.top = caret.style.top; layer.append(heart); setTimeout(() => heart.remove(), 820); }); tools.onDispose(() => one.dispose()); };
        window.monaco.editor.getEditors().forEach(follow); const more = window.monaco.editor.onDidCreateEditor(follow); tools.onDispose(() => more.dispose());
    });
    part('upload', tools => { tools.job('hc-job', { verify: 'Reading it', upload: 'Locking in', good: ['No notes', 'Locked in'], bad: 'Nah, look below' }, '<b data-name></b><i data-state></i><u></u><u></u><s></s>'); });
    part('ambient', tools => { tools.layerNode('hc-shine', { under: true, z: -2 }); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) { tools.tone([320, 760], .09, .07); tools.noise(.02, .04, 5200, .05); } }, true); tools.onBusy(busy => { if (busy.phase === 'success') { tools.noise(.03, .2, 3400); tools.noise(.05, .22, 1500, .07); tools.tone([90, 48], .35, .14, 'sine', .07); } if (busy.phase === 'failure') { for (let i = 0; i < 5; i++) tools.noise(.04, .12, 2600 + i * 500, i * .05); } }); });
    part('extras', tools => { tools.splash('hc-start', 1650, '<b>Hard Candy</b>'); });
})();
