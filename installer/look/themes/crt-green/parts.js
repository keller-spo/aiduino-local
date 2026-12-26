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

    // ----- Clouds in a room of lines: a still picture, the tube around it does the living -----
    part('art', tools => { tools.photo({ y: .47 }); });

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
