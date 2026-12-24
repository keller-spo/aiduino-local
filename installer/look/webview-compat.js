/*
 * AI.duino Local - Newer colours for older engines (Apache License 2.0)
 * Arduino IDE 2.3 has Chromium 124. Pages that need relative colours of mixed colours, such as
 * the new look of Claude Code, switch to a simpler design there. The engine can calculate them
 * in two steps: declare the custom properties in between as colours, then put finished colours
 * where a mixed one is left.
 */
(() => {
    const TEST = 'color: oklab(from color-mix(in srgb, red, blue) l a b)';
    const supports = CSS.supports.bind(CSS);
    if (supports(TEST) || !supports('width: round(1px, 1px)')) return;
    const COLOUR = /^(?:#[\da-f]{3,8}$|(?:rgba?|hsla?|oklab|oklch|lab|lch|color|color-mix)\(|(?:transparent|white|black|currentcolor)$)/i;
    const THEME = /^--vscode-(?!font|editor-font).*(?:ground|border|order|shadow|color|blue|red|green|yellow|orange|purple)$/i;

    const register = CSS.registerProperty.bind(CSS);
    const declared = new Set();
    const declareColour = name => {
        try {
            register({ name, syntax: '<color>', inherits: true, initialValue: 'transparent' });
            declared.add(name);
        } catch { /* declared by the page */ }
    };
    // The page declares some of them too, a second time would be an error
    CSS.registerProperty = definition => {
        if (!declared.has(definition.name)) register(definition);
    };

    // rgb(from color-mix(...) r g b) -> rgb(from var(--aiduino-1) r g b), and color-mix(...) gets its own property
    let helpers = 0;
    function split(value, add) {
        const start = value.search(/from\s+(?:color-mix|oklab|oklch|rgba?|hsla?|color)\(/);
        if (start < 0) return value;
        const from = value.indexOf('(', start);
        let end = from;
        for (let depth = 0; end < value.length; end++) {
            if (value[end] === '(') depth++;
            else if (value[end] === ')' && --depth === 0) break;
        }
        const begin = start + value.slice(start).match(/^from\s+/)[0].length;
        const name = `--aiduino-${++helpers}`;
        declareColour(name);
        add(name, split(value.slice(begin, end + 1), add));
        return `${value.slice(0, begin)}var(${name})${split(value.slice(end + 1), add)}`;
    }

    function declare(sheet) {
        const values = new Map();
        const optional = new Set();
        const walk = rules => {
            for (const rule of rules) {
                if (rule.cssRules?.length) walk(rule.cssRules);
                if (!rule.style) continue;
                for (const found of rule.cssText.matchAll(/var\((--[\w-]+)\s*,/g)) optional.add(found[1]);
                for (const name of [...rule.style]) {
                    if (!name.startsWith('--')) continue;
                    const text = rule.style.getPropertyValue(name);
                    const simple = split(text, (helper, value) => rule.style.setProperty(helper, value));
                    if (simple !== text) rule.style.setProperty(name, simple, rule.style.getPropertyPriority(name));
                    if (!values.has(name)) values.set(name, []);
                    values.get(name).push(rule.style.getPropertyValue(name).trim());
                }
            }
        };
        walk(sheet.cssRules);
        const colours = new Set();
        const isColour = value => {
            const other = value.match(/^var\((--[\w-]+)(?:\s*,.*)?\)$/)?.[1];
            return other ? colours.has(other) || THEME.test(other) : COLOUR.test(value);
        };
        for (let before = -1; before !== colours.size;) {
            before = colours.size;
            for (const [name, list] of values) if (list.every(isColour)) colours.add(name);
        }
        for (const name of colours) {
            // With a declared property, var(--name, other) would never use the other value
            if (!optional.has(name)) declareColour(name);
        }
    }

    /** Finished colours for the mixed ones, on the body because all tokens of the page are there */
    const finished = new Set();
    let probe = null;
    function finish() {
        const { body } = document;
        if (!body || !declared.size) return;
        for (const name of finished) body.style.removeProperty(name);
        finished.clear();
        if (!probe) {
            probe = document.createElement('span');
            probe.hidden = true;
        }
        if (!probe.isConnected) body.append(probe);
        const tokens = getComputedStyle(body);
        const result = getComputedStyle(probe);
        for (let round = 0, changed = true; changed && round < 10; round++) {
            changed = false;
            for (const name of declared) {
                const value = tokens.getPropertyValue(name);
                if (!value.includes('color-mix(')) continue;
                probe.style.color = '';
                probe.style.color = value;
                if (!probe.style.color || result.color.includes('color-mix(')) continue;
                body.style.setProperty(name, result.color);
                finished.add(name);
                changed = true;
            }
        }
    }
    let waiting = 0;
    const finishSoon = () => {
        cancelAnimationFrame(waiting);
        waiting = requestAnimationFrame(finish);
    };

    document.addEventListener('DOMContentLoaded', () => {
        finish();
        // Another theme, or another state of the page
        new MutationObserver(finishSoon).observe(document.documentElement, { attributes: true });
        new MutationObserver(records => {
            if (records.some(record => record.attributeName !== 'style')) finishSoon();
        }).observe(document.body, { attributes: true });
    });
    document.addEventListener('load', event => {
        if (!/\/newLook\.css(?:$|\?)/.test(event.target.href || '')) return;
        try {
            declare(event.target.sheet);
            finish();
        } catch (error) {
            console.warn('AI.duino colours: ' + error.message);
        }
    }, true);
    CSS.supports = (...query) => query[0] === TEST || supports(...query);
})();
