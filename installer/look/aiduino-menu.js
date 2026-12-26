/*
 * AI.duino Plus - Two entries in the File menu of Arduino IDE (Apache License 2.0)
 * Added by the installer, before the program of Arduino IDE starts.
 *
 * File > Appearance        the original look, VS Code Light and Dark, and all designs (folder aiduino-themes)
 * File > Local AI    the local AI: start, stop, start with Arduino IDE, model
 *
 * An extension cannot add anything to the menu bar. So this uses the services of Arduino IDE
 * itself (window.theia.container). If one of them is missing, nothing happens at all.
 */
(() => {
    'use strict';
    const sheet = document.getElementById('aiduino-look');
    const FILE = ['menubar', '1_file'], GROUP = [...FILE, '2_z_aiduino'];

    // ----- The edges of the panels. Only with VS Code Light, VS Code Dark and designs with a frame: Arduino IDE keeps its own look until somebody picks something. -----
    const show = () => { if (sheet) sheet.disabled = !(window.AIduinoThemes?.mix.base?.startsWith('vscode-') || document.documentElement.classList.contains('ai-frame')); };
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
        // The place for Claude Code on the right counts only if this extension is read before the one of Anthropic. Otherwise the order is luck: whoever was unpacked first.
        try {
            const [support] = [...container._bindingDictionary._map.keys()].filter(can('loadContributions', 'syncPlugins'));
            let kind = support.prototype; while (!Object.hasOwn(kind, 'loadContributions')) kind = Object.getPrototypeOf(kind);
            const load = kind.loadContributions;
            kind.loadContributions = function (...all) { const list = this.contributions, sorted = [...list].sort(([a], [b]) => /^aiduino/.test(b) - /^aiduino/.test(a)); list.clear(); for (const [id, one] of sorted) list.set(id, one); return load.apply(this, all); };
        } catch (error) { console.error('[AI.duino] Order of the extensions:', error); }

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
            const pick = (id, label, order) => add([...appearance, '2_simple'], `theme.${id ?? 'none'}`, label, order, () => engine.apply({ base: id, layers: {}, art: {} }), { isToggled: () => engine.mix.base === id && (!!id || !engine.active.size) });
            pick(null, 'Original Arduino IDE', '0'); pick('vscode-light', 'VS Code Light', '1'); pick('vscode-dark', 'VS Code Dark', '2');
            engine.on(what => { if (what === 'applied') bar.update(); });
        } catch (error) { console.error('[AI.duino] Themes:', error); }

        // Claude Code and Local AI are closed: a small arrow at the edge opens them again
        try {
            const shell = find(can('collapsePanel', 'expandPanel', 'revealWidget')), pull = document.createElement('button');
            pull.id = 'aiduino-pull'; pull.type = 'button'; pull.title = 'Open Claude Code and Local AI'; pull.setAttribute('aria-label', pull.title); pull.innerHTML = '<svg viewBox="0 0 8 14"><path d="M6.500 1.500 1.500 7l5 5.500"/></svg>';
            pull.addEventListener('click', () => shell.expandPanel('right')); document.body.append(pull);
            // It comes back as wide as it was. The IDE measures it after it is closed, which gives a size that is too small for a chat.
            const panel = document.querySelector('#theia-right-content-panel'), closed = () => panel.classList.contains('theia-mod-collapsed'), side = shell.rightPanelHandler; let wide = 380, leaving = null, fitting = false, ready = Promise.resolve();
            let room = null;
            // Right after opening, the IDE still has the limits of the closed panel. So it is asked again, one after the other, until the size is right.
            // A new size counts from where the edge stands on the screen, so each one waits until the last one is drawn.
            const settled = async () => { let last = -1, same = 0; for (let i = 0; i < 30 && same < 3; i++) { await new Promise(done => requestAnimationFrame(() => setTimeout(done))); const now = side.getPanelSize() ?? 0; same = now === last ? same + 1 : 0; last = now; } };
            const reach = async () => { if (fitting) return; fitting = true; const goal = wide; try { for (let i = 0; i < 6; i++) { await side.state.pendingUpdate; await settled(); if (closed() || leaving || Math.abs((side.getPanelSize() ?? 0) - goal) < 2) break; await side.setPanelSize(goal); } } finally { fitting = false; room?.(); } };
            const expand = side.refresh.bind(side); side.refresh = (...all) => { const opens = side.tabBar.currentTitle && closed(); if (opens) side.state.lastPanelSize = wide; const answer = expand(...all); if (opens) ready = reach(); return answer; };
            const measure = () => { if (closed() || leaving || fitting || side.state.expansion !== 'expanded') return; const now = side.getPanelSize(); if (now && panel.offsetWidth >= 300 && now < innerWidth * .7) wide = now; };
            new ResizeObserver(() => setTimeout(measure, 60)).observe(panel);
            setTimeout(() => { if (!closed() && panel.offsetWidth < 300) reach(); }, 1500);

            // It slides in and out, and the picture of the design makes room at the same time
            const root = document.documentElement, still = () => root.classList.contains('ai-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches, ease = 'cubic-bezier(.32, .72, 0, 1)', box = panel.querySelector(':scope > .p-BoxPanel'); const tell = wide => { root.style.setProperty('--side-w', `${wide}px`); window.dispatchEvent(new CustomEvent('aiduino-side', { detail: wide })); }; room = () => tell(closed() ? 0 : fitting ? Math.max(wide, panel.offsetWidth) : panel.offsetWidth);
            let before = closed();
            new ResizeObserver(() => { if (!leaving) room(); }).observe(panel);
            new MutationObserver(() => {
                if (closed() === before) return; before = closed(); if (!leaving) room();
                if (before || still()) return;
                // It finds its size out of sight and comes in when that is done
                const move = box.animate([{ transform: 'translateX(calc(100% + 24px))' }, { transform: 'none' }], { duration: 460, easing: ease, fill: 'backwards' }); move.pause();
                Promise.race([ready, new Promise(done => setTimeout(done, 450))]).then(() => move.play());
            }).observe(panel, { attributes: true, attributeFilter: ['class'] });
            const collapse = side.collapse.bind(side);
            side.collapse = async () => {
                if (leaving) return leaving;
                if (closed() || still()) return collapse();
                tell(0);
                const move = box.animate([{ transform: 'none' }, { transform: 'translateX(calc(100% + 24px))' }], { duration: 280, easing: 'cubic-bezier(.4, 0, .7, .2)', fill: 'forwards' });
                return leaving = (async () => { try { await Promise.race([move.finished, new Promise(done => setTimeout(done, 400))]); await collapse(); } finally { leaving = null; move.cancel(); room(); } })();
            };
            // From Claude Code to Local AI and back
            side.tabBar.currentChanged.connect((bar, { previousTitle, currentTitle }) => { if (previousTitle && currentTitle && !closed() && !still()) panel.querySelector('#theia-right-side-panel')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); });
        } catch { /* the entries in the menus still open them */ }

        // Local AI is switched off: its tab goes away. If it was the only one, the whole right side and the arrow go too.
        const tabs = () => {
            try {
                const shell = find(can('collapsePanel', 'expandPanel', 'revealWidget')), side = shell.rightPanelHandler.tabBar, off = !is('!aiduino.localAiHidden');
                const all = [...side.titles], mine = all.filter(title => /aiduino-local-ai/.test(title.owner.id)), rest = all.filter(title => !mine.includes(title)), empty = off && !rest.length;
                for (const title of mine) { const kinds = title.className.split(' ').filter(kind => kind && kind !== 'aiduino-gone'); title.className = [...kinds, ...off ? ['aiduino-gone'] : []].join(' '); }
                document.body.classList.toggle('aiduino-no-side', empty);
                if (!off || !mine.includes(side.currentTitle)) return;
                if (empty) shell.collapsePanel('right'); else side.currentTitle = rest[0];
            } catch (error) { console.error('[AI.duino] Tab of Local AI:', error); }
        };
        try { find(can('collapsePanel', 'expandPanel', 'revealWidget')).onDidAddWidget(() => setTimeout(tabs)); } catch { /* then only when it is switched */ }
        tabs();

        // "Claude Code" and "Local AI" at the bottom open and close their tab on the right. The button of Anthropic looks for a place that Arduino IDE does not have, and says so every time.
        document.addEventListener('click', event => {
            const name = /(Claude Code|Local AI)\s*$/.exec(event.target.closest?.('#theia-statusBar .element')?.textContent ?? '')?.[1]; if (!name) return;
            try {
                const shell = find(can('collapsePanel', 'expandPanel', 'revealWidget')), side = shell.rightPanelHandler.tabBar, title = [...side.titles].find(one => (name === 'Local AI' ? /aiduino-local-ai/ : /aiduino-claude/).test(one.owner.id)); if (!title) return;
                event.stopImmediatePropagation(); event.preventDefault();
                if (side.currentTitle === title) shell.collapsePanel('right'); else { side.currentTitle = title; shell.activateWidget(title.owner.id); }
            } catch (error) { console.error('[AI.duino] Button at the bottom:', error); }
        }, true);

        const local = [...GROUP, '2_local'];
        menus.registerSubmenu(local, 'Local AI', { order: '2' });
        add([...local, '1_power'], 'start', 'Start Local AI', '1', extension('start'), { isEnabled: () => is('!aiduino.localAiOn') });
        add([...local, '1_power'], 'stop', 'Stop Local AI (Frees the Memory)', '2', extension('stop'), { isEnabled: () => is('aiduino.localAiOn') });
        add([...local, '2_options'], 'withIde', 'Start Local AI with Arduino IDE', '1', extension('toggleStartWithIde'), { isToggled: () => preferences?.get('aiduino.localAiStartWithIde', true) !== false, isEnabled: () => is('!aiduino.localAiHidden') });
        add([...local, '2_options'], 'use', 'Use Local AI', '2', extension('toggleUse'), { isToggled: () => preferences?.get('aiduino.localAiEnabled', true) !== false });
        add([...local, '3_model'], 'model', 'Choose a Model...', '1', extension('setup'));
        bar.update();

        const changed = new Set(['aiduino.localAiOn', 'aiduino.localAiHidden']);
        keys?.onDidChange?.(event => { if (event.affects(changed)) { bar.update(); tabs(); } });
        preferences?.onPreferenceChanged?.(event => { if (/^aiduino\.localAi/.test(event.preferenceName)) bar.update(); });
    }
})();
