(() => {
    'use strict';
    const part = (layer, build) => AIduinoThemes.part('afterglow', layer, build);
    part('art', tools => { tools.picture('<div class="ai-picture ai-glide"><i></i><i></i></div>'); });
    part('frame', tools => { const line = tools.layerNode('ag-line', { z: 12, html: '<i></i>' }).firstElementChild; tools.onPlaces(({ bottom: r }) => { line.style.display = r ? '' : 'none'; if (r) Object.assign(line.style, { left: `${r.x}px`, top: `${r.y - 1}px`, width: `${Math.max(0, Math.min(r.w, innerWidth * .50 - r.x))}px` }); }); });
    part('upload', tools => { tools.job('ag-job', { verify: 'Checking', upload: 'Uploading', good: ['No errors', 'Uploaded'], bad: 'Something is wrong, see Output' }, '<s></s><b data-name></b><i></i>', ({ phase, progress }, box) => { if (phase === 'running') box.style.setProperty('--ag-p', progress ?? 0); if (phase === 'success') box.style.setProperty('--ag-p', 1); box.classList.toggle('good', phase === 'success'); box.querySelector('i').textContent = phase === 'running' && progress !== null && progress !== undefined ? `${Math.round(progress * 100)} %` : ''; }); });
    part('extras', tools => { tools.splash('ag-hello', 1600, ''); });
})();
