/*
 * AI.duino Local - Keeps the local model on Arduino code
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The model learned from all kinds of C++. Two things turn it into an Arduino model:
 *   1. ExampleFinder: an example sketch that is similar to the current one goes along with
 *      every request. The examples are already on this computer (IDE and libraries).
 *   2. findForeign(): suggestions with desktop C++ or unknown functions are removed.
 * No dependency on the vscode module.
 */

"use strict";

const fs = require('fs');
const path = require('path');

const MAX_EXAMPLES = 1500;
const EXAMPLE_SIZE = 1500;          // characters that go to the model
const KEEP_MS = 300000;             // keep the choice, changing it costs the server time

// Things that belong to programs for a PC
const DESKTOP = /\bstd::|\b(?:cout|cin|cerr|endl)\b|\bint\s+main\s*\(|\busing\s+namespace\s+std\b|\bsystem\s*\(|\bSystem\.out\b|\bconsole\.log\b|#\s*include\s*<(?:iostream|fstream|sstream|bits\/stdc\+\+\.h|windows\.h|conio\.h|unistd\.h|pthread\.h|thread|filesystem)>/;

// C functions that exist on every board, and macros of the core
const C_FUNCTIONS = new Set(`if for while switch return sizeof defined catch alignof decltype static_cast reinterpret_cast const_cast
strcat strncat strncpy strncmp strcasecmp strchr strrchr strstr strtok strtok_r strtol strtoul strtod strdup atoi atol atof itoa utoa ltoa ultoa
dtostrf sprintf vsnprintf printf sscanf memcmp memmove memchr malloc calloc realloc free isnan isinf fabs fmod fmin fmax log log10 exp
atan atan2 asin acos sinh cosh tanh cbrt hypot trunc lround labs radians degrees isdigit isalpha isalnum isspace isupper islower isprint
isxdigit toupper tolower isPunct isPrintable isHexadecimalDigit isWhitespace isControl isGraph isAscii toAscii toUpperCase toLowerCase
pgm_read_byte pgm_read_word pgm_read_dword pgm_read_float pgm_read_ptr pgm_read_byte_near pgm_read_word_near strcpy_P strlen_P strcmp_P
memcpy_P sprintf_P snprintf_P PSTR FPSTR ISR sei cli _BV _delay_ms _delay_us bitToggle word makeWord swap digitalPinToPort digitalPinToBitMask
portOutputRegister portInputRegister portModeRegister analogReadResolution analogWriteResolution analogWriteFrequency attachInterruptArg
digitalPinToPCICR digitalPinToPCMSK abort exit assert time setup loop serialEvent`.trim().split(/\s+/));

const namesIn = text => new Set(text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, ' ').match(/[A-Za-z_]\w{3,}/g) || []);
const includesIn = text => new Set([...text.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"\n]+)[>"]/gm)].map(match => match[1]));

/** Header comments say who wrote a sketch, not how it works */
function withoutIntro(text) {
    return text.replace(/\r\n/g, '\n').replace(/^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)+/, '').replace(/\n{3,}/g, '\n\n');
}

class ExampleFinder {
    /** @param {Function} getFolders - Returns {examples: [folders], libraries: [folders]} */
    constructor(getFolders) {
        this.getFolders = getFolders;
        this.files = null;      // [{file, library}]
        this.cache = new Map(); // file -> {names, includes, text}
        this.last = null;       // {key, time, example}
    }

    list() {
        if (this.files) return this.files;
        const files = [];
        const walk = (folder, library, depth) => {
            if (depth > 5 || files.length >= MAX_EXAMPLES) return;
            let entries = [];
            try {
                entries = fs.readdirSync(folder, { withFileTypes: true });
            } catch { /* not there */ }
            for (const entry of entries) {
                const full = path.join(folder, entry.name);
                if (entry.isDirectory()) walk(full, library, depth + 1);
                else if (/\.ino$/i.test(entry.name)) files.push({ file: full, library });
            }
        };
        const { examples, libraries } = this.getFolders();
        examples.forEach(folder => walk(folder, null, 0));
        for (const folder of libraries) {
            let names = [];
            try {
                names = fs.readdirSync(folder);
            } catch { /* not there */ }
            for (const name of names) walk(path.join(folder, name, 'examples'), name, 0);
        }
        this.files = files;
        return files;
    }

    read(file) {
        if (!this.cache.has(file)) {
            let entry = null;
            try {
                const text = fs.readFileSync(file, 'utf8');
                if (text.length < 40000) entry = { names: namesIn(text), includes: includesIn(text), text: withoutIntro(text) };
            } catch { /* unreadable */ }
            this.cache.set(file, entry);
        }
        return this.cache.get(file);
    }

    /**
     * The example that has most in common with the sketch
     * @param {string} source - The sketch
     * @param {string} ownFile - Path of the sketch, an opened example must not find itself
     * @returns {Object|null} {name, text}
     */
    find(source, ownFile = '') {
        const includes = includesIn(source);
        const key = `${ownFile}|${[...includes].join('|')}`;
        if (this.last?.key === key && Date.now() - this.last.time < KEEP_MS) return this.last.example;

        const names = namesIn(source);
        const usage = new Map();
        const entries = this.list().filter(({ file }) => file !== ownFile).map(({ file }) => ({ file, entry: this.read(file) })).filter(item => item.entry);
        for (const { entry } of entries) for (const name of entry.names) usage.set(name, (usage.get(name) || 0) + 1);
        let best = null;
        for (const { file, entry } of entries) {
            let score = 0;
            // A name that few examples use says more than digitalWrite
            for (const name of names) if (entry.names.has(name)) score += Math.log(1 + entries.length / usage.get(name));
            for (const name of includes) if (entry.includes.has(name)) score += 12;
            for (const name of entry.includes) if (!includes.has(name)) score -= 4;
            score /= Math.sqrt(40 + entry.names.size);
            if (!best || score > best.score) best = { score, file, entry };
        }
        const example = best && best.score > 0.8 ? { name: path.basename(best.file), text: this.cut(best.entry.text, names) } : null;
        this.last = { key, time: Date.now(), example };
        return example;
    }

    /** The part of the example that is closest to the sketch, in whole lines */
    cut(text, names) {
        if (text.length <= EXAMPLE_SIZE) return text;
        const lines = text.split('\n');
        const values = lines.map(line => (line.match(/[A-Za-z_]\w{3,}/g) || []).filter(name => names.has(name)).length);
        let best = { value: -1, from: 0, to: 0 };
        for (let from = 0, to = 0, size = 0, value = 0; from < lines.length; from++) {
            while (to < lines.length && size + lines[to].length + 1 <= EXAMPLE_SIZE) {
                size += lines[to].length + 1;
                value += values[to++];
            }
            if (value > best.value) best = { value, from, to };
            if (to === from) to++;
            else {
                size -= lines[from].length + 1;
                value -= values[from];
            }
        }
        return lines.slice(best.from, best.to).join('\n');
    }
}

/**
 * Does a line contain something that does not belong in this sketch?
 * @param {string} line - Whole line
 * @param {number} start - Where the suggestion begins in the line
 * @param {string} source - The sketch
 * @param {Set} known - All known names, see SymbolIndex.names
 * @returns {string|null} What is wrong
 */
function findForeign(line, start, source, known) {
    const code = line.replace(/"(?:\\.|[^"\\])*"|\/\/.*$/g, match => ' '.repeat(match.length));
    const desktop = code.match(DESKTOP);
    if (desktop && desktop.index + desktop[0].length > start && !DESKTOP.test(source)) return desktop[0].trim();
    for (const match of code.matchAll(/(?<![\w.>:~])([A-Za-z_]\w*)\s*\(/g)) {
        if (match.index + match[0].length <= start) continue;
        const name = match[1];
        // "void blink(" and "Servo arm(" declare something new
        if (/(?:^|[;{}(,])\s*(?:[\w:<>]+[\s*&]+)+$/.test(code.slice(0, match.index)) && !/\b(?:return|else|new|case)\s+$/.test(code.slice(0, match.index))) continue;
        if (!C_FUNCTIONS.has(name) && !known.has(name)) return `${name}()`;
    }
    return null;
}

module.exports = { ExampleFinder, findForeign };
