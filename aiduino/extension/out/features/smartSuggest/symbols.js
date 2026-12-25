/*
 * AI.duino Local - Every name that makes sense at the cursor
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Collected from the Arduino language, the included libraries, the core of the selected
 * board and the sketch itself. Nothing is compiled, so it keeps working while the sketch
 * has errors. No dependency on the vscode module.
 */

"use strict";

const { GLOBALS, MEMBERS, PRINT, STREAM, KEYWORDS } = require('./coreSymbols');
const { parseHeader, stripCode } = require('../inlineCompletion/libraryContext');

const parametersOf = text => text.slice(text.indexOf('(') + 1, text.lastIndexOf(')')).trim();

/**
 * What is at the cursor?
 * @param {string} before - Code before the cursor
 * @returns {Object|null} {word, kind: 'include'|'member'|'name', object}; null in comments, texts and numbers
 */
function contextAt(before) {
    const line = before.slice(before.lastIndexOf('\n') + 1);
    const include = line.match(/^\s*#\s*include\s*[<"]([\w./-]*)$/);
    if (include) return { kind: 'include', word: include[1] };
    // Remove closed texts and comments; whatever is left open contains the cursor
    const rest = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*.*?\*\//g, '');
    if (/["']|\/\//.test(rest)) return null;
    if (before.lastIndexOf('/*') > before.lastIndexOf('*/')) return null;
    const word = line.match(/[A-Za-z_]\w*$/)?.[0] || '';
    const front = line.slice(0, line.length - word.length);
    if (/[\w]$/.test(front) || (!word && /\d$/.test(line))) return null;
    const member = front.match(/(?:^|[^\w.>)\]])([A-Za-z_]\w*)\s*(?:\.|->)\s*$/);
    if (member) return { kind: 'member', word, object: member[1] };
    // a.b.c, f().x and a::b are left to the language server
    if (/(?:\.|->|::)\s*$/.test(front)) return null;
    return { kind: 'name', word };
}

/** Names the sketch declares, without the ones that are only used (they could be typos) */
function declaredNames(source) {
    const text = stripCode(source);
    const found = new Map();
    const add = (name, kind, detail, parameters) => {
        if (!KEYWORDS.has(name) && !found.has(name)) found.set(name, { name, kind, detail, parameters, weight: 1.2 });
    };
    for (const match of source.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)/gm)) add(match[1], 'constant', 'from this sketch');
    for (const match of text.matchAll(/^[ \t]*(?:[\w:<>]+[ \t*&]+)+(\w+)[ \t]*\(([^(){};]*)\)\s*\{/gm)) {
        add(match[1], 'function', `${match[1]}(${match[2].replace(/\s+/g, ' ').trim()})`, match[2]);
    }
    const NO_TYPE = /^(?:return|new|delete|else|case|goto|class|struct|enum|using|namespace|public|private|protected|typedef|if|while|for|switch|do)$/;
    for (const match of text.matchAll(/\b([A-Za-z_]\w*)(?:\s*<[^;<>(){}]*>)?(?:\s*[*&]+\s*|\s+)([A-Za-z_]\w*)\s*(?=[[({;=,)])([^;{}()]*)/g)) {
        const [, type, name, more] = match;
        if (NO_TYPE.test(type)) continue;
        add(name, 'variable', type);
        // int a = 1, b = 2;
        if (/^[^)]*;?$/.test(more)) for (const next of more.matchAll(/,\s*[*&]*\s*([A-Za-z_]\w*)\s*(?=[[=,]|$)/g)) add(next[1], 'variable', type);
    }
    return [...found.values()];
}

/** Words the sketch uses at least twice, wherever they come from. Only once could be a typo. */
function usedWords(source) {
    const count = new Map(), called = new Set();
    for (const [, name, bracket] of stripCode(source).matchAll(/(?<![.>\w])([A-Za-z]\w{2,})(\s*\()?/g)) {
        count.set(name, (count.get(name) || 0) + 1);
        if (bracket) called.add(name);
    }
    return [...count].filter(([name, times]) => times > 1 || /^[A-Z][A-Z0-9_]+$/.test(name))
        .map(([name]) => ({ name, kind: called.has(name) ? 'function' : 'variable', detail: 'Used in this sketch', parameters: '', weight: 0.3 }));
}

/** Is the cursor in a function? A class body does not count. */
function insideFunction(before) {
    const code = stripCode(before), open = [];
    for (let i = 0; i < code.length; i++) {
        if (code[i] === '{') open.push(/\b(?:class|struct|enum|union|namespace)\b[^;(){}]*$/.test(code.slice(Math.max(0, i - 120), i)));
        else if (code[i] === '}') open.pop();
    }
    return open.length > 0 && !open[open.length - 1];
}

class SymbolIndex {
    /**
     * @param {LibraryContext} libraries - Reads the headers
     * @param {Function} getCoreHeaders - Returns the header files of the board core
     */
    constructor(libraries, getCoreHeaders = () => []) {
        this.libraries = libraries;
        this.getCoreHeaders = getCoreHeaders;
        this.core = null;       // {key, functions, classes, instances}
    }

    /** Functions of the selected board, e.g. ledcWrite() on an ESP32 */
    readCore() {
        const files = this.getCoreHeaders();
        const key = files.join('|');
        if (this.core?.key === key) return this.core;
        const core = { key, macros: new Set(), functions: new Map(), classes: new Map(), instances: {}, names: new Map() };
        for (const file of files) {
            const parsed = this.libraries.read(file);
            if (!parsed) continue;
            parsed.macros.forEach(name => core.macros.add(name));
            for (const entry of parsed.functions) if (!core.functions.has(entry.name)) core.functions.set(entry.name, entry);
            for (const entry of parsed.classes) if (!core.classes.has(entry.name)) core.classes.set(entry.name, entry);
            Object.assign(core.instances, parsed.instances);
            for (const { name, kind } of [...parsed.names, ...parsed.constants.map(name => ({ name, kind: 'constant' }))]) if (!core.names.has(name)) core.names.set(name, kind);
        }
        this.core = core;
        return core;
    }

    membersOfClass(name, find, seen = new Set()) {
        if (seen.has(name)) return [];
        seen.add(name);
        const entry = find(name);
        if (!entry) return { Print: PRINT, Stream: [...STREAM, ...PRINT], String: MEMBERS.String }[name] || [];
        const own = [
            ...entry.methods.filter(method => method.name !== name)
                .map(method => ({ name: method.name, kind: 'method', detail: method.text, parameters: parametersOf(method.text), doc: `From ${name}`, weight: 0.8 })),
            ...entry.fields.map(field => ({ name: field, kind: 'variable', detail: `From ${name}`, weight: 0.8 }))
        ];
        return own.concat(...entry.bases.map(base => this.membersOfClass(base, find, seen)));
    }

    /**
     * All names that fit at the cursor
     * @param {string} source - Sketch without the word at the cursor
     * @param {Object} context - Result of contextAt
     * @param {Array} tabs - Texts of the other sketch files
     * @returns {Array} [{name, kind, detail, parameters, doc, weight}]
     */
    at(source, context, tabs = [], before = source) {
        const all = [source, ...tabs].join('\n');
        if (context.kind === 'include') {
            return [...this.libraries.getIndex().keys()].map(name => ({ name, kind: 'file', detail: 'Installed library', weight: 0.5 }));
        }
        const api = this.libraries.load(all);
        const own = parseHeader(all);
        const core = this.readCore();
        const find = name => own.classes.find(entry => entry.name === name) || api.classes.get(name) || core.classes.get(name);
        let symbols;

        if (context.kind === 'member') {
            const { object } = context;
            const type = this.typeOf(source, object, tabs);
            symbols = /^Serial\d?$/.test(object)
                ? [...MEMBERS.Serial, ...(type ? this.membersOfClass(type, find) : [])]
                : type ? this.membersOfClass(type, find) : [];
            // What the sketch does with this object already, because the class can be unknown
            const own = new Set(symbols.map(symbol => symbol.name));
            for (const match of stripCode(all).matchAll(new RegExp(`\\b${object}[ \\t]*(?:\\.|->)[ \\t]*(\\w+)([ \\t]*\\()?`, 'g'))) {
                if (!own.has(match[1]) && own.add(match[1])) symbols.push({ name: match[1], kind: match[2] ? 'method' : 'variable', detail: 'Used in this sketch', parameters: '', weight: 0.6 });
            }
        } else {
            symbols = [
                ...declaredNames(all),
                ...GLOBALS,
                ...own.classes.map(entry => ({ name: entry.name, kind: 'class', detail: 'from this sketch', weight: 1 })),
                ...api.headers.flatMap(header => [
                    ...header.classes.map(name => ({ name, kind: 'class', detail: header.name, weight: 0.7 })),
                    ...header.functions.map(entry => ({ name: entry.name, kind: 'function', detail: entry.text, parameters: parametersOf(entry.text), doc: `From ${header.name}`, weight: 0.5 })),
                    ...header.constants.map(name => ({ name, kind: 'constant', detail: header.name, weight: 0.3 })),
                    ...header.names.map(({ name, kind }) => ({ name, kind, detail: header.name, weight: 0.3 }))
                ]),
                ...Object.entries(api.instances).map(([name, type]) => ({ name, kind: 'object', detail: type, weight: 0.8 })),
                ...[...core.functions.values()].map(entry => ({ name: entry.name, kind: 'function', detail: entry.text, parameters: parametersOf(entry.text), doc: 'From the board core', weight: 0.2 })),
                ...[...core.classes.keys()].map(name => ({ name, kind: 'class', detail: 'Board', weight: 0.2 })),
                ...Object.entries(core.instances).map(([name, type]) => ({ name, kind: 'object', detail: type, weight: 0.2 })),
                ...[...core.names].map(([name, kind]) => ({ name, kind, detail: 'Board', weight: 0.1 })),
                ...usedWords(all)
            ];
        }
        const seen = new Set(['setup', 'loop']);       // nobody calls these two
        // Words that only make sense in a class or outside of functions
        if (context.kind === 'name' && insideFunction(before)) for (const word of ['public', 'private', 'protected', 'virtual', 'extern', 'inline', 'typedef']) seen.add(word);
        // Serial_ and _delay are for the inside of the board
        return symbols.filter(symbol => !symbol.name.startsWith('_') && !(symbol.name.endsWith('_') && symbol.kind === 'class') && !seen.has(symbol.name) && seen.add(symbol.name));
    }

    /** Class of an object in the sketch: lcd is a LiquidCrystal */
    typeOf(source, object, tabs = []) {
        const all = [source, ...tabs].join('\n'), api = this.libraries.load(all), core = this.readCore();
        return this.libraries.objects(api, all)[object]
            || declaredNames(all).find(symbol => symbol.name === object && symbol.kind === 'variable')?.detail
            || api.instances[object] || core.instances[object] || null;
    }

    /**
     * Installed libraries that begin like this word and are not in the sketch yet
     * @returns {Array} Classes with the header they need: [{name, kind, detail, include}]
     */
    libraryClasses(source, word) {
        if (word.length < 3) return [];
        const small = word.toLowerCase(), result = [];
        const included = new Set([...source.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"\n]+)[>"]/gm)].map(match => match[1]));
        for (const [header, files] of this.libraries.getIndex()) {
            const base = header.replace(/\.\w+$/, '');
            if (included.has(header) || !base.toLowerCase().startsWith(small)) continue;
            // Only the class (or object) with the name of the header. WiFi.h has the object WiFi.
            const parsed = this.libraries.read(files[0]);
            const found = parsed?.classes.some(entry => entry.name === base) ? 'class' : Object.hasOwn(parsed?.instances || {}, base) ? 'object' : null;
            if (found) result.push({ name: base, kind: found, detail: `Adds #include <${header}>`, include: header, weight: 0.4 });
            if (result.length >= 4) break;
        }
        return result;
    }

    /**
     * Name of a parameter: 'pinMode#0' is pin, '.setCursor#1' is row
     * @returns {string} Empty if nobody knows
     */
    parameterOf(source, place, tabs = []) {
        const [, member, name, number] = place?.match(/^(\.?)(\w+)#(\d+)$/) || [];
        if (!name) return '';
        const all = [source, ...tabs].join('\n'), api = this.libraries.load(all);
        let text = null;
        if (!member) text = GLOBALS.find(symbol => symbol.name === name)?.parameters
            ?? api.headers.flatMap(header => header.functions).find(entry => entry.name === name)?.text.replace(/^[^(]*\(|\)$/g, '')
            ?? declaredNames(all).find(symbol => symbol.name === name)?.parameters;
        else for (const entry of api.classes.values()) {
            const method = entry.methods.filter(one => one.name === name).sort((a, b) => b.text.length - a.text.length)[0];
            if (method) { text = parametersOf(method.text); break; }
        }
        // int pin = 3, const char *text
        return text?.split(',')[number]?.replace(/=.*$|\[.*$/g, '').match(/(\w+)\s*$/)?.[1] || '';
    }

    /** Every name that can be called in this sketch, to recognise invented functions */
    names(source, tabs = []) {
        const all = [source, ...tabs].join('\n');
        const api = this.libraries.load(all);
        const core = this.readCore();
        const names = new Set([...GLOBALS, ...declaredNames(all)].map(symbol => symbol.name));
        for (const entry of [...api.classes.keys(), ...core.classes.keys(), ...core.functions.keys(), ...core.macros, ...api.functions]) names.add(entry);
        // Functions and macros the user already calls are fine, whatever they are
        for (const match of all.matchAll(/([A-Za-z_]\w*)\s*\(/g)) names.add(match[1]);
        return names;
    }
}

module.exports = { SymbolIndex, contextAt, declaredNames };
