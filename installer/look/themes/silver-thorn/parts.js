(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('silver-thorn', layer, build);
    part('art', tools => { tools.picture('<div class="ai-picture ai-glide"><i></i><i></i></div>'); });
    part('frame', tools => {
        const line = tools.layerNode('st-line', { z: 12, html: '<i></i><i></i>' }), [needle, blood] = line.children; let long = 0, much = 0; const fill = () => { blood.style.width = `${Math.round(long * much)}px`; };
        tools.onPlaces(({ bottom: r }) => { line.style.display = r ? '' : 'none'; if (!r) return; long = Math.max(0, Math.min(r.w, innerWidth * .47 - r.x)); for (const one of [needle, blood]) Object.assign(one.style, { left: `${r.x}px`, top: `${r.y - 1}px` }); needle.style.width = `${long}px`; fill(); });
        tools.onBusy(({ phase, progress }) => { if (phase === 'running') much = progress ?? 0; if (phase === 'success') much = 1; if (phase !== 'idle') fill(); });
    });
    part('upload', tools => { tools.job('st-job', { verify: 'Checking', upload: 'Uploading', good: ['No errors', 'Uploaded'], bad: 'Broken' }, '<b data-name></b><i></i>', ({ phase, progress }, box) => { box.querySelector('i').textContent = phase === 'failure' ? 'see Output' : phase === 'running' && progress !== null && progress !== undefined ? `${Math.round(progress * 100)} %` : ''; }); });
    part('extras', tools => { tools.splash('st-hello', 1800, '<b>Silver Thorn</b>'); });
})();
