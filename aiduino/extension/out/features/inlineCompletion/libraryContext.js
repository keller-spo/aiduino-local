/*
 * AI.duino Local - What the libraries of a sketch really offer
 *
 * Licensed under the Apache License, Version 2.0
 *
 * A small model guesses function names. This module reads the headers of the libraries
 * the sketch includes, and does two things with them:
 *   1. describe(): a short summary of the public functions, sent along with the code
 *   2. check(): removes suggestions that call functions the library does not have
 * Whatever the reader cannot understand for sure (templates, macros, unknown base
 * classes) is never blocked.
 * No dependency on the vscode module, so everything here can be tested with node.
 */

"use strict";

const fs = require('fs');
const os = require('os');
const path = require('path');

const MAX_FILES = 40;           // headers read per sketch
const MAX_DEPTH = 3;            // headers included by headers
const MAX_FILE_SIZE = 400000;
const INDEX_AGE = 60000;        // look for newly installed libraries after this time (ms)
const HEADER = /\.(h|hpp)$/i;

// Classes of the Arduino core that libraries build on
const CORE_CLASSES = {
    Print: ['print', 'println', 'printf', 'write', 'flush', 'availableForWrite', 'getWriteError', 'clearWriteError'],
    Stream: ['available', 'read', 'peek', 'readBytes', 'readBytesUntil', 'readString', 'readStringUntil',
        'parseInt', 'parseFloat', 'setTimeout', 'getTimeout', 'find', 'findUntil'],
    Printable: ['printTo']
};
const CORE_BASES = { Stream: ['Print'] };
// Headers of the core that start with a capital letter but belong to no library
const CORE_HEADERS = new Set(['Arduino.h', 'Print.h', 'Printable.h', 'Stream.h', 'HardwareSerial.h', 'WString.h',
    'IPAddress.h', 'Client.h', 'Server.h', 'Udp.h', 'USBAPI.h', 'PluggableUSB.h', 'WCharacter.h', 'Esp.h']);
const NOT_A_NAME = new Set(['if', 'for', 'while', 'switch', 'return', 'sizeof', 'defined', 'operator', 'decltype',
    'noexcept', 'alignas', '__attribute__', 'static_assert', 'explicit']);

/**
 * Folders with libraries, in the order Arduino uses them
 * @param {Object} options - {home, platform, configFile, fqbn, env}
 * @returns {string[]} Existing folders
 */
function libraryFolders({ home = os.homedir(), platform = process.platform, configFile = null, fqbn = null, env = process.env } = {}) {
    let data = {
        win32: path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'Arduino15'),
        darwin: path.join(home, 'Library', 'Arduino15')
    }[platform] || path.join(home, '.arduino15');
    let user = platform === 'linux' ? path.join(home, 'Arduino') : path.join(home, 'Documents', 'Arduino');

    // The IDE config knows a moved sketchbook
    try {
        const text = fs.readFileSync(configFile || path.join(home, '.arduinoIDE', 'arduino-cli.yaml'), 'utf8');
        const value = key => text.match(new RegExp(`^\\s+${key}:\\s*(.+?)\\s*$`, 'm'))?.[1].replace(/^(["'])(.*)\1$/, '$2');
        user = value('user') || user;
        data = value('data') || data;
    } catch { /* defaults */ }

    const folders = [path.join(user, 'libraries')];
    const boards = [];
    const list = folder => {
        try {
            return fs.readdirSync(folder, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
        } catch {
            return [];
        }
    };
    // Libraries of the board package, e.g. Wire or WiFi. They differ between boards.
    const [wantedPackage, wantedArch] = (fqbn || '').split(':');
    const packages = path.join(data, 'packages');
    for (const name of list(packages)) {
        if (wantedPackage && name !== wantedPackage) continue;
        const hardware = path.join(packages, name, 'hardware');
        for (const arch of list(hardware)) {
            if (wantedArch && arch !== wantedArch) continue;
            for (const version of list(path.join(hardware, arch))) boards.push(path.join(hardware, arch, version));
        }
    }
    // Board packages installed by hand
    for (const name of list(path.join(user, 'hardware'))) {
        if (wantedPackage && name !== wantedPackage) continue;
        for (const arch of list(path.join(user, 'hardware', name))) {
            if (!wantedArch || arch === wantedArch) boards.push(path.join(user, 'hardware', name, arch));
        }
    }
    folders.push(...boards.map(board => path.join(board, 'libraries')));
    folders.push(path.join(data, 'libraries'));
    return folders.filter(folder => fs.existsSync(folder));
}

/**
 * Header files of the board core. Without a selected board only if there is no choice.
 * @param {Object} options - As for libraryFolders
 * @returns {string[]} Files
 */
function coreHeaders(options) {
    const cores = libraryFolders(options)
        .filter(folder => /[\\/]hardware[\\/]/.test(folder))
        .map(folder => path.join(path.dirname(folder), 'cores'))
        .filter(folder => fs.existsSync(folder));
    if (cores.length !== 1) return [];
    return fs.readdirSync(cores[0]).flatMap(core => {
        const folder = path.join(cores[0], core);
        try {
            return fs.readdirSync(folder).filter(file => HEADER.test(file)).map(file => path.join(folder, file));
        } catch {
            return [];
        }
    });
}

/** Functions outside of classes */
function freeFunctions(text) {
    const outside = [];
    const flat = text.replace(/extern\s*""\s*\{/g, ' ');
    for (let i = 0, from = 0; i <= flat.length; i++) {
        if (i === flat.length || flat[i] === '{') {
            outside.push(flat.slice(from, i));
            const end = i === flat.length ? -1 : closing(flat, i);
            if (end < 0) break;
            i = end;
            from = end + 1;
        }
    }
    const result = [];
    for (const statement of outside.join(';').split(/[;}]/)) {
        const code = statement.replace(/\s+/g, ' ').trim();
        const found = code.match(/^((?:[\w:<>]+[ *&]+)+)(\w+) ?\(/);
        if (!found || /\b(typedef|return|using|operator|class|struct|else|new)\b/.test(found[1])) continue;
        if (NOT_A_NAME.has(found[2]) || found[2].startsWith('_') || found[2] === found[2].toUpperCase()) continue;
        result.push({ name: found[2], text: declaration(code.replace(/^extern /, '')) });
    }
    return result;
}

/** Values of enums, macros that are no plain number, and types: only for the suggestion list */
function otherNames(source, text, constants) {
    const names = new Map(), known = new Set(constants);
    const add = (name, kind) => { if (name && !name.startsWith('_') && !known.has(name) && !names.has(name)) names.set(name, kind); };
    for (const match of text.matchAll(/\benum\s+(class\s+|struct\s+)?(\w+)?\s*(?::\s*\w+\s*)?\{([^{}]*)\}\s*(\w+)?/g)) {
        const [, scoped, name, body, alias] = match;
        add(name, 'class');
        add(alias, 'class');
        if (!scoped) for (const value of body.split(',')) add(value.trim().match(/^[A-Za-z]\w*/)?.[0], 'constant');
    }
    for (const match of text.matchAll(/\btypedef\s+[^;{}()]*?\b(\w+)\s*;|\}\s*(\w+)\s*;/g)) add(match[1] || match[2], 'class');
    // Something must follow, or it only protects the header from being read twice
    for (const match of source.matchAll(/^[ \t]*#[ \t]*define[ \t]+([A-Z][A-Z0-9_]{2,})(\([^)\n]*\))?[ \t]+[^\s/]/gm)) add(match[1], match[2] ? 'function' : 'constant');
    return [...names].map(([name, kind]) => ({ name, kind }));
}

/** Remove comments and preprocessor lines, keep strings harmless */
function stripCode(text) {
    return text
        .replace(/\\\r?\n/g, ' ')
        .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, match => match[0] === '"' ? '""' : ' ')
        .replace(/^[ \t]*#[^\n]*$/gm, '');
}

/** Position of the bracket that closes the one at start, -1 if there is none */
function closing(text, start) {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}' && --depth === 0) return i;
    }
    return -1;
}

/** Function declaration without keywords in front and initialisers behind */
function declaration(code) {
    const text = code.replace(/^(?:(?:virtual|inline|explicit|static|constexpr) )+/, '');
    let depth = 0;
    for (let i = text.indexOf('('); i < text.length; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')' && --depth === 0) return text.slice(0, i + 1);
    }
    return text;
}

/** One constructor and every function once come first; overloads only if there is room */
function sortMethods(entry) {
    const seen = new Set();
    const first = [];
    const rest = [];
    for (const method of entry.methods) {
        (seen.has(method.name) ? rest : first).push(method);
        seen.add(method.name);
    }
    return [...first, ...rest];
}

/** Split a class body into statements with their access; function bodies are dropped */
function statements(body, access) {
    const result = [];
    let current = '';
    for (let i = 0; i < body.length; i++) {
        const char = body[i];
        if (char === '{') {
            const end = closing(body, i);
            if (end < 0) return null;
            i = end;
            // A function body ends the statement; an initialiser or nested type ends with ;
            if (/\)[^()]*$/.test(current) || /\)\s*:/.test(current)) {
                result.push({ access, text: current });
                current = '';
            }
        } else if (char === ';') {
            result.push({ access, text: current });
            current = '';
        } else if (char === ':' && body[i + 1] !== ':' && body[i - 1] !== ':' && /^\s*(public|private|protected)\s*$/.test(current)) {
            access = current.trim();
            current = '';
        } else {
            current += char;
        }
    }
    return result;
}

/**
 * Read the classes, functions and constants of a header
 * @param {string} source - Text of the header
 * @returns {Object} {classes, functions, instances, constants, includes}
 */
function parseHeader(source) {
    const includes = [...source.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"\n]+)[>"]/gm)].map(match => match[1]);
    const constants = [...source.matchAll(/^[ \t]*#[ \t]*define[ \t]+([A-Z][A-Z0-9_]{2,})[ \t]+\(?-?(?:0x[\da-f]+|\d+)\)?[ \t]*(?:\/[/*].*)?\r?$/gim)]
        .map(match => match[1]).filter(name => name === name.toUpperCase());
    const macros = [...source.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)\(/gm)].map(match => match[1]);
    const text = stripCode(source);
    const classes = [];
    const pattern = /(template\s*<[^;{}]*>\s*)?\b(class|struct)\s+((?:[A-Z_][A-Z0-9_]*\s+)?)(\w+)\s*(?:final\s*)?(?::([^;{}]*))?\{/g;

    for (let match; (match = pattern.exec(text));) {
        const start = match.index + match[0].length - 1;
        const end = closing(text, start);
        if (end < 0) break;
        // "enum class" is no class
        if (/\benum\s+$/.test(text.slice(Math.max(0, match.index - 10), match.index))) continue;
        const name = match[4];
        const bases = (match[5] || '').split(',')
            .map(base => base.replace(/\b(public|private|protected|virtual)\b/g, '').trim()).filter(Boolean);
        const parts = statements(text.slice(start + 1, end), match[2] === 'struct' ? 'public' : 'private');
        // open: may have more functions than seen here, so nothing is blocked
        const entry = { name, bases, methods: [], fields: [], members: new Set(), open: !parts || Boolean(match[1]) };

        for (const part of parts || []) {
            const code = part.text.replace(/\s+/g, ' ').trim();
            if (!code) continue;
            if (part.access !== 'public') continue;
            // A macro may stand for whole functions
            if (/^[A-Z][A-Z0-9_]+ ?(\(|$)/.test(code) && code.match(/^\w+/)[0] !== name) entry.open = true;
            const found = code.match(/(~?\w+) ?\(/);
            const called = found && !NOT_A_NAME.has(found[1]) ? found[1] : null;
            if (called && !code.startsWith('typedef') && !/=.*\(/.test(code.slice(0, found.index + 1))) {
                entry.members.add(called);
                if (called.startsWith('_') || called.startsWith('~') || /\boperator\b/.test(code)) continue;
                entry.methods.push({
                    name: called,
                    text: declaration(code)
                });
            } else if (/^using\b/.test(code)) {
                entry.members.add(code.split(/[\s:]+/).pop());
            } else {
                // Variables can be callable too
                for (const word of code.match(/\w+/g) || []) entry.members.add(word);
                if (/^(?:friend|typedef|enum|class|struct|template)\b/.test(code)) continue;
                const [first, ...others] = code.replace(/=[^,]*|\[[^\]]*\]|<[^<>]*>/g, '').split(',');
                for (const field of [first.match(/[\w>] ?[ *&]+(\w+) *$/)?.[1], ...others.map(other => other.match(/\w+/)?.[0])]) {
                    if (field && !field.startsWith('_')) entry.fields.push(field);
                }
            }
        }
        classes.push(entry);
    }

    const instances = {};
    for (const match of text.matchAll(/\bextern\s+(\w+)\s+(\w+)\s*;/g)) instances[match[2]] = match[1];
    // EEPROM.h has a static one
    for (const match of text.matchAll(/^[ \t]*static\s+(\w+)\s+(\w+)\s*;/gm)) if (classes.some(entry => entry.name === match[1])) instances[match[2]] = match[1];
    return { classes, instances, constants, includes, macros, functions: freeFunctions(text), names: otherNames(source, text, constants) };
}

class LibraryContext {
    /** @param {Function} getFolders - Returns the library folders */
    constructor(getFolders) {
        this.getFolders = getFolders;
        this.files = new Map();     // path -> {mtime, parsed}
        this.index = null;          // header name -> [paths]
        this.indexTime = 0;
        this.last = null;           // {key, api}
    }

    /** All headers a sketch can include */
    getIndex() {
        if (this.index && Date.now() - this.indexTime < INDEX_AGE) return this.index;
        const index = new Map();
        const names = folder => {
            try {
                return fs.readdirSync(folder);
            } catch {
                return [];
            }
        };
        for (const folder of this.getFolders()) {
            for (const library of names(folder)) {
                const root = path.join(folder, library);
                const src = path.join(root, 'src');
                for (const place of fs.existsSync(src) ? [src] : [root]) {
                    for (const file of names(place)) {
                        if (!HEADER.test(file)) continue;
                        if (!index.has(file)) index.set(file, []);
                        index.get(file).push(path.join(place, file));
                    }
                }
            }
        }
        this.index = index;
        this.indexTime = Date.now();
        this.last = null;
        return index;
    }

    read(file) {
        try {
            const { mtimeMs, size } = fs.statSync(file);
            const known = this.files.get(file);
            if (known && known.mtime === mtimeMs) return known.parsed;
            const parsed = size > MAX_FILE_SIZE ? null : parseHeader(fs.readFileSync(file, 'utf8'));
            this.files.set(file, { mtime: mtimeMs, parsed });
            return parsed;
        } catch {
            return null;
        }
    }

    /**
     * Everything the included libraries offer
     * @param {string} source - The sketch
     * @returns {Object} {headers: [{name, classes, constants}], classes: Map, instances}
     */
    load(source) {
        const included = [...source.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"\n]+)[>"]/gm)].map(match => match[1]);
        const index = this.getIndex();
        const key = included.join('|');
        if (this.last?.key === key) return this.last.api;

        const api = { headers: [], classes: new Map(), instances: {}, functions: new Set() };
        const seen = new Set();
        const add = (file, depth, unsure) => {
            if (seen.has(file) || seen.size >= MAX_FILES) return;
            seen.add(file);
            const parsed = this.read(file);
            if (!parsed) return;
            for (const entry of parsed.classes) {
                const known = api.classes.get(entry.name);
                if (known) {
                    // The same class twice are variants for different boards: accept the functions of all
                    entry.members.forEach(member => known.members.add(member));
                    known.open = known.open || entry.open;
                } else {
                    api.classes.set(entry.name, { ...entry, members: new Set(entry.members), open: entry.open || unsure });
                }
            }
            Object.assign(api.instances, parsed.instances);
            for (const entry of parsed.functions) api.functions.add(entry.name);
            for (const name of parsed.macros) api.functions.add(name);
            if (depth === 0) {
                api.headers.push({
                    name: path.basename(file),
                    classes: parsed.classes.map(entry => entry.name),
                    constants: parsed.constants,
                    names: parsed.names,
                    functions: parsed.functions
                });
            }
            if (depth >= MAX_DEPTH) return;
            for (const name of parsed.includes) {
                const near = path.join(path.dirname(file), name);
                if (fs.existsSync(near)) add(near, depth + 1, unsure);
                else if (index.has(name)) add(index.get(name)[0], depth + 1, unsure || index.get(name).length > 1);
            }
        };
        for (const name of included) {
            const places = index.get(name);
            if (places) add(places[0], 0, places.length > 1);
        }
        this.last = { key, api };
        return api;
    }

    /** Class and its base classes; complete is false if one of them is unknown */
    family(api, name, seen = new Set()) {
        const names = [];
        let complete = true;
        const visit = current => {
            if (seen.has(current)) return;
            seen.add(current);
            if (CORE_CLASSES[current]) {
                names.push(current);
                (CORE_BASES[current] || []).forEach(visit);
                return;
            }
            const entry = api.classes.get(current);
            if (!entry || entry.open) complete = false;
            if (!entry) return;
            names.push(current);
            entry.bases.forEach(visit);
        };
        visit(name);
        return { names, complete };
    }

    /** Variables of the sketch with a library class as type: {lcd: 'LiquidCrystal'} */
    objects(api, source) {
        const text = stripCode(source);
        const result = {};
        for (const [name, type] of Object.entries(api.instances)) {
            if (api.classes.has(type) && new RegExp(`\\b${name}\\s*\\.`).test(text)) result[name] = type;
        }
        const conflicting = new Set();
        for (const match of text.matchAll(/\b([A-Za-z_]\w*)(?:\s*<[^;<>(){}]*>)?(?:\s*[*&]\s*|\s+)(\w+)\s*(?=[([{;=,)])/g)) {
            const [, type, name] = match;
            if (!/^[A-Za-z_]/.test(name) || ['return', 'new', 'delete', 'else', 'case', 'class', 'struct'].includes(type)) continue;
            // The same name with different types in different functions: do not guess
            if (result[name] && result[name] !== type) conflicting.add(name);
            result[name] = type;
        }
        for (const [name, type] of Object.entries(result)) {
            if (conflicting.has(name) || !api.classes.has(type)) delete result[name];
        }
        return result;
    }

    /**
     * Short summary of the included libraries for the model
     * @param {string} source - The sketch
     * @param {number} budget - Characters for all libraries together
     * @returns {Array} [{name, text}]
     */
    describe(source, budget = 3000) {
        const api = this.load(source);
        const used = new Set(Object.values(this.objects(api, source)));
        const result = [];
        const done = new Set(Object.keys(CORE_CLASSES));
        let left = budget;

        api.headers.forEach((header, position) => {
            const share = Math.floor(left / (api.headers.length - position));
            // Classes the sketch uses, with their base classes; otherwise the main class
            const known = header.classes.filter(name => api.classes.get(name).methods.length);
            const file = header.name.replace(HEADER, '').toLowerCase();
            let wanted = known.filter(name => used.has(name));
            if (!wanted.length) {
                const main = known.find(name => name.toLowerCase() === file)
                    || [...known].sort((a, b) => api.classes.get(b).methods.length - api.classes.get(a).methods.length)[0];
                wanted = main ? [main] : [];
            }
            // Classes from headers behind this one, e.g. FastLED.h -> CFastLED
            const instance = Object.entries(api.instances).find(([name]) => name.toLowerCase() === file);
            if (instance && api.classes.has(instance[1]) && !wanted.includes(instance[1])) wanted.unshift(instance[1]);

            let text = '';
            const names = wanted.flatMap(name => this.family(api, name).names);
            for (const name of names) {
                if (done.has(name)) continue;
                done.add(name);
                const entry = api.classes.get(name);
                let block = `class ${name}${entry.bases.length ? ' : public ' + entry.bases.join(', public ') : ''} {\n`;
                const shown = new Set();
                const missing = new Set();
                for (const method of sortMethods(entry)) {
                    const line = `  ${method.text};\n`;
                    // Keep room for the names of the functions that do not fit
                    if (missing.size || text.length + block.length + line.length + 4 > share * 0.8) {
                        if (!shown.has(method.name)) missing.add(method.name);
                    } else {
                        block += line;
                        shown.add(method.name);
                    }
                }
                let more = '';
                for (const method of missing) {
                    if (text.length + block.length + more.length + method.length + 18 > share) break;
                    more += `${more ? ', ' : '  // also: '}${method}()`;
                }
                if (more) block += `${more}\n`;
                if (text.length + block.length + 4 <= share) text += `${block}};\n`;
            }
            if (instance && text) text += `extern ${instance[1]} ${instance[0]};\n`;
            const constants = header.constants.filter(name => !/_H_?$|^_|VERSION/.test(name)).slice(0, 10);
            if (constants.length && text.length + constants.join(', ').length + 16 <= share) {
                text += `// constants: ${constants.join(', ')}\n`;
            }
            if (!text) return;
            left -= text.length;
            result.push({ name: header.name, text });
        });
        return result;
    }

    /**
     * Cut a suggestion before the first line that uses something that does not exist
     * @param {string} source - The sketch
     * @param {string} before - Text of the line before the cursor
     * @param {string} text - Suggestion
     * @returns {Object} {text, blocked}: blocked names the invented function or header
     */
    check(source, before, text) {
        const api = this.load(source);
        const objects = this.objects(api, `${source}\n${text}`);
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const start = i === 0 ? before.length : 0;
            const blocked = this.findInvented(api, objects, (i === 0 ? before : '') + lines[i], start);
            if (blocked) return { text: lines.slice(0, i).join('\n').replace(/\s+$/, ''), blocked };
        }
        return { text, blocked: null };
    }

    findInvented(api, objects, line, start) {
        const include = line.match(/^\s*#\s*include\s*<([A-Z][\w-]*\.h)>/);
        if (include) {
            const index = this.getIndex();
            const exists = !index.size || index.has(include[1]) || CORE_HEADERS.has(include[1]);
            return exists ? null : include[1];
        }
        const code = line.replace(/"(?:\\.|[^"\\])*"|\/\/.*$/g, match => ' '.repeat(match.length));
        for (const match of code.matchAll(/(?<![\w.>:])(\w+)\s*(?:\.|->)\s*(\w+)\s*\(/g)) {
            const [all, object, method] = match;
            // Only judge what the model wrote, not what the user typed
            if (match.index + all.length <= start) continue;
            const type = Object.prototype.hasOwnProperty.call(objects, object) ? objects[object] : null;
            if (!type) continue;
            const { names, complete } = this.family(api, type);
            if (!complete) continue;
            const exists = names.some(name => CORE_CLASSES[name]
                ? CORE_CLASSES[name].includes(method)
                : api.classes.get(name).members.has(method));
            if (!exists) return `${object}.${method}()`;
        }
        return null;
    }
}

module.exports = { LibraryContext, libraryFolders, coreHeaders, parseHeader, stripCode };
