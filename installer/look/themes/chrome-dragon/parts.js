(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('chrome-dragon', layer, build); let dragon = null;
    const put = (node, x, y, w, h) => Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    part('art', tools => {
        tools.picture('<div class="ai-picture"></div>');
        // Over the frames, under every letter. He is as tall as the window and holds on to the right edge of the editor.
        const layer = tools.layerNode('cd-dragon', { under: true, z: -2, html: '<div></div>' }); dragon = layer.firstElementChild; tools.onDispose(() => { dragon = null; });
        tools.onPlaces(({ main: m }) => { layer.style.display = m ? '' : 'none'; if (!m) return; const s = Math.min(innerHeight, innerWidth * .56, (m.w + 60) * .82), w = s * .9851; put(dragon, m.x + m.w + 31 + s * .03 - w, (innerHeight - s) * .3 - s * .1303, w, w * 2818 / 2200); });
    });
    part('frame', tools => {
        const names = ['side', 'main', 'bottom', 'right'], boxes = tools.layerNode('cd-boxes', { under: true, z: -3, html: names.map(name => `<div class="cd-box ${name}"></div>`).join('') });
        tools.onPlaces(places => names.forEach((name, i) => { const r = places[name], node = boxes.children[i]; node.style.display = r ? '' : 'none'; if (r) put(node, r.x - 9, r.y - 9, r.w + 18, r.h + 18); }));
    });
    part('ambient', tools => { if (!dragon) return; const life = document.createElement('div'); life.id = 'ai-cd-life'; life.innerHTML = '<i></i><b style="left:47.73%;top:18.45%;--s:14%;--d:-2s"></b><b style="left:69.27%;top:26.12%;--s:15%;--d:-7s"></b><b style="left:42.73%;top:49.89%;--s:13%;--d:-11s"></b><b style="left:66%;top:57.84%;--s:11%;--d:-4.500s"></b><b style="left:41.82%;top:32.36%;--s:9%;--d:-13s"></b>'; dragon.append(life); tools.onDispose(() => life.remove()); });
    part('extras', tools => { tools.splash('cd-hello', 1900, '<b>Chrome Dragon</b>'); });
})();
