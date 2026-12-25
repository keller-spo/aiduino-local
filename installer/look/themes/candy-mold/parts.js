(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('candy-mold', layer, build);
    part('art', tools => { tools.picture(); });

    // One tray of soft rubber. Every panel is a place in it, with a rounded lip around. The light comes from the top left.
    const TRAY = lib => `${lib.noise}${lib.box}${lib.point}
        float air(vec2 p) { float d = 1e4; for (int i = 0; i < uCount; i++) d = min(d, box(p, uRects[i], uCuts[i].x)); return d; }
        float height(vec2 p) { float d = air(p), out_ = min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y));
            float lip = 1. - pow(clamp(abs(d - 5.) / 5., 0., 1.), 2.4); lip = max(lip, 0.) * 3.4; float edge = 5. * (1. - pow(clamp(1. - out_ / 9., 0., 1.), 2.)); return lip * smoothstep(-.5, 1., d) + edge; }
        void main() { vec2 p = at(); float d = air(p), a = smoothstep(-.5, .5, d); if (a <= 0.) { result = vec4(0.); return; }
            float e = .8; vec3 n = normalize(vec3(height(p - vec2(e, 0)) - height(p + vec2(e, 0)), height(p - vec2(0, e)) - height(p + vec2(0, e)), 2. * e * 1.5)), L = normalize(vec3(-.40, -.70, .75));
            float light = dot(n, L); vec3 r = reflect(vec3(0, 0, -1), n); vec3 k = mix(vec3(.80, .33, .47), vec3(1., .765, .835), smoothstep(-.05, .86, light)); k += vec3(1., .95, .97) * .55 * pow(max(0., dot(r, L)), 18.); k += vec3(.06, .03, .04) * light;
            k += (noise(p * 1.7) - .5) * .012; float under = 1. - .16 * (1. - smoothstep(0., 3., d)); k *= under; result = vec4(clamp(k, 0., 1.) * a, a); }`;
    part('frame', tools => { tools.metal('cm-tray', { z: 12 }, TRAY(tools.GLSL), { boxes: places => [tools.rect('#left-arduino-toolbar'), tools.rect('#right-arduino-toolbar'), ...['side', 'main', 'right', 'bottom'].map(name => places[name]), places.status].filter(Boolean).map(box => ({ ...box, cut: [box.h < 60 ? 16 : 12, 0, 0, 0] })) }); });
    const HEART = 'polygon(50% 100%,18% 72%,4% 50%,1% 32%,8% 16%,22% 8%,36% 11%,50% 26%,64% 11%,78% 8%,92% 16%,99% 32%,96% 50%,82% 72%)', STAR = 'polygon(50% 2%,57% 8%,66% 30%,90% 33%,98% 40%,93% 48%,76% 63%,81% 88%,76% 97%,67% 96%,50% 85%,33% 96%,24% 97%,19% 88%,24% 63%,7% 48%,2% 40%,10% 33%,34% 30%,43% 8%)', BOLT = 'polygon(62% 0,70% 3%,58% 38%,84% 40%,86% 48%,38% 100%,30% 97%,42% 60%,16% 58%,14% 50%)', DOT = 'circle(46%)', SHELL = 'polygon(50% 100%,38% 94%,34% 82%,20% 84%,8% 76%,8% 62%,18% 52%,8% 42%,8% 28%,20% 20%,34% 24%,38% 8%,50% 2%,62% 8%,66% 24%,80% 20%,92% 28%,92% 42%,82% 52%,92% 62%,92% 76%,80% 84%,66% 82%,62% 94%)';
    part('upload', tools => {
        const shapes = [[HEART, '#ff4d8d'], [STAR, '#ff9f43'], [SHELL, '#a78bfa'], [BOLT, '#22c7e0'], [HEART, '#a78bfa'], [DOT, '#ff4d8d'], [STAR, '#22c7e0'], [SHELL, '#ff9f43']];
        tools.job('cm-job', { verify: 'Checking', upload: 'Filling the mould', good: ['Checked, all good', 'On the board'], bad: 'One broke. Look below' }, `<b data-name></b><i data-state></i><p>${shapes.map(([shape, color], n) => `<u style="--s:${shape};--s2:${shape};--c:${color};--n:${n}"></u>`).join('')}</p>`, (busy, node) => {
            const all = [...node.querySelectorAll('u')], full = busy.phase === 'success' ? 8 : Math.floor((busy.progress ?? 0) * 8 + .001); all.forEach((one, n) => { if (busy.phase !== 'failure') { one.classList.toggle('in', n < full); one.classList.remove('broken'); } }); if (busy.phase === 'failure') all.filter(one => one.classList.contains('in')).at(-1)?.classList.add('broken'); });
    });
    part('ambient', tools => { if (!tools.calm) tools.layerNode('cm-sun', { under: true, z: -2 }); });
    part('sounds', tools => { tools.on(document, 'pointerdown', event => { if (event.target.closest?.('.theia-button, .arduino-tool-item, .p-TabBar-tab')) tools.tone([240, 170], .07, .07); }, true); tools.onBusy(busy => { if (busy.phase === 'success') [523, 659, 784, 1047].forEach((tone, i) => tools.tone([tone, tone * 1.01], .09, .07, 'sine', i * .06)); if (busy.phase === 'failure') tools.tone([220, 110], .25, .09); }); });
    part('extras', tools => { tools.splash('cm-start', 1500, '<b>Candy Mold</b>'); });
})();
