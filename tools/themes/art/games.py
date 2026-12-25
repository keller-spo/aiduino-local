from themes_a import *
import colorsys
# ----- Black and Gold (was Green and Gold)
t=Th('green-gold')
def neutral(m):
    h=m.group(0); r,g,b=[int(h[i:i+2],16) for i in (1,3,5)]
    if g>r+5 and g>b+3 and h.lower() not in ('#8dffb4','#bfffd6','#1f8a4e'):
        v=int(.30*r+.52*g+.18*b); v=int(v*.86) if v<140 else v; return '#%02x%02x%02x'%(min(255,v+1),v,max(0,v-1))+h[7:]
    return h
i=t.s.index('=== vars.css'); t.s=t.s[:i]+re.sub(r'#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?',neutral,t.s[i:])
t.sec('theme.js','''/*
 * Black and Gold
 * Era and references: a circuit board under the microscope, fresh from the factory. The expensive kind, with matte black mask and gold.
 * Materials: matte black solder mask, gold plated copper, black epoxy with letters burnt in by a laser.
 * Shapes: traces that only turn by 45 degrees, round vias, pads in rows.
 * Frame: a thin bundle of gold traces runs around every panel, with vias at the corners.
 * Letters: Chivo Mono for code, Barlow Condensed like the print on boards.
 * Movement: signals. Light runs along copper and nowhere else.
 * Nobody else would think of:  1. The chip on the board is a real ATmega128A, with as many pins as the pads of the photo have.
 *                              2. A signal leaves the button you press and runs to the panel that answers.
 *                              3. Every now and then the light over the microscope moves, and all the gold answers.
 * Photo: a black circuit board, from Unsplash, see CREDITS.md. The chip is own work.
 */
AIduinoThemes.define({
    id: 'green-gold', name: 'Black and Gold', type: 'dark', group: 'Terminals and instruments', words: 'pcb circuit board black gold traces copper chip atmega microcontroller electronics photo', mood: 'Every line goes somewhere', parts: true,
    art: { text: 0, dim: 0, ground: '#0c0c0d', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Chivo Mono', size: .98, line: 1.5 }, ui: { family: 'AI Barlow Condensed' } },
    caret: { cursorStyle: 'line', cursorWidth: 4, cursorBlinking: 'solid' }, selection: { text: '#1c1200' },
    colors: {
        text: '#f2efe8', dim: '#b5ae9f', lines: '#857d6c', line: '#3a362e', editor: '#0d0d0e', frame: '#111112', panel: '#121213', raised: '#4a3a17', popup: '#141415', input: '#09090a', terminal: '#0b0b0c', terminalText: '#f2efe8',
        accent: '#e8bd5c', accentHover: '#ffdf95', onAccent: '#221700', link: '#8fcfe8', selected: '#ffffff', selectedHint: '#ffdf95', selection: '#e8bd5c', caret: '#ffdf95', error: '#ff8a70', warning: '#ffc25c', ok: '#9fe0a8', status: '#e4decf'
    },
    syntax: { text: '#f2efe8', comment: '#968e7d', keyword: '#e8bd5c', type: '#8fcfe8', call: '#ffffff', string: '#e8a27c', number: '#c8dc8c', macro: '#e0a8c8', name: '#f8f5ee', mark: '#b5ae9f' }
});''')
t.sec('art.css','''#ai-art { background: #0b0b0c !important; } #ai-art > .ai-picture { background-image: url(art.webp); }
#ai-gg-lamp { position: absolute; inset: 0; background: linear-gradient(112deg, transparent 38%, #ffe9b060 48%, #fff4d090 50%, #ffe9b060 52%, transparent 62%) 160% 0 / 260% 100% no-repeat; mix-blend-mode: color-dodge; animation: gg-lamp 19s ease-in-out infinite; } @keyframes gg-lamp { 0%, 55% { background-position: 160% 0; } 90%, 100% { background-position: -60% 0; } }''')
t.cut("    part('art', tools => {","    // The bundles: around every panel","    let photo = null; part('art', tools => { photo = tools.photo({ y: .52 }); if (!tools.calm) photo.over('<div id=\"ai-gg-lamp\"></div>'); tools.onDispose(() => { photo = null; }); });\n")
t.r(("const all = [], step = small ? 4 : 5;","const all = [], step = small ? 3.5 : 4.5;"),("lanes.forEach(points => gold(g, points, 2.2))","lanes.forEach(points => gold(g, points, 1.5))"),("g.strokeStyle = '#c99a2e'; g.lineWidth = w; g.stroke();","g.strokeStyle = '#b88a30'; g.lineWidth = w; g.stroke();"),("--aiduino-gap: 34px;","--aiduino-gap: 30px;"))
t.cut("    const random = seed =>","    // A trace as a list","")
t.r(("#ai-gg-hello::after {","#ai-gg-hello { background: #0b0b0c url(art.webp) 100% 50% / cover !important; } #ai-gg-hello::after {"))
t.save()
# ----- Insert Coin
c=Th('insert-coin')
c.sec('theme.js','''/*
 * Insert Coin
 * Era and references: game halls at night. Not the toys, but the machines: heavy boxes that somebody built to be hit with the palm of the hand.
 * Materials: black laminate, printed glass, clear plastic buttons with a lamp inside, a ball top that thousands of hands have polished.
 * Shapes: rings of light around everything that you can press.
 * Frame: the control panel of a machine, black, with a thin band of light at the edge.
 * Letters: Audiowide for the marquee, Tomorrow for the window, Fira Code for code.
 * Movement: lamps. On at once, off slowly.
 * Nobody else would think of:  1. The buttons in the photo light up when you type. Every key hits one of them.
 *                              2. The marquee shows the name of your sketch as the title of the game.
 *                              3. The rings around the stick turn while the board is busy.
 * Photo: the stick of an arcade machine, from Unsplash, see CREDITS.md.
 */
AIduinoThemes.define({
    id: 'insert-coin', name: 'Insert Coin', type: 'dark', group: 'Games', words: 'arcade machine cabinet joystick buttons lamps night game hall photo', mood: 'Ten more minutes', parts: true,
    art: { text: 0, dim: 0, ground: '#060b16', blur: 0, opacity: 100 },
    fonts: { code: { family: 'AI Fira Code', size: .98, line: 1.5 }, ui: { family: 'AI Tomorrow' } },
    caret: { cursorStyle: 'block', cursorBlinking: 'solid' }, selection: { text: '#231200' },
    colors: {
        text: '#eef3fa', dim: '#9db0c8', lines: '#64789a', line: '#22334e', editor: '#070c18', frame: '#0a101d', panel: '#0a111f', raised: '#1d4a7c', popup: '#0a1120', input: '#040810', terminal: '#070c17', terminalText: '#eef3fa',
        accent: '#ffb347', accentHover: '#ffd08a', onAccent: '#231200', link: '#5cc0ff', selected: '#ffffff', selectedHint: '#ffd08a', selection: '#ffb347', caret: '#ffb347', error: '#ff7d70', warning: '#ffd05c', ok: '#6fe0b0', status: '#dce6f2'
    },
    syntax: { text: '#eef3fa', comment: '#7f93b0', keyword: '#ff9a6a', type: '#5cc0ff', call: '#ffcf70', string: '#6fe0b0', number: '#ff9ab0', macro: '#c0a8ff', name: '#f8fbff', mark: '#9db0c8' }
});''')
c.sec('vars.css','''@font audiowide 400;
@font tomorrow 500 700;
:root { --ic-amb: 255, 179, 71; --ic-blu: 60, 160, 235; }''')
c.sec('art.css','''#ai-art { background: #050912 !important; } #ai-art > .ai-picture { background-image: url(art.webp); }
.ic-lamp { position: absolute; width: 15%; height: 15%; margin: -7.500% 0 0 -7.500%; background: radial-gradient(50% 50%, #dff4ff 0, #6fd0ff 22%, #2a9cf088 48%, transparent 72%); mix-blend-mode: screen; opacity: 0; transition: opacity .7s ease-out; } .ic-lamp.on { opacity: .95; transition: none; }
#ai-ic-ring { position: absolute; left: 51.500%; top: 54.500%; width: 38.500%; height: 30.500%; border-radius: 50%; background: conic-gradient(from 0deg, transparent 0 8%, #ffcf80 14% 20%, transparent 30% 50%, #ffb347 60% 66%, transparent 76%); -webkit-mask: radial-gradient(50% 50%, transparent 76%, #000 78% 84%, transparent 86%); mix-blend-mode: screen; opacity: .0; } html.ai-running #ai-ic-ring { opacity: .9; } html.ai-success #ai-ic-ring { opacity: 1; background: #ffe0a0; transition: opacity .2s; }''')
c.sec('uiFont.css',":root, body { --theia-ui-font-family: 'AI Tomorrow', 'Segoe UI', sans-serif !important; --theia-ui-font-size1: 13px !important; } body { font-weight: 500; }")
c.sec('frame.css','''html.ai-frame { --aiduino-gap: 20px; --aiduino-radius: 10px; --aiduino-line: transparent; --ai-out-left: 14px; --ai-out-right: 14px; --ai-out-bottom: 6px; } #ai-ic-box { z-index: 12 !important; }
%toolbar { position: relative; z-index: 13; min-height: 76px !important; border: none !important; background: transparent !important; } #arduino-toolbar-container { background: transparent !important; } %toolleft, %toolright { height: 58px !important; margin: 9px 20px 0 !important; background: transparent !important; } #theia-left-right-split-panel { padding: 11px 14px 16px !important; }
%statusbar { position: relative; z-index: 13; min-height: 32px !important; padding: 0 26px 3px !important; background: transparent !important; } #ai-ic-name { z-index: 13 !important; position: fixed; display: grid; place-items: center; overflow: hidden; white-space: nowrap; font: 400 25px/1 'AI Audiowide', sans-serif; color: #fff0d8; text-shadow: 0 0 12px rgba(var(--ic-amb), .95), 0 0 34px rgba(var(--ic-amb), .55); }
@media (max-height: 820px) { html.ai-frame { --aiduino-gap: 16px; --ai-out-left: 10px; --ai-out-right: 10px; } %toolbar { min-height: 60px !important; } %toolleft, %toolright { height: 48px !important; margin-top: 6px !important; } #theia-left-right-split-panel { padding: 8px 10px 12px !important; } #ai-ic-name { font-size: 20px; } }''')
c.sec('panel.css','''%strip { background: #070c17 !important; } %sidebody, %right { background: linear-gradient(180deg, #0c1424, #080e1a) !important; } %dialog { border: none !important; border-radius: 12px !important; background: linear-gradient(180deg, #101a2e, #0a111f) !important; padding: 14px !important; box-shadow: 0 0 0 1px #000, 0 0 0 3px rgba(var(--ic-amb), .85), 0 0 40px rgba(var(--ic-amb), .35), 0 26px 60px #000d !important; } %dialogtitle { background: transparent !important; font: 400 18px 'AI Audiowide', sans-serif !important; color: #ffcf80 !important; } %dialogbody, %dialogend { background: transparent !important; padding: 10px 14px !important; margin: 0 !important; } %behind { background: #02050cc0 !important; } %note { background: #0c1424f6 !important; border: 1px solid rgba(var(--ic-amb), .7) !important; border-radius: 8px; box-shadow: 0 0 18px rgba(var(--ic-amb), .25); margin: 8px; }''')
c.sec('tabs.css','''%bars { background: #080e1a !important; } %tab { height: 27px !important; min-height: 0 !important; margin: 3px 2px 0; padding: 0 18px !important; border-radius: 8px 8px 0 0; background: #101a2e !important; } %tabon { background: linear-gradient(180deg, #ffd89a, #ffb347 55%, #e08a20) !important; box-shadow: 0 0 18px rgba(var(--ic-amb), .45) !important; } %tabon * { color: #231200 !important; font-weight: 700; } %tabon::after { content: none !important; } %taboff:hover { background: #1a2a48 !important; }
%side { margin: 3px 4px; border-radius: 50%; } %sideon { background: radial-gradient(circle at 50% 36%, #bfe8ff, #3f9fe0 42%, #12406c 80%) !important; box-shadow: 0 0 0 2px #050912, 0 0 0 3px #3a5a84, 0 0 16px rgba(var(--ic-blu), .7) !important; } %sideoff:hover { background: #16243e !important; } %title { font: 400 13px 'AI Audiowide', sans-serif !important; text-transform: none !important; color: #ffcf80 !important; }
%track { background: #050912 !important; border-radius: 6px; } %sliderv { width: 10px !important; left: 2px !important; } %slider, %thumb, *::-webkit-scrollbar-thumb { border-radius: 6px !important; background: linear-gradient(90deg, #ffd89a, #e08a20) !important; } %slider:hover { filter: brightness(1.12); } %minimap { background: rgba(var(--ic-amb), .14) !important; }
%stat { padding: 0 10px; } %stathot { background: #1d4a7c !important; border-radius: 8px; }''')
lamp=lambda a,b,cc,g:f'background: radial-gradient(60% 34% at 50% 20%, #ffffffb0, transparent), radial-gradient(circle at 50% 42%, {a}, {b} 48%, {cc} 84%) !important; box-shadow: 0 0 0 3px #0b1220, 0 0 0 4px #4a6488, 0 5px 0 3px #04070e, 0 0 20px {g} !important;'
c.sec('buttons.css',f'''/* Clear buttons with a lamp inside */
%tool {{ width: 56px !important; height: 56px !important; }} %toolin {{ width: 44px !important; height: 44px !important; border-radius: 50% !important; {lamp('#8fd8ff','#2a8ad8','#0c3a68','#3aa0eb60')} }} %wupload {{ {lamp('#ffe6b0','#ffab38','#9a4a08','#ffb34780')} }} %icon {{ width: 22px !important; height: 22px !important; -webkit-mask-size: 26px !important; mask-size: 26px !important; background-color: #fff !important; filter: drop-shadow(0 1px 2px #03101f); }} %upload {{ background-color: #2a1400 !important; filter: none; }} %toolon:hover > div {{ filter: brightness(1.2); }} %toolon:active > div {{ transform: translateY(4px); filter: brightness(1.45); }} %tooloff > div {{ filter: brightness(.36) saturate(.6); }} %toolset > div {{ filter: brightness(1.3); }}
%button {{ min-height: 32px; padding: 0 22px !important; border: none !important; border-radius: 16px !important; font: 700 13px 'AI Tomorrow', sans-serif !important; text-transform: none !important; color: #fff !important; background: linear-gradient(180deg, #3f8ac8, #1d4a7c) !important; box-shadow: 0 0 0 2px #0b1220, 0 0 0 3px #4a6488, 0 3px 0 2px #04070e !important; margin: 2px 4px 5px; }} %mainbutton {{ color: #231200 !important; background: linear-gradient(180deg, #ffd89a, #ffb347 55%, #e08a20) !important; }} %button:hover {{ filter: brightness(1.14); }} %button:active {{ transform: translateY(3px); }} %button:disabled {{ filter: grayscale(.8) brightness(.6); }} %button:focus-visible, %tool:focus-visible {{ outline: 2px solid #ffcf80 !important; outline-offset: 5px; }}
%board {{ height: 34px !important; margin-left: 18px; border: none !important; border-radius: 8px; background: #040810 !important; box-shadow: 0 0 0 1px #000, 0 0 0 2px #2c4468, inset 0 0 12px #0008; padding: 0 12px 0 16px; }} %board:hover {{ box-shadow: 0 0 0 1px #000, 0 0 0 2px #ffb347; }} %input {{ border: 1px solid #2c4468 !important; border-radius: 6px !important; padding: 3px 10px !important; }}''')
c.r(("%sidesign { color: #a8a2d0 !important; }","%sidesign { color: #9db0c8 !important; }"),("%sideplugin { background: #a8a2d0 !important; }","%sideplugin { background: #9db0c8 !important; }"))
c.sec('caret.css','''%caret { background: #ffb347 !important; color: #231200 !important; border-radius: 2px; box-shadow: 0 0 10px rgba(var(--ic-amb), .7); } .monaco-editor.focused .cursors-layer > .cursor { animation: ic-lamp 1.1s ease-out infinite !important; } @keyframes ic-lamp { 0% { opacity: 1; } 45% { opacity: 1; } 95%, 100% { opacity: .15; } }''')
c.sec('selection.css','''%selection { border-radius: 3px; background: #ffb347 !important; } %line { border: none !important; background: linear-gradient(90deg, rgba(var(--ic-amb), .12), transparent 65%) !important; } %lineleft { border: none !important; } %lineleft::before { content: ''; position: absolute; left: 4px; top: 50%; width: 9px; height: 9px; margin-top: -5px; border-radius: 50%; background: radial-gradient(circle at 50% 36%, #fff0c8, #ffb347 55%, #a05a08); box-shadow: 0 0 9px #ffb347; } %number { color: #ffcf80 !important; font-weight: 700; } %bracket { border: none !important; border-radius: 3px; background: #1d4a7c !important; box-shadow: 0 0 0 1px #5cc0ff; }''')
c.sec('suggest.css','''%list { border: 1px solid rgba(var(--ic-amb), .85) !important; border-radius: 8px !important; background: #0a1120f8 !important; box-shadow: 0 0 22px rgba(var(--ic-amb), .28), 0 14px 30px #000c !important; } %row { border-radius: 4px !important; } %rowon { background: linear-gradient(180deg, #2a64a0, #1d4a7c) !important; } %rowon :is(.label-name, .details-label, .codicon) { color: #fff !important; } %hit { color: #ffcf80 !important; } %hiton { color: #ffd08a !important; } %hint { border: 1px solid #3a5a84 !important; border-radius: 6px !important; background: #0a1120fa !important; }''')
c.sec('terminal.css','%out { background: #070c17 !important; } %monitor .head { background: #101a2e; padding: 5px 9px; }')
c.sec('plotter.css',"body, body.dark { background: linear-gradient(#070c18c8, #070c18c8), url(art.webp) 100% 40% / cover !important; } .chart-container { border: 2px solid #ffb347; border-radius: 10px; background: #070c17d8; } button:not(.scroll-button):not(.clear-button) { border-radius: 16px !important; background: #ffb347 !important; color: #231200 !important; }")
c.sec('motion.css','@keyframes ic-on { 0% { opacity: 0; filter: brightness(2.2); } 30% { opacity: 1; } 100% { filter: none; } } %cards { animation: ic-on .3s ease-out; } %menu, %list.visible { animation: ic-on .14s ease-out; }')
c.sec('upload.css','''#ai-ic-job { inset: auto auto 58px 50% !important; width: 470px; margin-left: -235px; padding: 15px 22px 18px; border-radius: 12px; background: linear-gradient(180deg, #101a2ef8, #080e1af8); box-shadow: 0 0 0 1px #000, 0 0 0 2px rgba(var(--ic-amb), .85), 0 0 34px rgba(var(--ic-amb), .3), 0 18px 40px #000c; opacity: 0; transform: translateY(14px); transition: transform .22s, opacity .16s; } #ai-ic-job.on { opacity: 1; transform: none; } #ai-ic-job b { font: 400 19px 'AI Audiowide', sans-serif; color: #ffcf80; } #ai-ic-job i { position: absolute; right: 22px; top: 18px; font: 700 14px 'AI Tomorrow', sans-serif; color: #9db0c8; } #ai-ic-job p { display: flex; justify-content: space-between; margin: 13px 0 0; } #ai-ic-job s { width: 32px; height: 32px; border-radius: 50%; background: radial-gradient(60% 34% at 50% 20%, #ffffff40, transparent), radial-gradient(circle at 50% 42%, #1c3a5c, #0c1c30 70%); box-shadow: 0 0 0 2px #0b1220, 0 0 0 3px #2c4468; transition: background .3s; } #ai-ic-job s.in { background: radial-gradient(60% 34% at 50% 20%, #ffffffc0, transparent), radial-gradient(circle at 50% 42%, #ffe6b0, #ffab38 50%, #9a4a08); box-shadow: 0 0 0 2px #0b1220, 0 0 0 3px #4a6488, 0 0 16px #ffb34790; } #ai-ic-job.good s { background: radial-gradient(60% 34% at 50% 20%, #ffffffc0, transparent), radial-gradient(circle at 50% 42%, #d8ffec, #4fd09a 50%, #0c6a44); box-shadow: 0 0 0 2px #0b1220, 0 0 0 3px #4a6488, 0 0 16px #4fd09a90; } #ai-ic-job.bad b { color: #ff9a90; }''')
c.sec('ambient.css','/* Lamps of the photo: parts.js */')
c.cut("%empty::before { content: 'INSERT COIN'","=== mouse.svg","""%empty::before { content: 'Insert coin'; position: absolute; left: 7%; top: 38%; font: 400 46px 'AI Audiowide', sans-serif; color: #fff0d8; text-shadow: 0 0 14px #ffb347, 0 0 44px #ffb34780; animation: ic-lamp 1.6s ease-out infinite; }
#ai-ic-hello { background: #050912 url(art.webp) 100% 45% / cover; animation: ic-off .4s 1.2s forwards; } #ai-ic-hello b { position: absolute; left: 6%; top: 42%; font: 400 clamp(40px, 5vw, 84px)/1 'AI Audiowide', sans-serif; color: #fff0d8; text-shadow: 0 0 16px #ffb347, 0 0 60px #ffb34790; animation: ic-start .7s both; } @keyframes ic-start { 0% { opacity: 0; } 20% { opacity: 1; } 28% { opacity: .2; } 40% { opacity: 1; } } @keyframes ic-off { to { opacity: 0; } }
""")
i=c.s.index('=== parts.js'); c.s=c.s[:i]+r'''=== parts.js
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
'''
c.save()
# ----- See-Through
s=Th('see-through')
s.r(("art: { text: 84, dim: 30, blur: 0, opacity: 100 }","art: { text: 0, dim: 0, ground: '#120a1e', blur: 0, opacity: 100 }"),
 ("#ai-art { background: #0c3b27 !important; }","""#ai-art { background: #1a0f2e url(case.webp) 50% 50% / cover !important; } #ai-art > .ai-picture { background-image: url(art.webp); }
:root[data-st="1"] #ai-art { filter: hue-rotate(-82deg); } :root[data-st="2"] #ai-art { filter: hue-rotate(118deg) brightness(1.1); } :root[data-st="3"] #ai-art { filter: hue-rotate(-166deg); } :root[data-st="4"] #ai-art { filter: hue-rotate(66deg); }
#ai-st-glare { position: absolute; inset: 0; background: linear-gradient(112deg, transparent 44%, #ffffff18 47%, #ffffff10 52%, transparent 53%, transparent 55%, #ffffff12 56%, transparent 58%); animation: st-glare 32s ease-in-out infinite; } @keyframes st-glare { 0%, 40% { transform: translateX(-45%); } 100% { transform: translateX(60%); } }
#ai-st-led { position: absolute; left: 46.200%; top: 62.800%; width: 22px; height: 22px; margin: -11px; border-radius: 50%; background: radial-gradient(closest-side, #f4fff8, #7dffb0 24%, #3affa040 56%, transparent); opacity: .8; } html.ai-running #ai-st-led { animation: st-led .22s steps(1) infinite; } html.ai-failure #ai-st-led { filter: hue-rotate(210deg) saturate(2); } @keyframes st-led { 50% { opacity: .1; } }"""),
 (" * Frame: a clear shell. Behind it you see the real board: traces, chips, a ribbon cable, a coil. Smoked screens are set into it."," * Frame: a clear shell with thick lips. Behind it lies a real circuit board."),
 (" *                              3. The pads under the rubber keys touch when you press them."," *                              3. The picture is made like the real thing: a photo of a board, and in front of it the inside of a shell with ribs and screw posts that bend the light.\n * Photo: a circuit board, from Unsplash, see CREDITS.md. The shell is own work."),
 ("background: radial-gradient(circle at 50% 50%, #2a2a2ac0 0 5px, #c9a24a90 5px 9px, transparent 10px), var(--st-dome) !important;","background: var(--st-dome) !important;"),
 ("background: radial-gradient(circle at 50% 50%, #7dffb0 0 9px, transparent 13px), var(--st-dome) !important; }","filter: brightness(1.35); }"),
 ("tint.addColorStop(0, `rgba(${c},.54)`); tint.addColorStop(.5, `rgba(${c},.64)`); tint.addColorStop(1, `rgba(${c},.52)`);","tint.addColorStop(0, `rgba(${c},.36)`); tint.addColorStop(.5, `rgba(${c},.46)`); tint.addColorStop(1, `rgba(${c},.34)`);"),
 ("g.fillStyle = `rgba(${c},.30)`; g.fillRect(p.x, p.y, p.w, p.h); g.restore(); }","g.restore(); }"),
 ("sheen.addColorStop(0, 'rgba(255,255,255,.36)'); sheen.addColorStop(.22, 'rgba(255,255,255,.05)'); sheen.addColorStop(.3, 'rgba(255,255,255,.20)');","sheen.addColorStop(0, 'rgba(255,255,255,.26)'); sheen.addColorStop(.22, 'rgba(255,255,255,.04)'); sheen.addColorStop(.3, 'rgba(255,255,255,.12)');"))
s.cut("            // Thick places in the plastic","            const sheen","")
s.cut("    const random = seed =>","    part('art'","").cut("    part('art', tools => {","    part('frame'","    let photo = null; part('art', tools => { photo = tools.photo({ y: .46 }); photo.over('<i id=\"ai-st-led\"></i>' + (tools.calm ? '' : '<div id=\"ai-st-glare\"></div>')); tools.onDispose(() => { photo = null; }); });\n")
s.cut("        const box = tools.layerNode('st-lamps'","    });\n    part('sounds'","        void tools;\n")
s.save()
