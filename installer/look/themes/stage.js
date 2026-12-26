/*
 * AI.duino Plus - Tools for the moving parts of a theme (Apache License 2.0)
 *
 * Every part gets its own set of tools. Whatever it makes with them (pictures, timers, listeners)
 * is gone as soon as the layer is switched off, so a theme cannot leave anything behind.
 */
(() => {
    'use strict';
    const root = document.documentElement, $ = selector => document.querySelector(selector);
    // The panel on the right (Claude Code, Local AI) is missing here on purpose: no theme may draw around it
    const PANELS = {
        toolbar: '#theia-top-panel', side: '#theia-left-content-panel', main: '#theia-main-content-panel',
        bottom: '#theia-bottom-content-panel', status: '#theia-statusBar'
    };

    // ----- Where the panels are -----
    let rects = {}, width = 0, height = 0, on = false, queued = false, watched = new Set();
    const placed = new Set();
    const observer = new ResizeObserver(() => queue());
    const queue = () => { if (!queued && on) { queued = true; requestAnimationFrame(() => { queued = false; look(); }); } };
    function look(force) {
        if (!on) return;
        const next = {};
        for (const [name, selector] of Object.entries(PANELS)) {
            const node = $(selector); if (!node) continue;
            if (!watched.has(node)) { watched.add(node); observer.observe(node); }
            const box = node.getBoundingClientRect();
            if (box.width < 8 || box.height < 8 || node.classList.contains('p-mod-hidden')) continue;
            // The bottom panel keeps the space above it inside of itself, as a border
            const top = name === 'bottom' ? parseFloat(getComputedStyle(node).borderTopWidth) || 0 : 0;
            next[name] = { x: box.x, y: box.y + top, w: box.width, h: box.height - top };
        }
        const same = !force && width === innerWidth && height === innerHeight && JSON.stringify(next) === JSON.stringify(rects);
        if (same) return;
        rects = next; width = innerWidth; height = innerHeight;
        for (const listener of [...placed]) try { listener(rects); } catch (error) { console.error('[AI.duino] Themes:', error); }
    }
    // The panels take a moment to follow the window, so there is a second look when it is quiet again
    let settled = 0; addEventListener('resize', () => { queue(); clearTimeout(settled); settled = setTimeout(queue, 350); });

    // ----- Where code stands. A picture is composed around it: quiet under the code, loud beside it. -----
    const pages = new Map(), turned = new Set(), sizes = new ResizeObserver(() => turned.forEach(listener => listener()));
    /** end: where the letters end, in points from the left of the editor. Answers where the loud part of the picture may start. */
    function code(host, end) {
        const width = host.clientWidth, old = pages.get(host); if (!width) return old?.edge ?? 0;
        let edge = width < 620 ? width : Math.round(Math.min(width * .70, Math.max(width * .37, end + 34)) / 8) * 8;
        // Shorter lines do not pull the edge back at once, otherwise it would swing with every word
        if (old && old.width === width && edge < old.edge && old.edge - edge < width * .08) edge = old.edge;
        if (!old) sizes.observe(host); if (old?.edge !== edge || old.width !== width) { pages.set(host, { edge, width }); turned.forEach(listener => listener()); }
        return edge;
    }

    /** The same place in points of the window, for the editor that is open. Pictures get it as uEdge. */
    const edge = () => { for (const host of document.querySelectorAll('#theia-main-content-panel > .theia-editor')) { const box = host.getBoundingClientRect(); if (box.width > 60 && pages.has(host)) return Math.round(box.x + pages.get(host).edge); } const main = rects.main; return Math.round(main ? main.x + main.w * .42 : innerWidth * .5); };

    // ----- What Arduino IDE is doing: verify, upload, success, failure -----
    const busy = {
        kind: null, phase: 'idle', progress: null, listeners: new Set(), timer: 0,
        set(phase, kind = busy.kind) {
            clearTimeout(busy.timer);
            busy.phase = phase; busy.kind = kind;
            if (phase === 'running') busy.progress = null;
            for (const name of ['running', 'success', 'failure']) root.classList.toggle(`ai-${name}`, on && phase === name);
            if (on && kind && phase !== 'idle') root.dataset.aiBusy = kind; else delete root.dataset.aiBusy;
            if (phase === 'idle' || phase === 'running') root.style.removeProperty('--ai-progress');
            for (const listener of [...busy.listeners]) try { listener(busy); } catch (error) { console.error('[AI.duino] Themes:', error); }
            if (phase === 'success' || phase === 'failure') busy.timer = setTimeout(() => busy.set('idle', null), 4200);
        },
        step(progress) {
            if (busy.phase !== 'running') return;
            busy.progress = Math.max(busy.progress ?? 0, Math.min(1, progress)); if (on) root.style.setProperty('--ai-progress', busy.progress);
            for (const listener of [...busy.listeners]) listener(busy);
        },
        /** For the button in the Themes tab: shows the effect without a board */
        async play(good = true, kind = 'upload', time = 3200) {
            if (busy.phase === 'running') return;
            busy.set('running', kind);
            for (let i = 1; i <= 24; i++) { await new Promise(resolve => setTimeout(resolve, time / 24)); busy.step(i / 24 * (good ? 1 : .62)); }
            busy.set(good ? 'success' : 'failure');
        }
    };

    // ----- Asleep while nobody looks: hidden windows cost nothing -----
    const calm = () => root.classList.contains('ai-calm'), light = () => root.classList.contains('ai-light');
    const wake = new Set();
    const asleep = () => { root.classList.toggle('ai-asleep', on && document.hidden); root.classList.toggle('ai-away', on && !document.hasFocus()); for (const listener of [...wake]) listener(); };
    document.addEventListener('visibilitychange', asleep); addEventListener('blur', () => setTimeout(asleep)); addEventListener('focus', asleep);

    /**
     * A picture that a small program on the graphics card draws. Null if there is no such card.
     * The previews of the Themes tab only borrow the card for a moment, because a browser allows about 16 of these programs at once.
     */
    function shader(canvas, source) {
        const borrowed = !!window.AIduinoThemes?.preview; let gl = null, program = null, places = null, target = canvas, timer = 0, last = null;
        const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
        const place = name => { if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name)); return places.get(name); };
        function open() {
            if (borrowed) target = document.createElement('canvas');
            gl = target.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: borrowed }); if (!gl) return false;
            program = gl.createProgram(); places = new Map();
            gl.attachShader(program, make(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
            gl.attachShader(program, make(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;out vec4 result;uniform vec2 uSize;uniform float uScale,uTime;uniform vec4 uRects[8],uCuts[8];uniform int uCount;\n${source}`));
            gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
            gl.useProgram(program); gl.bindVertexArray(gl.createVertexArray()); return true;
        }
        const close = () => { clearTimeout(timer); gl?.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; };
        if (!open()) return null;
        // After the computer has slept the card may have forgotten everything
        const lost = event => event.preventDefault(), back = () => { if (open() && last) tool.draw(last); };
        if (!borrowed) { canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back); }
        const tool = {
            /** values: numbers, lists of 2 to 4 numbers, or a longer list for an array of vec4; boxes: [{ x, y, w, h, cut: [4 corners] }] in points of the page */
            draw(all) {
                last = all; if (!gl && !open()) return; const { boxes = [], scale = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight, ...values } = all;
                const W = Math.max(1, Math.round(w * scale)), H = Math.max(1, Math.round(h * scale));
                if (target.width !== W || target.height !== H) { target.width = W; target.height = H; }
                gl.viewport(0, 0, W, H); gl.uniform2f(place('uSize'), w, h); gl.uniform1f(place('uScale'), scale); gl.uniform1i(place('uCount'), Math.min(8, boxes.length));
                if (boxes.length) { gl.uniform4fv(place('uRects[0]'), boxes.slice(0, 8).flatMap(b => [b.x, b.y, b.w, b.h])); gl.uniform4fv(place('uCuts[0]'), boxes.slice(0, 8).flatMap(b => b.cut ?? [0, 0, 0, 0])); }
                for (const [name, value] of Object.entries(values)) typeof value === 'number' ? gl.uniform1f(place(name), value) : value.length > 4 ? gl.uniform4fv(place(`${name}[0]`), value) : gl[`uniform${value.length}f`](place(name), ...value);
                gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
                if (borrowed) { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } const g = canvas.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(target, 0, 0); clearTimeout(timer); timer = setTimeout(close, 1200); }
            },
            free() { if (!borrowed) { canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back); } close(); }
        };
        return tool;
    }

    /** Pieces that many programs for the graphics card need */
    const GLSL = {
        noise: 'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}',
        box: 'float box(vec2 p,vec4 r,float c){vec2 q=abs(p-r.xy-r.zw*.5)-r.zw*.5+c;return length(max(q,0.))+min(max(q.x,q.y),0.)-c;}',
        // Distance to the nearest opening, above 0 is frame. round: uCuts.x of each opening
        holes: 'float holes(vec2 p){float d=1e5;for(int i=0;i<uCount;i++)d=min(d,box(p,uRects[i],uCuts[i].x));return d;}float rim(vec2 p){return min(min(p.x,p.y),min(uSize.x-p.x,uSize.y-p.y));}',
        point: 'vec2 at(){return vec2(gl_FragCoord.x,uSize.y*uScale-gl_FragCoord.y)/uScale;}'
    };
    const sound = { context: null, get() { return sound.context ??= new AudioContext(); } };

    window.AIduinoStage = {
        busy, get rects() { return rects; }, measure: () => { queued = false; on && requestAnimationFrame(() => look(true)); }, now: () => look(true),
        start() { on = true; asleep(); look(); }, refresh() { look(true); for (const listener of [...wake]) listener(); },
        stop() { on = false; rects = {}; watched.clear(); observer.disconnect(); root.classList.remove('ai-asleep', 'ai-away', 'ai-running', 'ai-success', 'ai-failure'); delete root.dataset.aiBusy; },
        GLSL, code,
        /** One set for one layer of one theme */
        tools(layer) {
            const undo = [], tools = {
                layer, root, busy, GLSL, get rects() { return rects; }, get calm() { return calm(); }, get light() { return light(); }, get edge() { return edge(); },
                onDispose(end) { undo.push(end); },
                dispose() { while (undo.length) try { undo.pop()(); } catch (error) { console.error('[AI.duino] Themes:', error); } },
                /** An element over (or, with under, behind) the whole window. It never catches a click. */
                layerNode(name, { under = false, tag = 'div', html = '', z = under ? -1 : 900 } = {}) {
                    const node = document.createElement(tag);
                    node.id = `ai-${name}`; node.className = 'ai-node'; node.style.zIndex = z; node.innerHTML = html; node.setAttribute('aria-hidden', 'true');
                    document.body.append(node); undo.push(() => node.remove());
                    return node;
                },
                /** The background picture: #ai-art with .ai-picture inside. Blur and strength come from the sliders. */
                picture(html = '<div class="ai-picture"></div>') { return tools.layerNode('art', { under: true, html }); },
                /**
                 * A picture that is composed for the editor panel: its right side lies on the right side of the panel, y says which part stays when the panel is flat (0 = top, 1 = bottom).
                 * over(html) gives a layer that lies exactly on the picture, so that 50% is the middle of the picture however it is cropped.
                 */
                photo({ y = .5, x = 1, ratio = 16 / 9 } = {}) {
                    const art = tools.picture(), picture = art.firstElementChild, layers = new Set(); let size = null; picture.style.overflow = 'hidden'; picture.style.backgroundPosition = `${x * 100}% ${y * 100}%`;
                    const fit = () => {
                        const m = rects.main ?? { x: 0, y: 0, w: innerWidth, h: innerHeight }; Object.assign(picture.style, { inset: 'auto', left: `${m.x}px`, top: `${m.y}px`, width: `${m.w}px`, height: `${m.h}px` });
                        const w = Math.max(m.w, m.h * ratio), h = w / ratio; size = { x: (m.w - w) * x, y: (m.h - h) * y, w, h }; for (const { node, draw } of layers) { Object.assign(node.style, { left: `${size.x}px`, top: `${size.y}px`, width: `${w}px`, height: `${h}px` }); draw?.(size); }
                    }; tools.onPlaces(fit); fit(); tools.on(window, 'resize', fit);
                    return { art, picture, get size() { return size; }, /** Lays a node of w x h points onto a slanted surface of the picture, like a screen. at: its four corners (0 to 1 of the picture), from the top left clockwise. */
                        screen(node, w, h, at) {
                            Object.assign(node.style, { position: 'absolute', left: 0, top: 0, width: `${w}px`, height: `${h}px`, transformOrigin: '0 0' });
                            const put = size => { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = at.map(([x, y]) => [x * size.w, y * size.h]), a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, n = a * e - b * d, g = (c * e - b * f) / n, k = (a * f - c * d) / n; node.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`; };
                            this.over('', put).append(node); put(size); return node;
                        },
                        over(html = '', draw = null) { const node = document.createElement('div'); node.className = 'ai-over-picture'; node.style.position = 'absolute'; node.innerHTML = html; picture.append(node); layers.add({ node, draw }); fit(); return node; } };
                },
                /**
                 * Makes one part of a photo move: fire, water, northern lights. data: that part as a data address, x y w h: where it lies in the picture (0 to 1).
                 * source: vec4 paint(vec2 q) with q from 0 to 1, y down. pic(q) is the photo, soft(q, size) fades to the still photo at the rim. Nothing happens with reduced motion or in performance mode.
                 */
                alive(photo, data, { x, y, w, h, fps = 20, sharp = 1, blend = 'normal', values = () => ({}) }, source) {
                    if (calm() || light()) return null; let program = null, seconds = Math.random() * 100, spots = {};
                    const canvas = document.createElement('canvas'); canvas.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;mix-blend-mode:${blend}`; const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
                    const pictures = [data].flat().map(source => { const one = new Image(); one.src = source; return one; }); Promise.all(pictures.map(one => one.decode())).then(() => { if (!canvas.isConnected) return;
                        const text = `#version 300 es\nprecision highp float;out vec4 result;uniform sampler2D uPic,uPic2;uniform vec2 uSize;uniform float uTime;uniform vec4 uMore;${GLSL.noise}vec4 pic(vec2 q){return texture(uPic,q);}vec4 pic2(vec2 q){return texture(uPic2,q);}float soft(vec2 q,float s){vec2 e=min(q,1.-q);return smoothstep(0.,s,e.x)*smoothstep(0.,s,e.y);}${source}void main(){vec2 q=gl_FragCoord.xy/uSize;q.y=1.-q.y;vec4 c=paint(q);result=vec4(c.rgb*c.a,c.a);}`;
                        const make = (kind, code) => { const part = gl.createShader(kind); gl.shaderSource(part, code); gl.compileShader(part); if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) console.error('[AI.duino] Themes:', gl.getShaderInfoLog(part)); return part; };
                        program = gl.createProgram(); gl.attachShader(program, make(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}')); gl.attachShader(program, make(gl.FRAGMENT_SHADER, text)); gl.linkProgram(program); gl.useProgram(program);
                        for (const name of ['uSize', 'uTime', 'uMore']) spots[name] = gl.getUniformLocation(program, name); pictures.forEach((picture, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.uniform1i(gl.getUniformLocation(program, unit ? 'uPic2' : 'uPic'), unit); for (const [key, how] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, how); });
                    }).catch(error => console.error('[AI.duino] Themes:', error));
                    photo.over('', size => { const s = Math.min(devicePixelRatio || 1, 1.5) * sharp; canvas.width = Math.max(2, Math.round(size.w * w * s)); canvas.height = Math.max(2, Math.round(size.h * h * s)); }).append(canvas);
                    tools.every(1000 / fps, () => { if (!program || root.classList.contains('ai-away')) return; seconds += 1 / fps; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(spots.uSize, canvas.width, canvas.height); gl.uniform1f(spots.uTime, seconds); gl.uniform4fv(spots.uMore, [...(values().uMore ?? []), 0, 0, 0, 0].slice(0, 4)); gl.drawArrays(gl.TRIANGLES, 0, 3); });
                    undo.push(() => { gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); }); return { canvas, get seconds() { return seconds; } };
                },
                /**
                 * Night sky: a few stars that twinkle and, now and then, a shooting star. where(x, y) says if a place (0 to 1 of the picture) is sky. photo: from tools.photo, or nothing for the whole window.
                 */
                sky(photo, { where = () => true, stars = 26, color = '#dfe9ff', every = 26, slope = .42 } = {}) {
                    if (calm() || light()) return null; const canvas = document.createElement('canvas'); let W = 1, H = 1, time = 0, next = 5 + Math.random() * 8, fall = null, list = [];
                    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; const g = canvas.getContext('2d'), size = box => { W = canvas.width = Math.max(2, Math.round(box.w)); H = canvas.height = Math.max(2, Math.round(box.h)); };
                    if (photo) photo.over('', size).append(canvas); else { const node = tools.layerNode('sky', { under: true, z: -2 }); node.append(canvas); const fit = () => size({ w: innerWidth, h: innerHeight }); fit(); tools.on(window, 'resize', fit); }
                    for (let i = 0; i < 900 && list.length < stars; i++) { const x = Math.random(), y = Math.random(); if (where(x, y)) list.push({ x, y, r: .5 + Math.random() * 1.1, p: Math.random() * 7, v: .5 + Math.random() * 1.3 }); }
                    tools.every(66, () => { if (root.classList.contains('ai-away')) return; time += .066; g.clearRect(0, 0, W, H); g.fillStyle = color; for (const s of list) { const a = Math.max(0, Math.sin(time * s.v + s.p)) ** 6; if (a < .04) continue; g.globalAlpha = a * .85; g.beginPath(); g.arc(s.x * W, s.y * H, s.r * (1 + a * .5), 0, 7); g.fill(); g.globalAlpha = a * .35; g.fillRect(s.x * W - 5 * s.r, s.y * H - .4, 10 * s.r, .8); g.fillRect(s.x * W - .4, s.y * H - 5 * s.r, .8, 10 * s.r); }
                        if (!fall && time > next) for (let i = 0; i < 40; i++) { const x = .1 + Math.random() * .85, y = Math.random() * .5, left = Math.random() < .5 ? -1 : 1, long = .16 + Math.random() * .14; if (where(x, y) && where(x + left * long, y + long * slope)) { fall = { x, y, left, long, t: 0 }; break; } } if (!fall && time > next) next = time + 4;
                        if (fall) { fall.t += .066 / .75; const t = fall.t, head = Math.min(1, t), tail = Math.max(0, t - .45), at = k => [(fall.x + fall.left * fall.long * k) * W, (fall.y + fall.long * slope * k) * H], [x0, y0] = at(tail), [x1, y1] = at(head), line = g.createLinearGradient(x0, y0, x1, y1); line.addColorStop(0, 'transparent'); line.addColorStop(1, color); g.globalAlpha = Math.max(0, Math.min(1, 1.45 - t)); g.strokeStyle = line; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); if (t > 1.45) { fall = null; next = time + every * (.6 + Math.random() * .9); } }
                        g.globalAlpha = 1; }); return { shoot: () => { next = 0; } };
                },
                /** The picture moves over by this part of the width of Claude Code when that is open, and back when it is put aside (base.css) */
                slide(art, part) { if (part) { art.firstElementChild.classList.add('ai-slide'); art.firstElementChild.style.setProperty('--glide', part); } },
                /** The background picture as a program for the graphics card, drawn once for every window size. uEdge: where code ends, in points. fallback: what to show without a graphics card. */
                scene(source, values = () => ({}), { sharp = 1, fallback = 'none', slide } = {}) {
                    const art = tools.picture('<div class="ai-picture"><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>'), canvas = art.querySelector('canvas'); let program = null; tools.slide(art, slide);
                    try { program = tools.shader(canvas, source); } catch (error) { console.error('[AI.duino] Themes:', error); } if (!program) { canvas.remove(); art.firstElementChild.style.background = fallback; }
                    const draw = () => program?.draw({ uEdge: edge(), ...values(), scale: Math.min(devicePixelRatio || 1, sharp) }); draw(); tools.onWake(draw); tools.on(window, 'resize', draw); if (source.includes('uEdge')) tools.onEdge(draw); return { art, canvas, draw };
                },
                /** The background picture drawn with paint(g, width, height, edge, right), once for every window size. edge: where code ends.
                 *  right: where the sketch ends and Claude Code begins. Who asks for it is drawn again while Claude Code comes and goes, and can arrange and scale everything for the space that is left. */
                drawing(paint, { slide } = {}) {
                    const art = tools.picture('<div class="ai-picture"><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>'), canvas = art.querySelector('canvas'), g = canvas.getContext('2d'); tools.slide(art, slide);
                    const draw = () => { const s = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(innerWidth * s); canvas.height = Math.round(innerHeight * s); g.setTransform(s, 0, 0, s, 0, 0); g.save(); paint(g, innerWidth, innerHeight, edge(), right); g.restore(); };
                    let right = rects.main ? rects.main.x + rects.main.w : innerWidth - 14, spare = 14, goal = right, going = null; draw(); tools.on(window, 'resize', draw); if (paint.length > 3) tools.onEdge(draw);
                    if (paint.length > 4) {
                        const move = to => { if (Math.abs(to - goal) < 2) return; goal = to; const from = right; let time = 0; going?.stop(); if (tools.calm) { right = goal; draw(); return; } going = tools.loop(step => { time = Math.min(1, time + step / .5); right = from + (goal - from) * (1 - (1 - time) ** 4); draw(); return time < 1; }); };
                        // The side says it before it moves (aiduino-menu.js), so the picture moves with it
                        let quiet = 0, later = 0; const settle = () => { const main = rects.main; if (!main || performance.now() < quiet) return; const now = main.x + main.w; if (now > innerWidth - 60) spare = innerWidth - now; move(now); };
                        tools.on(window, 'aiduino-side', ({ detail }) => { quiet = performance.now() + 650; clearTimeout(later); later = setTimeout(settle, 700); move(innerWidth - spare - (detail ? detail + 4 : 0)); }); tools.onPlaces(settle); tools.onDispose(() => clearTimeout(later));
                    }
                    return { art, canvas, g, draw };
                },
                /** A canvas for lines and shapes, drawn again when the panels have moved. paint(g, places, width, height) gets points of the page. */
                paint(name, how, paint) {
                    const canvas = tools.layerNode(name, { tag: 'canvas', ...how }), g = canvas.getContext('2d'); let places = {};
                    const draw = () => { const s = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * s), H = Math.round(innerHeight * s); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.save(); paint(g, places, innerWidth, innerHeight); g.restore(); };
                    tools.onPlaces(rects => { places = rects; draw(); }); tools.onWake(draw); return { canvas, g, draw, get places() { return places; } };
                },
                /** The frame of a theme as a program for the graphics card. boxes(places) names the openings. values() is asked before every picture. */
                metal(name, how, source, { boxes = places => Object.values(places), values = () => ({}), ...more } = {}) {
                    const canvas = tools.layerNode(name, { tag: 'canvas', ...how }); let program = null, list = [];
                    try { program = tools.shader(canvas, source); } catch (error) { console.error('[AI.duino] Themes:', error); }
                    const draw = () => program?.draw({ boxes: list, ...values(), ...more }); tools.onPlaces(places => { list = boxes(places).filter(Boolean); draw(); }); tools.onWake(draw);
                    return { canvas, draw, get boxes() { return list; } };
                },
                /** The place of any element, or null */
                rect(selector) { const r = document.querySelector(selector)?.getBoundingClientRect(); return r && r.width > 8 && r.height > 8 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; },
                /** Small box for verify and upload. words: { verify, upload, good: [verify, upload], bad }. In html: [data-name], [data-state]. show(busy, box) for everything else. */
                job(name, words, html, show, how = { z: 60 }) {
                    const box = tools.layerNode(name, { ...how, html }), title = box.querySelector('[data-name]'), state = box.querySelector('[data-state]');
                    tools.onBusy(busy => {
                        const { phase, kind, progress } = busy, up = kind === 'upload'; for (const [name, on] of [['on', phase !== 'idle'], ['run', phase === 'running'], ['good', phase === 'success'], ['bad', phase === 'failure']]) box.classList.toggle(name, on);
                        if (phase !== 'idle') { if (title) title.textContent = phase === 'running' ? words[up ? 'upload' : 'verify'] : phase === 'success' ? words.good[up ? 1 : 0] : words.bad; if (state) state.textContent = phase === 'running' ? (progress === null ? '' : `${Math.round(progress * 100)} %`) : ''; }
                        show?.(busy, box);
                    });
                    return box;
                },
                /** A start picture that goes away by itself. Not while somebody only looks at a theme. */
                splash(name, time, html = '') { if (calm() || window.AIduinoThemes?.trying) return null; const node = tools.layerNode(name, { z: 100000, html }); tools.after(time, () => node.remove()); return node; },
                put(parent, node) { parent.append(node); undo.push(() => node.remove()); return node; },
                shader(canvas, source) { const tool = shader(canvas, source); if (tool) undo.push(() => tool.free()); return tool; },
                on(target, name, listener, how) { target.addEventListener(name, listener, how); undo.push(() => target.removeEventListener(name, listener, how)); },
                onPlaces(listener) { placed.add(listener); undo.push(() => placed.delete(listener)); if (Object.keys(rects).length) listener(rects); },
                /** Tells when the place where code ends has moved */
                onEdge(listener) { let last = edge(); const look = () => { const now = edge(); if (Math.abs(now - last) < 3) return; last = now; listener(now); }; turned.add(look); undo.push(() => turned.delete(look)); tools.onPlaces(look); },
                onBusy(listener) { busy.listeners.add(listener); undo.push(() => busy.listeners.delete(listener)); },
                onWake(listener) { wake.add(listener); undo.push(() => wake.delete(listener)); },
                watch(target, how, listener) { const eye = new MutationObserver(listener); eye.observe(target, how); undo.push(() => eye.disconnect()); return eye; },
                every(time, action) { const id = setInterval(() => { if (!document.hidden) action(); }, time); undo.push(() => clearInterval(id)); return id; },
                after(time, action) { const id = setTimeout(action, time); undo.push(() => clearTimeout(id)); return id; },
                /** Runs with every picture until the action returns false. Stands still in hidden windows. */
                loop(action) {
                    let id = 0, last = performance.now(), going = true;
                    const step = now => { if (!going) return; const time = Math.min(.1, (now - last) / 1000); last = now; if (action(time, now / 1000) === false) { going = false; return; } id = requestAnimationFrame(step); };
                    id = requestAnimationFrame(step); const end = () => { going = false; cancelAnimationFrame(id); }; undo.push(end);
                    return { stop: end, get going() { return going; } };
                },
                /** A tone: frequency (or [from, to]), seconds, loudness, wave */
                tone(pitch, time = .1, loud = .1, wave = 'sine', delay = 0) {
                    const audio = sound.get(), start = audio.currentTime + delay, source = audio.createOscillator(), volume = audio.createGain(), [from, to] = [].concat(pitch, pitch);
                    source.type = wave; source.frequency.setValueAtTime(from, start); source.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + time);
                    volume.gain.setValueAtTime(0, start); volume.gain.linearRampToValueAtTime(loud, start + .004); volume.gain.exponentialRampToValueAtTime(.0001, start + time);
                    source.connect(volume).connect(audio.destination); source.start(start); source.stop(start + time + .02);
                },
                noise(time = .05, loud = .05, pitch = 3000, delay = 0) {
                    const audio = sound.get(), start = audio.currentTime + delay, length = Math.ceil(audio.sampleRate * time), buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
                    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
                    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), volume = audio.createGain(); source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = pitch; volume.gain.value = loud;
                    source.connect(filter).connect(volume).connect(audio.destination); source.start(start);
                }
            };
            return tools;
        }
    };
})();
