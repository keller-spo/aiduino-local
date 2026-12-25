/* AI.duino Local - Gives the serial plotter the clothes of the theme (Apache License 2.0). The IDE writes the name of the theme into the address of the window. */
(() => {
    'use strict';
    const id = new URLSearchParams(location.search).get('aiduino'); if (!/^[a-z0-9-]{1,40}$/.test(id ?? '')) return;
    // Written into the page, so that the plotter waits for the colours before it draws its first line
    document.write(`<link rel="stylesheet" href="/aiduino-themes/${id}/plotter.css">`);
})();
