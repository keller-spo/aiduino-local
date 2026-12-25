/*
 * AI.duino Local - Two entries in the File menu of Arduino IDE (Apache License 2.0)
 * Added by the installer, before the program of Arduino IDE starts.
 *
 * File > Appearance        the themes (folder aiduino-themes) and the two plain styles
 * File > AI.duino Local    the local AI: start, stop, start with Arduino IDE, model
 *
 * An extension cannot add anything to the menu bar. So this uses the services of Arduino IDE
 * itself (window.theia.container). If one of them is missing, nothing happens at all.
 */
(() => {
    'use strict';
    const script = document.currentScript, sheet = document.getElementById('aiduino-look');
    const FILE = ['menubar', '1_file'], GROUP = [...FILE, '2_z_aiduino'];
    const LOOKS = [['arduino', 'Arduino Style'], ['vscode', 'VS Code Style']];

    // ----- The look. The style sheet is always there and only switched on or off, so no restart is needed. -----
    const read = name => { try { return localStorage.getItem(name); } catch { return null; } };
    const write = (name, value) => { try { localStorage.setItem(name, value); } catch { /* only for this time then */ } };
    // What was picked in the setup counts until somebody picks something here
    if (read('aiduino.setup') !== script.dataset.setup) { write('aiduino.setup', script.dataset.setup); write('aiduino.look', script.dataset.look); }
    let look = LOOKS.some(([id]) => id === read('aiduino.look')) ? read('aiduino.look') : script.dataset.look;
    // A theme with a frame needs the panels with edges, whatever style is picked below it
    const framed = () => document.documentElement.classList.contains('ai-frame');
    const show = () => { if (sheet) sheet.disabled = look !== 'vscode' && !framed(); document.documentElement.dataset.aiduinoLook = look; };
    show();

    // ----- The themes. If a file is missing, Arduino IDE looks as usual. -----
    const themes = (async () => {
        const base = document.createElement('link'); base.rel = 'stylesheet'; base.href = './aiduino-themes/base.css'; document.head.append(base);
        await Promise.all(['stage.js', 'engine.js', 'colours.js', 'list.js', 'ide.js', 'gallery.js'].map(name => new Promise((resolve, reject) => {
            const node = document.createElement('script'); node.src = `./aiduino-themes/${name}`; node.async = false; node.onload = resolve; node.onerror = () => reject(new Error(`${name} is missing`)); document.head.append(node);
        })));
        if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
        window.AIduinoThemes.on(what => { if (what === 'shown') show(); });
        window.AIduinoThemes.begin();
        return window.AIduinoThemes;
    })();
    themes.catch(error => console.error('[AI.duino] Themes:', error));

    // ----- The menu -----
    let container = null;
    const theia = window.theia = window.theia || {};
    Object.defineProperty(theia, 'container', { configurable: true, enumerable: true, get: () => container, set: value => { container = value; start().catch(error => console.error('[AI.duino] Menu:', error)); } });

    /** The names in the program are shortened, so the services are found by what they can do */
    function find(test) {
        for (const key of container._bindingDictionary._map.keys()) if (test(key)) return container.get(key);
        throw new Error('not in this version of Arduino IDE');
    }
    const can = (...names) => key => typeof key === 'function' && names.every(name => typeof key.prototype?.[name] === 'function');
    const named = name => key => typeof key === 'symbol' && key.description === name;

    async function start() {
        // Arduino IDE has no View menu, so the names of the tabs would stand beside "Tools" as if they were menus
        const all = find(can('registerMenuAction', 'registerSubmenu', 'getMenu')), register = all.registerMenuAction;
        all.registerMenuAction = (path, item) => path[1] === '4_view' && ['AI.duino', 'Claude Code', 'Local AI'].includes(item.label) ? { dispose() { } } : register.call(all, path, item);
        const ready = () => { try { return document.querySelector('#theia-app-shell') && find(can('registerMenuAction', 'registerSubmenu', 'getMenu')).getMenu(FILE).children.length > 2; } catch { return false; } };
        for (let i = 0; i < 600 && !ready(); i++) await new Promise(resolve => setTimeout(resolve, 100));
        const menus = find(can('registerMenuAction', 'registerSubmenu', 'getMenu')), commands = find(can('registerCommand', 'executeCommand', 'getCommand')), bar = find(named('MainMenuManager'));
        let keys = null, preferences = null;
        try { keys = find(named('ContextKeyService')); } catch { /* then all entries can be clicked */ }
        try { preferences = find(named('PreferenceService')); } catch { /* the same */ }

        const add = (path, id, label, order, run, more = {}) => {
            const command = { id: `aiduino.menu.${id}`, label };
            commands.registerCommand(command, { execute: run, ...more });
            menus.registerMenuAction(path, { commandId: command.id, label, order });
        };
        const extension = id => () => commands.executeCommand(`aiduino.localAi.${id}`);
        const is = key => !keys || keys.match(key);

        // The panels keep the sizes that they have measured with the other style
        const measure = () => {
            try {
                const shell = find(can('collapsePanel', 'expandPanel', 'revealWidget'));
                for (const handler of [shell.rightPanelHandler, shell.leftPanelHandler]) for (let part = handler?.container; part; part = part.parent) part.fit();
                for (const part of [shell.topPanel, shell.mainPanel, shell.bottomPanel, shell]) part?.fit?.();
            } catch { /* right after the next start */ }
            window.dispatchEvent(new Event('resize'));
        };
        const appearance = [...GROUP, '1_appearance'];
        menus.registerSubmenu(appearance, 'Appearance', { order: '1' });
        try {
            const engine = await themes;
            await engine.attach({ find, can, named, measure, commands });
            add([...appearance, '1_themes'], 'themes', 'Themes...', '0', () => engine.openGallery());
            engine.list.forEach(({ id, name }, i) => add([...appearance, '2_pick'], `theme.${id}`, name, String(i + 1).padStart(3, '0'), () => engine.apply({ base: engine.mix.base === id ? null : id, layers: {}, art: {} }), { isToggled: () => engine.mix.base === id }));
            add([...appearance, '2_pick'], 'theme.none', 'No Theme', '000', () => engine.apply({ base: null, layers: {}, art: {} }), { isToggled: () => !engine.active.size });
            engine.on(what => { if (what === 'applied') bar.update(); });
        } catch (error) { console.error('[AI.duino] Themes:', error); }
        LOOKS.forEach(([id, label], i) => add([...appearance, '3_style'], `look.${id}`, label, String(i), () => { look = id; write('aiduino.look', id); show(); measure(); bar.update(); }, { isToggled: () => look === id }));

        const local = [...GROUP, '2_local'];
        menus.registerSubmenu(local, 'AI.duino Local', { order: '2' });
        add([...local, '1_power'], 'start', 'Start Local AI', '1', extension('start'), { isEnabled: () => is('!aiduino.localAiOn') });
        add([...local, '1_power'], 'stop', 'Stop Local AI (Frees the Memory)', '2', extension('stop'), { isEnabled: () => is('aiduino.localAiOn') });
        add([...local, '2_options'], 'withIde', 'Start Local AI with Arduino IDE', '1', extension('toggleStartWithIde'), { isToggled: () => preferences?.get('aiduino.localAiStartWithIde', true) !== false, isEnabled: () => is('!aiduino.localAiHidden') });
        add([...local, '2_options'], 'use', 'Use Local AI', '2', extension('toggleUse'), { isToggled: () => preferences?.get('aiduino.localAiEnabled', true) !== false });
        add([...local, '3_model'], 'model', 'Choose a Model...', '1', extension('setup'));
        bar.update();

        const changed = new Set(['aiduino.localAiOn', 'aiduino.localAiHidden']);
        keys?.onDidChange?.(event => { if (event.affects(changed)) bar.update(); });
        preferences?.onPreferenceChanged?.(event => { if (/^aiduino\.localAi/.test(event.preferenceName)) bar.update(); });
    }
})();
