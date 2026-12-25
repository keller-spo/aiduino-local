(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('morning-dew', layer, build);
    part('art', tools => {
        tools.picture(); });
    // Tubes of glass with water: how high the water stands is a number between 0 and 1
    const TUBES = lib => `${lib.noise}${lib.box}${lib.point} uniform float uLevel, uMove, uWarm;
        void main() { vec2 p = at(); float best = 1e5, inner = 1e5; int who = 0; for (int i = 0; i < uCount; i++) { float d = box(p, uRects[i], uCuts[i].x); if (d < best) { best = d; who = i; } } float r = uCuts[0].y, d = best - r; float t = abs(d) / r; if (t > 1.) { float s = smoothstep(r * 2.1, r, abs(d)) * .22; result = vec4(0., .12, .10, 1.) * s; result.a = s; return; }
            float n = d / r, z = sqrt(1. - n * n); vec4 b = uRects[who]; float bottom = b.y + b.w + r * 2., tall = b.w + r * 4., level = bottom - tall * uLevel + sin(p.x * .05 + uMove * 2.) * 1.6 + sin(p.y * .02) * 0.; float wet = smoothstep(-1.2, 1.2, p.y - level);
            vec2 g = vec2(box(p + vec2(1, 0), b, uCuts[who].x) - box(p - vec2(1, 0), b, uCuts[who].x), box(p + vec2(0, 1), b, uCuts[who].x) - box(p - vec2(0, 1), b, uCuts[who].x)); g = normalize(g + 1e-5); vec3 N = vec3(g * n, z); vec3 L = normalize(vec3(-.4, -.8, .5));
            vec3 water = mix(vec3(.10, .62, .88), vec3(.45, .90, 1.), .5 + .5 * n * g.y); water = mix(water, vec3(.95, .35, .22), uWarm); vec3 c = mix(vec3(.90, 1., .98), water, wet); float a = mix(.26, .74, wet); a += .34 * smoothstep(.62, 1., t); c = mix(c, vec3(.12, .48, .40), .55 * smoothstep(.86, 1., t));
            float s = pow(max(0., dot(reflect(vec3(0, 0, -1), N), L)), 26.) ; float line = smoothstep(.16, .05, abs(dot(N.xy, normalize(vec2(-.45, -.9))) - .62)) * .8; c = mix(c, vec3(1.), clamp(s + line, 0., 1.)); a = max(a, clamp(s + line, 0., 1.)); c += .16 * wet * smoothstep(0., 1., dot(N, -L));
            // Air on its way up, only in the upright tubes and only in water
            if (abs(g.x) > .8 && wet > .5) { float lane = floor((p.y + uMove * 34.) / 46.), h = hash(vec2(lane, float(who) + step(0., g.x) * 9.)); vec2 q = vec2(n * r * sign(g.x) - (h - .5) * r * .8, mod(p.y + uMove * 34., 46.) - 23.); float R = 1.2 + 2.2 * h, k = length(q); if (h > .35 && k < R) { c = mix(c, vec3(1.), .35 + .6 * smoothstep(R * .55, R, k)); a = max(a, .9); } }
            a *= smoothstep(1., .9, t); result = vec4(c * a, a); }`;
    part('frame', tools => {
        const state = { uLevel: .34, uMove: 0, uWarm: 0 }; let going = null; const r = () => innerHeight <= 820 ? 4 : 6;
        const tubes = tools.metal('md-tubes', { z: 12 }, TUBES(tools.GLSL), { boxes: places => ['side', 'main', 'right', 'bottom'].map(name => places[name] && { ...places[name], cut: [10, r(), 0, 0] }), values: () => state });
        tools.onBusy(busy => { if (tools.calm) { state.uWarm = busy.phase === 'failure' ? 1 : 0; state.uLevel = busy.phase === 'running' ? busy.progress ?? .3 : busy.phase === 'success' ? 1 : .34; tubes.draw(); return; } if (going?.going) return; going = tools.loop(step => { const { phase, progress } = tools.busy, goal = phase === 'running' ? .08 + .92 * (progress ?? .2) : phase === 'success' ? 1 : phase === 'failure' ? .5 : .34; state.uMove += step * (phase === 'running' ? 2.4 : 1); state.uLevel += (goal - state.uLevel) * (1 - Math.exp(-step * 5)); state.uWarm += ((phase === 'failure' ? 1 : 0) - state.uWarm) * (1 - Math.exp(-step * 7)); tubes.draw(); return phase !== 'idle' || Math.abs(goal - state.uLevel) > .004 || state.uWarm > .02; }); });
    });
    part('upload', tools => { tools.job('md-job', { verify: 'Looking closely', upload: 'Watering the board', good: ['Clear and clean', 'It grows!'], bad: 'A weed in the output' }, '<u></u><i data-state></i><b data-name></b>'); });
    part('ambient', tools => { if (tools.calm || tools.light) return; tools.layerNode('md-bubbles', { under: true, z: -2, html: Array.from({ length: 7 }, (_, i) => { const s = 14 + (i * 37) % 40; return `<i style="left:${48 + (i * 23) % 50}%;width:${s}px;height:${s}px;animation-duration:${19 + (i * 7) % 15}s;animation-delay:-${i * 5}s"></i>`; }).join('') }); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) tools.tone([900, 1900], .06, .06); }, true); tools.onBusy(busy => { if (busy.phase === 'success') [784, 988, 1175, 1568].forEach((p, i) => tools.tone(p, .8, .035, 'sine', i * .09)); if (busy.phase === 'failure') tools.tone([500, 260], .35, .06); }); });
    part('extras', tools => { tools.splash('md-hello', 1650); });
})();
