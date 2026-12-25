/* Phosphor - the parts that move or are calculated. See theme.js for the idea. */
(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('crt-green', layer, build);
    const small = () => innerHeight <= 820, GREEN = '93,240,138';

    // ----- The case: putty coloured plastic, molded around one soft opening -----
    const CASE = `
        uniform vec4 uOpen, uGlow; uniform vec2 uKnobs[3];
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
        float opening(vec2 p) { vec2 h = uOpen.zw * .5, c = uOpen.xy + h, q = p - c; h += vec2(5. * (1. - q.y * q.y / (h.y * h.y)), 5. * (1. - q.x * q.x / (h.x * h.x))); q = abs(q) - h + 34.; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 34.; }
        float slot(vec2 p, vec2 a, vec2 s) { vec2 q = abs(p - a) - s + s.y; return length(max(q, 0.)) - s.y; }
        // How high the plastic stands at a point
        float form(vec2 p) {
            float d = opening(p), edge = min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y));
            float h = smoothstep(-1., 20., d) * 26. + smoothstep(18., 27., d) * 2.4;               // the slope down to the glass and a rounded rim
            h -= 7. * exp(-edge * .32); h -= 1.5 * smoothstep(1.4, 0., abs(edge - 7.5));             // outer edge, and the line where the two halves of the case meet
            float y = uSize.y - (uSize.y - uOpen.y - uOpen.w) * .5 + 3.;
            for (int i = 0; i < 9; i++) h -= 5. * smoothstep(1.6, -.8, slot(p, vec2(uSize.x * .5 + 40. + float(i) * 15., y), vec2(4.6, 13.)));                                            // speaker
            for (int i = 0; i < 3; i++) { float k = length(p - uKnobs[i]); h += 1.2 * smoothstep(27., 25., k) - 5. * smoothstep(23., 21., k); }
            return h;
        }
        void main() {
            vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; float d = opening(p);
            if (d < -1.) { float s = smoothstep(-34., -1., d); result = vec4(0., 0., 0., s * s * .72); return; }                             // it gets darker where the tube bends away
            float e = .6; vec3 n = normalize(vec3(form(p - vec2(e, 0)) - form(p + vec2(e, 0)), form(p - vec2(0, e)) - form(p + vec2(0, e)), 2. * e * 1.15));
            n.xy += (vec2(noise(p * 1.1), noise(p * 1.1 + 40.)) - .5) * .11 + (vec2(noise(p * .35), noise(p * .35 + 9.)) - .5) * .05; n = normalize(n);
            float lip = 1. - smoothstep(15., 24., d); vec3 L = normalize(vec3(-.30, -.78, .62));
            vec3 base = mix(vec3(.50, .455, .365), vec3(.060, .056, .050), lip); base *= .93 + .10 * noise(p * .012) + .05 * hash(floor(p * 1.5));
            base = mix(base, base * vec3(1.05, .98, .84), smoothstep(0., uSize.x, p.x) * .5);                                                 // it stood by a window for years
            float light = max(0., dot(n, L)), sky = .5 - .5 * n.y; vec3 c = base * (.26 + .95 * light + .26 * sky) * (1.06 - .30 * p.y / uSize.y);
            c += pow(max(0., dot(reflect(-L, n), vec3(0, 0, 1))), 26.) * .13 * (1. - .4 * lip);
            // the screen shines on the lip, in soft bands like lines of text
            float band = .72 + .28 * noise(vec2(p.x * .006, p.y * .05)) ; float face = clamp(.25 - dot(n.xy, normalize(uOpen.xy + uOpen.zw * .5 - p)) * -1.25, 0., 1.2);
            c += uGlow.rgb * uGlow.a * band * (lip * exp(-max(d, 0.) * .15) * (.20 + face * .8) + .035 * exp(-max(d - 20., 0.) * .06));
            float shade = smoothstep(0., 3., d); c *= mix(.25, 1., shade);
            c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c += (hash(p) - .5) * .016; float a = smoothstep(-1., .2, d); result = vec4(c * a, max(a, .72));
        }`;

    part('frame', (tools, theme) => {
        const canvas = tools.layerNode('crt-case', { tag: 'canvas', z: 30 }), beam = tools.layerNode('crt-beam', { tag: 'canvas', z: 12 }); let plastic = null;
        try { plastic = tools.shader(canvas, CASE.replace('uniform vec2 uKnobs[3];', 'uniform vec2 uKnobA, uKnobB, uKnobC;').replaceAll('uKnobs[i]', '(i == 0 ? uKnobA : i == 1 ? uKnobB : uKnobC)')); } catch (error) { console.error('[AI.duino] Phosphor:', error); }
        const chin = tools.layerNode('crt-chin', { z: 31, html: '<div class="crt-plate"><i></i>AI.duino <small>MODEL 9600</small></div><div class="crt-tape"></div><div class="crt-knob" data-name="LINES" data-set="lines"></div><div class="crt-knob" data-name="LEVEL" data-set="level"></div><i class="crt-lamp"></i><button class="crt-power" title="Switch this theme off"></button>' });
        chin.removeAttribute('aria-hidden');
        const knobs = [...chin.querySelectorAll('.crt-knob')], tape = chin.querySelector('.crt-tape'); knobs[0].style.right = '330px'; knobs[1].style.right = '205px';
        // The knobs: 0 to 100, kept for the next start
        const read = () => { try { return JSON.parse(localStorage.getItem('aiduino.themes.crt')) || {}; } catch { return {}; } }, values = { lines: 45, level: 50, ...read() };
        const turn = () => { for (const knob of knobs) knob.style.setProperty('--turn', -135 + values[knob.dataset.set] * 2.7); tools.root.style.setProperty('--crt-lines', (values.lines / 100 * .46).toFixed(3)); tools.root.style.setProperty('--crt-level', values.level); try { localStorage.setItem('aiduino.themes.crt', JSON.stringify(values)); } catch { /* fine */ } };
        tools.onDispose(() => { tools.root.style.removeProperty('--crt-lines'); tools.root.style.removeProperty('--crt-level'); }); turn();
        for (const knob of knobs) {
            const set = value => { values[knob.dataset.set] = Math.round(Math.min(100, Math.max(0, value))); turn(); };
            tools.on(knob, 'wheel', event => { event.preventDefault(); set(values[knob.dataset.set] - Math.sign(event.deltaY) * 4); }, { passive: false });
            tools.on(knob, 'dblclick', () => set(knob.dataset.set === 'lines' ? 45 : 50));
            tools.on(knob, 'pointerdown', event => { knob.setPointerCapture(event.pointerId); let last = event.clientY, value = values[knob.dataset.set]; const move = e => { value = Math.min(100, Math.max(0, value + (last - e.clientY) * .7)); last = e.clientY; set(value); }, up = () => { knob.removeEventListener('pointermove', move); knob.removeEventListener('pointerup', up); }; knob.addEventListener('pointermove', move); knob.addEventListener('pointerup', up); });
        }
        tools.on(chin.querySelector('.crt-power'), 'click', () => {
            const off = () => AIduinoThemes.apply({ base: null, layers: {}, art: {} }); if (tools.calm) return off();
            const node = document.createElement('div'); node.id = 'ai-crt-off'; node.className = 'ai-node'; node.innerHTML = '<i></i>'; document.body.append(node); setTimeout(() => node.remove(), 1500); setTimeout(off, 900);
        });

        let drawn = tools.calm ? 1 : 0, places = {};
        const frame = () => {
            const s = small(), side = s ? 26 : 44, top = s ? 22 : 38, bottom = s ? 50 : 74, inside = s ? 8 : 12, failed = tools.busy.phase === 'failure', y = innerHeight - bottom / 2 + 1;
            const at = knob => { const b = knob.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
            plastic?.draw({ uOpen: [side - inside, top - inside, innerWidth - 2 * (side - inside), innerHeight - top - bottom + 2 * inside], uGlow: failed ? [1, .42, .10, .8] : [.20, 1, .42, tools.busy.phase === 'running' ? .75 : .42], uKnobA: at(knobs[0]), uKnobB: at(knobs[1]), uKnobC: [-99, y] });
        };
        // The beam: every panel is one line that overshoots a little at its corners, and is brightest where it slows down
        const NAMES = { side: 'FILES', main: 'SKETCH', bottom: 'OUTPUT', right: 'HELP' };
        const lines = (share = drawn) => {
            const scale = Math.min(devicePixelRatio || 1, 2), W = innerWidth * scale | 0, H = innerHeight * scale | 0; if (beam.width !== W || beam.height !== H) { beam.width = W; beam.height = H; }
            const g = beam.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.font = '17px "AI VT323"'; g.textBaseline = 'middle';
            for (const [name, label] of Object.entries(NAMES)) {
                const r = places[name]; if (!r) continue; const o = small() ? 4 : 5, x = r.x - o + .5, y = r.y - o + .5, w = r.w + 2 * o - 1, h = r.h + 2 * o - 1, all = 2 * (w + h), text = r.w > 150 ? ` ${label} ` : '', wide = text ? g.measureText(text).width : 0;
                const line = (x1, y1, x2, y2, from) => { const l = Math.hypot(x2 - x1, y2 - y1), part = Math.min(1, Math.max(0, (share * all - from) / l)); if (part <= 0) return; const X = x1 + (x2 - x1) * part, Y = y1 + (y2 - y1) * part; for (const [t, a] of [[7, .07], [3.4, .16], [1.3, .95]]) { g.lineWidth = t; g.strokeStyle = `rgba(${GREEN},${a})`; g.beginPath(); g.moveTo(x1, y1); g.lineTo(X, Y); g.stroke(); } if (part < 1) { g.fillStyle = '#f2fff5'; g.shadowColor = '#5df08a'; g.shadowBlur = 16; g.beginPath(); g.arc(X, Y, 2.6, 0, 7); g.fill(); g.shadowBlur = 0; } };
                const k = 3, gap = text ? x + w - 26 - wide : 0;
                if (text) { line(x - k, y, gap, y, 0); line(gap + wide, y, x + w + k, y, gap - x + wide); } else line(x - k, y, x + w + k, y, 0);
                line(x + w, y - k, x + w, y + h + k, w); line(x + w + k, y + h, x - k, y + h, w + h); line(x, y + h + k, x, y - k, 2 * w + h);
                if (share >= 1) for (const [X, Y] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const glow = g.createRadialGradient(X, Y, 0, X, Y, 9); glow.addColorStop(0, 'rgba(230,255,238,.95)'); glow.addColorStop(.2, `rgba(${GREEN},.5)`); glow.addColorStop(1, `rgba(${GREEN},0)`); g.fillStyle = glow; g.fillRect(X - 9, Y - 9, 18, 18); }
                if (text && share > .4) { g.fillStyle = '#d9ffe4'; g.shadowColor = '#34d97a'; g.shadowBlur = 8; g.fillText(text, gap, y); g.shadowBlur = 0; }
            }
        };
        const name = () => { const label = document.querySelector('#theia-main-content-panel .p-TabBar-tab.p-mod-current .p-TabBar-tabLabel')?.textContent; if (label && tape.textContent !== label) tape.textContent = label; };
        tools.onPlaces(rects => { places = rects; frame(); lines(); name(); }); tools.every(1500, name); tools.onBusy(busy => { if (busy.progress === null || busy.phase !== 'running') frame(); }); tools.onWake(frame);
        document.fonts.load('17px "AI VT323"').then(() => lines()).catch(() => { });
        if (!tools.calm) { let time = -.75; tools.loop(step => { time += step; if (time < 0) return true; drawn = Math.min(1, time / .85); lines(); return drawn < 1; }); }
        void theme;
    });

    part('panel', tools => { for (const name of ['crt-glass', 'crt-level', 'crt-haze']) tools.layerNode(name, { z: 28 }); });

    // ----- The robot arm of light -----
    part('art', tools => {
        const art = tools.picture('<div class="ai-picture"><div id="ai-crt-burn"></div><canvas id="ai-crt-arm"></canvas></div>'), canvas = art.querySelector('canvas'), g = canvas.getContext('2d');
        art.querySelector('#ai-crt-burn').textContent = ['ROBOT SERVICE UNIT        REV 3.1', '================================', 'AXIS 1  TURN ........ OK', 'AXIS 2  SHOULDER .... OK', 'AXIS 3  ELBOW ....... OK', 'HAND ................ OK', '', '12 PARTS PLACED   0 LOST', '', 'READY.'].join('\n');
        const now = { x: 120, y: 60, z: 90 }, goal = { ...now }; let w = 0, h = 0, going = null, grip = 1, gripGoal = 1;
        const size = () => { w = Math.min(innerWidth * .62, 1150); h = Math.min(innerHeight * .92, 940); const s = Math.min(devicePixelRatio || 1, 1.5); canvas.width = w * s; canvas.height = h * s; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; g.setTransform(s, 0, 0, s, 0, 0); };
        const U = 118, F = 104;
        function draw() {
            g.clearRect(0, 0, w, h); const zoom = Math.min(w / 520, h / 400), cx = w * .60, cy = h * .80, tilt = .36, C = Math.cos(tilt), S = Math.sin(tilt);
            const at = ([x, y, z]) => { const d = 1 / (1 + (z * C - y * S) * -.00055); return [cx + x * zoom * d, cy - (y * C + z * S) * zoom * d]; };
            const paths = [], line = (...points) => paths.push(points.map(at)), ring = (cx0, y, cz, r, n = 28) => line(...Array.from({ length: n + 1 }, (_, i) => [cx0 + Math.cos(i / n * 6.2832) * r, y, cz + Math.sin(i / n * 6.2832) * r]));
            const dim = []; for (let i = -6; i <= 6; i++) { dim.push([[i * 40, 0, -240], [i * 40, 0, 240]].map(at), [[-240, 0, i * 40], [240, 0, i * 40]].map(at)); }
            const yaw = Math.atan2(now.z, now.x), reach = Math.hypot(now.x, now.z) - 26, dy = now.y - 62, D = Math.min(U + F - 2, Math.max(30, Math.hypot(reach, dy))), base = Math.atan2(dy, reach), bend = Math.acos(Math.max(-1, Math.min(1, (U * U + D * D - F * F) / (2 * U * D)))), a = base + bend;
            const side = (r, y, off) => [Math.cos(yaw) * r - Math.sin(yaw) * off, y, Math.sin(yaw) * r + Math.cos(yaw) * off];
            const E = [Math.cos(a) * U, 62 + Math.sin(a) * U], T = [Math.cos(base) * D, 62 + Math.sin(base) * D];
            ring(0, 0, 0, 52); ring(0, 12, 0, 52); for (let i = 0; i < 12; i++) { const c = Math.cos(i * .5236) * 52, s = Math.sin(i * .5236) * 52; line([c, 0, s], [c, 12, s]); } ring(0, 12, 0, 36); ring(0, 44, 0, 30); for (let i = 0; i < 8; i++) { const q = i * .7854 + yaw; line([Math.cos(q) * 36, 12, Math.sin(q) * 36], [Math.cos(q) * 30, 44, Math.sin(q) * 30]); }
            const joint = ([r, y], size, off) => { for (const o of [-off, off]) line(...Array.from({ length: 15 }, (_, i) => side(r + Math.cos(i / 14 * 6.2832) * size, y + Math.sin(i / 14 * 6.2832) * size, o))); for (let i = 0; i < 6; i++) line(side(r + Math.cos(i * 1.047) * size, y + Math.sin(i * 1.047) * size, -off), side(r + Math.cos(i * 1.047) * size, y + Math.sin(i * 1.047) * size, off)); };
            const beam = (P, Q, t1, t2, off) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1, nx = -(Q[1] - P[1]) / l, ny = (Q[0] - P[0]) / l; for (const o of [-off, off]) { line(side(P[0] + nx * t1, P[1] + ny * t1, o), side(Q[0] + nx * t2, Q[1] + ny * t2, o)); line(side(P[0] - nx * t1, P[1] - ny * t1, o), side(Q[0] - nx * t2, Q[1] - ny * t2, o)); const n = 5, z = []; for (let i = 0; i <= n; i++) { const s = i / n, t = (t1 + (t2 - t1) * s) * (i % 2 ? 1 : -1); z.push(side(P[0] + (Q[0] - P[0]) * s + nx * t, P[1] + (Q[1] - P[1]) * s + ny * t, o)); } line(...z); } };
            joint([0, 62], 20, 19); beam([0, 62], E, 15, 11, 13); joint(E, 15, 16); beam(E, T, 10, 6, 9); joint(T, 8, 10);
            const o = 5 + grip * 13; for (const k of [-1, 1]) { line(side(T[0], T[1], 0), side(T[0] + 9, T[1] - 4, k * o), side(T[0] + 26, T[1] - 4, k * o), side(T[0] + 36, T[1] - 4, k * (o - 5))); line(side(T[0] + 9, T[1] + 5, k * o), side(T[0] + 26, T[1] + 5, k * o), side(T[0] + 36, T[1] + 1, k * (o - 5))); }
            const hand = side(T[0] + 34, T[1], 0), foot = [hand[0], 0, hand[2]]; g.setLineDash([3, 6]); g.lineWidth = 1; g.strokeStyle = `rgba(${GREEN},.30)`; g.beginPath(); g.moveTo(...at(hand)); g.lineTo(...at(foot)); g.stroke(); g.setLineDash([]); ring(foot[0], 0, foot[2], 12, 16);
            const stroke = list => { g.beginPath(); for (const points of list) points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
            g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1; g.strokeStyle = `rgba(${GREEN},.13)`; stroke(dim); g.lineWidth = 5.5; g.strokeStyle = `rgba(${GREEN},.13)`; stroke(paths); g.lineWidth = 1.35; g.strokeStyle = `rgba(${GREEN},.86)`; stroke(paths);
            g.fillStyle = `rgba(${GREEN},.6)`; g.font = '18px "AI VT323"'; const [tx, ty] = at(hand); g.fillText(`X${String(Math.round(hand[0])).padStart(5)} Y${String(Math.round(hand[1])).padStart(4)}`, tx - 30, ty - 46);
        }
        const run = () => { if (going?.going || tools.light) return; let wait = 0; going = tools.loop(step => {
            wait += step; if (wait < 1 / 32) return true; const k = 1 - Math.exp(-wait * 5.5); wait = 0; let left = 0;
            for (const axis of ['x', 'y', 'z']) { const d = goal[axis] - now[axis]; now[axis] += d * k; left += Math.abs(d); } grip += (gripGoal - grip) * k * 1.6; draw(); return left > .6 || Math.abs(gripGoal - grip) > .02 || tools.busy.phase === 'running'; }); };
        const point = (x, y) => { const px = x / innerWidth, py = y / innerHeight; goal.x = -125 + px * 290; goal.y = Math.max(6, 215 - py * 215); goal.z = 70 + 60 * Math.sin(px * 3); if (!tools.calm) run(); };
        size(); draw(); tools.on(window, 'resize', () => { size(); draw(); }); document.fonts.load('18px "AI VT323"').then(draw).catch(() => { });
        let last = 0; tools.on(window, 'pointermove', event => { if (event.timeStamp - last > 60) { last = event.timeStamp; point(event.clientX, event.clientY); } }, { passive: true });
        const typed = () => { const caret = document.querySelector('#theia-main-content-panel .monaco-editor.focused .cursors-layer > .cursor')?.getBoundingClientRect(); if (caret) { point(caret.x, caret.y); gripGoal = gripGoal ? 0 : 1; } }; tools.on(window, 'keydown', () => requestAnimationFrame(typed), true);
        tools.onBusy(busy => { if (busy.phase === 'running') { goal.x = 60 + 120 * Math.sin((busy.progress ?? 0) * 25); goal.y = 40 + 60 * Math.abs(Math.cos((busy.progress ?? 0) * 25)); goal.z = 110; gripGoal = gripGoal ? 0 : 1; if (!tools.calm) run(); } });
    });

    // ----- What the cursor leaves behind on the glass -----
    part('caret', tools => {
        if (!window.monaco?.editor) return; const seen = new WeakSet();
        const follow = editor => { if (seen.has(editor)) return; seen.add(editor); let before = null; const listener = editor.onDidChangeCursorPosition(() => {
            const layer = editor.getContainerDomNode()?.querySelector('.cursors-layer'), caret = layer?.querySelector('.cursor'); if (!caret || tools.calm) return; const place = { top: caret.style.top, left: caret.style.left, width: caret.offsetWidth, height: caret.offsetHeight };
            if (before && (before.top !== place.top || before.left !== place.left) && layer.querySelectorAll('.crt-trail').length < 14) { const ghost = document.createElement('i'); ghost.className = 'crt-trail'; Object.assign(ghost.style, { top: before.top, left: before.left, width: `${before.width}px`, height: `${before.height}px` }); layer.append(ghost); setTimeout(() => ghost.remove(), 720); } before = place; }); tools.onDispose(() => listener.dispose()); };
        window.monaco.editor.getEditors().forEach(follow); const more = window.monaco.editor.onDidCreateEditor(follow); tools.onDispose(() => more.dispose());
    });

    part('upload', tools => {
        const box = tools.layerNode('crt-job', { z: 27 }), roll = tools.layerNode('crt-roll', { z: 26 }), kick = name => { roll.className = 'ai-node'; void roll.offsetWidth; roll.className = `ai-node ${name}`; };
        tools.onBusy(busy => {
            const { phase, kind, progress } = busy, up = kind === 'upload'; box.classList.toggle('on', phase !== 'idle'); box.classList.toggle('bad', phase === 'failure'); if (phase === 'idle') return;
            const cells = 40, full = Math.round((phase === 'success' ? 1 : progress ?? 0) * cells), bytes = Math.round((progress ?? 0) * 32256).toString(16).toUpperCase().padStart(4, '0'), bar = '█'.repeat(full) + '░'.repeat(cells - full);
            const [head, foot] = phase === 'running' ? [up ? 'SENDING TO THE BOARD' : 'TRANSLATING THE SKETCH', progress === null ? 'PLEASE STAND BY' : `ADDRESS ${bytes}      ${String(Math.round(progress * 100)).padStart(3)} %`] : phase === 'success' ? [up ? 'BOARD HAS TAKEN OVER' : 'NO COMPLAINTS', 'OK'] : ['?ERROR', 'LOOK AT THE OUTPUT BELOW'];
            box.innerHTML = ''; const b = document.createElement('b'); b.textContent = head; box.append(b, `\n${bar}\n${foot}`);
            if (phase === 'failure' && !tools.calm) kick('on'); if (phase === 'success' && !tools.calm) kick('good');
        });
    });

    part('ambient', tools => { tools.layerNode('crt-hum', { z: 27 }); });

    part('sounds', tools => {
        tools.on(document, 'keydown', () => { tools.noise(.018, .05, 2200 + Math.random() * 900); }, true);
        tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.crt-power')) { tools.noise(.05, .22, 700); tools.tone([15000, 60], .5, .02); } else if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) tools.tone(960, .06, .04, 'square'); }, true);
        let last = 0; tools.onBusy(busy => { if (busy.phase === 'running' && performance.now() - last > 110) { last = performance.now(); tools.tone(Math.random() < .5 ? 1200 : 2200, .07, .018, 'square'); } if (busy.phase === 'success') { tools.tone(880, .09, .04, 'square'); tools.tone(1320, .16, .04, 'square', .1); } if (busy.phase === 'failure') tools.tone(140, .5, .06, 'square'); });
    });

    part('extras', tools => { if (tools.calm || AIduinoThemes.trying) return; const node = tools.layerNode('crt-on', { z: 29 }); tools.after(1400, () => node.remove()); });
})();
