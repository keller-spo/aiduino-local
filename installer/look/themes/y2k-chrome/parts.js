/* Y2K Chrome - the parts that move or are calculated. See theme.js for the idea. */
(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('y2k-chrome', layer, build);

    part('art', tools => {
        // Where the code stands
        tools.page((g, m) => { const f = y => 40 + 34 * Math.sin(y / m.h * 4.600 + 3.700), page = m.shape(f); g.save(); g.shadowColor = '#000c'; g.shadowBlur = 26; g.shadowOffsetX = 10; g.shadowOffsetY = 8; g.fillStyle = '#0a1230'; g.fill(m.shape(y => f(y) + 8)); g.restore(); m.fill(page); const thorn = (t, long, bend) => { const y = m.h * t, X = m.e + f(y), Y = m.y + y, up = 26, blade = new Path2D(); blade.moveTo(X - 5, Y - up); blade.quadraticCurveTo(X + 10, Y - 5, X + long, Y + bend); blade.quadraticCurveTo(X + 16, Y + 11, X - 3, Y + up * 1.500); blade.closePath(); const chrome = g.createLinearGradient(X, Y - up, X + 14, Y + up); [[0, '#eaf4ff'], [.30, '#7ea4dc'], [.46, '#0c1c4c'], [.52, '#dff0ff'], [.78, '#5c86c8'], [1, '#122456']].forEach(([at, c]) => chrome.addColorStop(at, c)); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.fillStyle = chrome; g.fill(blade); g.restore(); g.lineWidth = 1.100; g.strokeStyle = '#f4faff'; g.stroke(blade); }; thorn(.16, 92, -34); thorn(.45, 66, 24); thorn(.78, 104, 40); m.trace(m.line(f), [[17, '#060c24'], [14.500, '#3c5c9c'], [12, '#9cc0f0'], [9, '#eef6ff', -1], [6, '#14265c', 1], [4, '#5c88d0', 2.500], [1.800, '#ffffff', -4]]); });
        tools.picture(); });

    // ----- The liquid metal. Everything that is not a panel is metal, so all seams are one piece. -----
    const METAL = `
        uniform vec4 uDrop, uMouse; uniform float uSpike, uHeat, uFlow;
        float box(vec2 p, vec4 r, vec4 c) {
            vec2 q = abs(p - r.xy - r.zw * .5) - r.zw * .5; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
            vec2 a = p - r.xy, b = r.xy + r.zw - p;
            d = max(d, (c.x - a.x - a.y) * .7071); d = max(d, (c.y - b.x - a.y) * .7071); d = max(d, (c.z - b.x - b.y) * .7071); d = max(d, (c.w - a.x - b.y) * .7071);
            return d;
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
        // How deep a point lies in the metal. Above 0 is metal.
        float depth(vec2 p) {
            float k = 4.2, sum = 0.;
            for (int i = 0; i < uCount; i++) sum += exp(-clamp(box(p, uRects[i], uCuts[i]), -60., 200.) / k);
            float edge = min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y)) + 1.5;
            sum += exp(-edge / k);
            float d = -k * log(sum + 1e-20);
            if (uSpike > 0.) { float s = .5 + .5 * sin(p.x * .21 + p.y * .21 + sin(p.x * .037) * 2.); d += uSpike * pow(s, 5.) * smoothstep(-34., 0., d); }
            if (uDrop.w > 0.) { float r = uDrop.w - length((p - uDrop.xy) * vec2(1., 1.)); float h = clamp(.5 + .5 * (r - d) / 9., 0., 1.); d = mix(d, r, h) + 9. * h * (1. - h); }
            return d;
        }
        float height(vec2 p) {
            float d = depth(p), t = clamp(d / 9., 0., 1.), w = clamp((d - 5.) / 26., 0., 1.);
            float h = 8.2 * sqrt(max(0., 1. - (1. - t) * (1. - t))) + 15. * w * (2. - w);
            // Long slow waves, weak in the thin seams, strong where there is much metal
            float wave = noise(vec2(p.x * .0062 + uFlow * .12, p.y * .017 - uFlow * .1)) + .4 * noise(vec2(p.x * .013, p.y * .021) + 9. - uFlow * .1);
            h += (.30 * t + 1.2 * w) * wave * 12.;
            float m = length(p - uMouse.xy); h += uMouse.w * smoothstep(0., .7, t) * 2.6 * sin(m * .16 - uMouse.z * 9.) * exp(-m * .022);
            return h;
        }
        vec3 sky(vec3 d) {
            float y = d.y * .86 - d.x * .52; y += .05 * sin(2.6 * d.x + .7); vec3 c;
            vec3 zen = vec3(.01, .06, .50), blu = vec3(.07, .33, 1.25), ice = vec3(.80, 1.18, 1.5), wht = vec3(1.7, 1.8, 1.9), blk = vec3(.004, .007, .03), cob = vec3(.012, .06, .46), gl = vec3(.50, .86, 1.45);
            if (y > .62) c = mix(blu, zen, smoothstep(.62, .98, y)); else if (y > .30) c = mix(ice, blu, smoothstep(.30, .62, y)); else if (y > .05) c = mix(wht, ice, smoothstep(.05, .30, y));
            else if (y > 0.) c = mix(blk, wht, smoothstep(0., .05, y)); else if (y > -.30) c = mix(cob, blk, smoothstep(-.30, -.02, y)); else if (y > -.68) c = mix(gl, cob, smoothstep(-.68, -.30, y)); else c = mix(wht, gl, smoothstep(-1., -.68, y));
            float a = atan(d.x, d.z);
            c += vec3(1.5, 2., .10) * smoothstep(.16, .03, abs(a - 1.15)) * smoothstep(-.6, -.1, d.y) * smoothstep(.7, .2, d.y);
            c += vec3(2.2) * smoothstep(.07, .02, abs(a + .85)) * smoothstep(-.1, .2, d.y);
            return mix(c, c.bgr * vec3(1.5, .28, .22) + vec3(.35, .0, .0) * smoothstep(-.5, .5, y), uHeat);
        }
        void main() {
            vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; float d = depth(p), a = smoothstep(-.5, .5, d);
            if (a <= 0.) { float s = smoothstep(-13., 0., d); result = vec4(0., 0., .02, 1.) * s * s * .62; return; }   // the metal throws a shadow on the glass
            vec3 c = vec3(0.);
            for (int i = 0; i < 4; i++) {                       // four looks at every point, so that the lines of light are clean
                vec2 o = p + (vec2(i == 0 || i == 3 ? -.125 : .375, i < 2 ? -.375 : .125) + vec2(i == 3 ? -.25 : 0., 0.)) / uScale; float e = .6;
                vec3 n = normalize(vec3(height(o - vec2(e, 0)) - height(o + vec2(e, 0)), height(o + vec2(0, e)) - height(o - vec2(0, e)), 2. * e * .95));
                vec2 q = (o - uSize * .5) / uSize.x; vec3 r = reflect(normalize(vec3(q.x * .5, -q.y * .5, -1.)), n); r.y += .09 * sin(o.x * .0052 + uFlow * .4) + .07 * sin(o.y * .0083 + 1.);
                float f = pow(1. - clamp(n.z, 0., 1.), 3.); vec3 k = sky(r) * (.88 + .12 * cos(5. * f + o.x * .003 + vec3(0., 1.7, 3.4))) + vec3(.06, .22, .8) * .25 * f;
                k = (k * (2.51 * k + .03)) / (k * (2.43 * k + .59) + .14); c += clamp(k, 0., 1.) * .25;
            }
            c = pow(c, vec3(1. / 2.2)); c += (hash(p * 1.7) - .5) * .02;
            c *= mix(.28, 1., smoothstep(0., 1.8, d));          // the dark groove where metal and glass meet
            c = mix(c, vec3(1.), .35 * smoothstep(1.2, 2., d) * smoothstep(3., 2., d));
            result = vec4(c * a, a);
        }`;
    const corner = (tl, tr, br, bl) => [tl, tr, br, bl];
    const CUTS = { side: corner(0, 14, 0, 18), main: corner(0, 24, 24, 0), right: corner(14, 0, 18, 0), bottom: corner(0, 24, 0, 24), status: corner(0, 16, 0, 16), left: corner(0, 22, 0, 12), tools: corner(22, 0, 12, 0) };

    part('frame', (tools, theme) => {
        const canvas = tools.layerNode('y2k-metal', { tag: 'canvas', z: 12 }); let metal = null;
        try { metal = tools.shader(canvas, METAL); } catch (error) { console.error('[AI.duino] Y2K Chrome:', error); }
        const print = tools.layerNode('y2k-print', { z: 13, html: '<div class="codes"><b>AI.duino</b><i class="bars"></i><span class="sketch"></span><span class="board"></span></div>' });
        const codes = print.firstElementChild, sketch = codes.querySelector('.sketch'), board = codes.querySelector('.board');
        const state = { uDrop: [0, 0, 0, 0], uMouse: [-999, -999, 0, 0], uSpike: 0, uHeat: 0, uFlow: 0 }; let boxes = [], cost = 0;
        const rect = selector => { const r = document.querySelector(selector)?.getBoundingClientRect(); return r && r.width > 8 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; };
        const draw = () => { if (!metal) return; const start = performance.now(); metal.draw({ boxes, ...state }); cost = performance.now() - start; };

        const text = () => {
            const name = document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent || 'no sketch', place = document.querySelector('.arduino-boards-toolbar-item--label')?.textContent || '';
            const lines = Math.max(0, ...[...document.querySelectorAll('#theia-main-content-panel .line-numbers')].map(node => +node.textContent || 0));
            sketch.innerHTML = ''; sketch.append(name, document.createElement('br')); const small = document.createElement('span'); small.textContent = lines ? `${String(lines).padStart(4, '0')} lines` : 'ready'; sketch.append(small);
            board.innerHTML = ''; board.append('Board', document.createElement('br')); const two = document.createElement('span'); two.textContent = place.slice(0, 26); board.append(two);
        };
        tools.onPlaces(rects => {
            const left = rect('#left-arduino-toolbar'), right = rect('#right-arduino-toolbar');
            // The plate stands in the middle of the free metal, if there is enough of it
            const from = left ? left.x + left.w + 30 : 0, to = right ? right.x - 30 : 0, wide = Math.min(560, to - from), shown = wide > 230, top = innerHeight <= 820 ? 10 : 14, tall = innerHeight <= 820 ? 31 : 36;
            codes.style.display = shown ? '' : 'none'; codes.style.left = `${from + 14}px`; codes.style.width = `${wide}px`;
            boxes = [left && { ...left, cut: CUTS.left }, right && { ...right, cut: CUTS.tools }, shown && { x: from + 14, y: top, w: wide, h: tall, cut: corner(12, 0, 12, 0) }, ...['side', 'main', 'right', 'bottom', 'status'].map(name => rects[name] && { ...rects[name], cut: CUTS[name] })].filter(Boolean);
            draw(); text();
        });
        tools.every(1500, text);

        // The mouse makes waves in the metal. Slow graphics cards are left alone.
        const quick = () => !tools.calm && !tools.light && cost < 7; let waves = null, strength = 0;
        const run = () => { waves = tools.loop(time => {
            strength *= Math.exp(-time * 2.6); state.uMouse[2] += time; state.uMouse[3] = strength;
            if (tools.busy.phase === 'running') return waves = null, false;
            if (strength < .02) { state.uMouse[3] = 0; draw(); waves = null; return false; }
            state.uFlow += time * strength; draw(); return true;
        }); };
        tools.on(window, 'pointermove', event => {
            if (!quick()) return; const { clientX: x, clientY: y } = event;
            if (boxes.some(b => x > b.x + 16 && y > b.y + 16 && x < b.x + b.w - 16 && y < b.y + b.h - 16)) return;
            state.uMouse[0] = x; state.uMouse[1] = y; strength = Math.min(1, strength + .16); if (!waves && tools.busy.phase !== 'running') run();
        }, { passive: true });

        // Verify and upload: the drop runs through the seam around the editor
        let going = null, at = 0, seen = null;
        const around = part => { const m = seen?.main ?? boxes[0]; if (!m) return [0, 0]; const g = 5, w = m.w + 2 * g, h = m.h + 2 * g; let s = part * 2 * (w + h); if (s < w) return [m.x - g + s, m.y - g]; s -= w; if (s < h) return [m.x + m.w + g, m.y - g + s]; s -= h; if (s < w) return [m.x + m.w + g - s, m.y + m.h + g]; s -= w; return [m.x - g, m.y + m.h + g - s]; };
        tools.onPlaces(rects => { seen = rects; });
        tools.onBusy(busy => {
            if (busy.phase === 'running' && !going && !tools.calm) {
                at = 0; state.uHeat = state.uSpike = 0; let grown = 0, time = 0, since = 0;
                going = tools.loop(step => {
                    const phase = tools.busy.phase; time += step; state.uFlow += step * .8;
                    if (phase === 'running') { grown = Math.min(1, grown + step * 5); const goal = tools.busy.progress === null || tools.busy.kind === 'verify' ? at + step * .24 : tools.busy.progress; at += (goal - at) * (1 - Math.exp(-step * 6)); if (tools.busy.progress === null || tools.busy.kind === 'verify') at = goal % 1; }
                    else grown = Math.max(0, grown - step * 7);
                    const [x, y] = around(at); state.uDrop = [x, y, 0, grown * (15 + 2 * Math.sin(time * 9))];
                    if (phase === 'failure') { since += step; state.uHeat = Math.min(1, state.uHeat + step * 6); state.uSpike = 15 * Math.min(1, since * 9) * Math.exp(-Math.max(0, since - .5) * 2.6); } else { state.uHeat = Math.max(0, state.uHeat - step * 2.4); state.uSpike *= Math.exp(-step * 9); }
                    draw();
                    if (phase === 'idle' || phase === 'success') if (grown <= 0 && state.uHeat <= 0 && state.uSpike < .3) { state.uSpike = 0; state.uDrop = [0, 0, 0, 0]; draw(); going = null; return false; }
                    return true;
                });
            } else if (tools.calm) { state.uHeat = busy.phase === 'failure' ? 1 : 0; draw(); }
        });
        tools.onWake(draw);
        window.AIduinoY2K = { depthDrop: (part = .3) => { const [x, y] = around(part); state.uDrop = [x, y, 0, 16]; draw(); }, spikes: (height = 24) => { state.uSpike = height; state.uHeat = height ? 1 : 0; draw(); } }; tools.onDispose(() => { delete window.AIduinoY2K; });
        void theme;
    });

    part('upload', tools => {
        const plate = tools.layerNode('y2k-plate', { z: 60, html: '<div><span></span><i></i><u></u></div>' }), [name, state] = plate.querySelectorAll('span, i'), glint = tools.layerNode('y2k-glint', { z: 61 });
        const flash = (x, y) => { glint.style.left = `${x}px`; glint.style.top = `${y}px`; glint.classList.remove('on'); void glint.offsetWidth; glint.classList.add('on'); };
        tools.onBusy(busy => {
            const { phase, kind, progress } = busy; plate.classList.toggle('on', phase !== 'idle'); plate.classList.toggle('good', phase === 'success'); plate.classList.toggle('bad', phase === 'failure');
            if (phase === 'idle') return;
            name.textContent = phase === 'running' ? (kind === 'upload' ? 'Pouring onto the board' : 'Melting the sketch') : phase === 'success' ? (kind === 'upload' ? 'Set. It runs.' : 'Clean cast') : 'It cracked';
            state.textContent = phase === 'running' ? (progress === null ? '...' : `${Math.round(progress * 100)}`) : phase === 'success' ? 'OK' : 'see output';
            if (phase === 'success' && !tools.calm) { const box = plate.getBoundingClientRect(); flash(box.right - 20, box.top + 18); tools.after(180, () => { const b = document.querySelector(kind === 'upload' ? '#arduino-upload-sketch--toolbar' : '#arduino-verify-sketch--toolbar')?.getBoundingClientRect(); if (b) flash(b.x + b.width / 2, b.y + b.height / 2); }); }
        });
    });

    part('ambient', tools => {
        const stars = tools.layerNode('y2k-stars', { under: true, z: -2, html: '<i></i><i></i>' }), spots = [[.68, .13], [.83, .29], [.5, .39], [.86, .68], [.63, .9], [.38, .61], [.29, .56]]; let turn = 0;
        tools.every(3400, () => { if (tools.calm || tools.light) return; const node = stars.children[turn++ % 2], [x, y] = spots[Math.floor(Math.random() * spots.length)]; node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`; node.classList.remove('on'); void node.offsetWidth; node.classList.add('on'); });
        let last = 0;
        tools.on(window, 'pointermove', event => { if (tools.calm || tools.light || event.timeStamp - last < 90) return; last = event.timeStamp; const picture = document.querySelector('#ai-art > .ai-picture'); if (picture) picture.style.transform = `scale(1.03) translate3d(${(.5 - event.clientX / innerWidth) * 1.6}%, ${(.5 - event.clientY / innerHeight) * 1.6}%, 0)`; }, { passive: true });
        tools.onDispose(() => { const picture = document.querySelector('#ai-art > .ai-picture'); if (picture) picture.style.transform = ''; });
    });

    part('sounds', tools => {
        tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) { tools.tone([2600, 1900], .05, .05, 'triangle'); tools.noise(.025, .05, 6000); } }, true);
        tools.onBusy(busy => { if (busy.phase === 'running' && busy.progress === null) tools.tone([180, 420], .35, .05); if (busy.phase === 'success') [880, 1318, 1760, 2637].forEach((pitch, i) => tools.tone(pitch, .5, .045, 'sine', i * .05)); if (busy.phase === 'failure') { tools.tone([240, 90], .4, .08, 'sawtooth'); tools.noise(.25, .06, 900); } });
    });

    part('extras', tools => { if (tools.calm || AIduinoThemes.trying) return; const node = tools.layerNode('y2k-start', { z: 100000, html: '<b>AI.duino</b>' }); tools.on(node, 'animationend', event => { if (event.animationName === 'y2k-leave') node.remove(); }); tools.after(2600, () => node.remove()); });
})();
