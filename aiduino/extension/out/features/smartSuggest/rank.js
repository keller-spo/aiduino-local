/*
 * AI.duino Local - What comes next? Puts the likely names on top of the suggestion list
 *
 * Licensed under the Apache License, Version 2.0
 *
 * No AI model is needed for this. habits.json holds how often names follow each other in real
 * sketches (counted by tools/suggest/train.mjs): what stands at the second place of
 * pinMode(, what follows lcd.setCursor(), what stands in setup(). Together with what this sketch
 * did before, that gives points to every name.
 *
 * If a local model is running, it helps to sort: the ghost text asks it for the next words anyway,
 * and with every word come the 20 most likely ones. The idea to sort a list of names like this in
 * one go is from the paper "TreeRanker" (Cipollone and others, JetBrains and TU Delft, 2025). This is
 * a program of our own, without their code.
 * No dependency on the vscode module.
 */

"use strict";

const FEATURES = ['habit', 'place', 'arg', 'operator', 'after', 'member', 'sameArg', 'samePlace', 'used', 'recent', 'pair', 'justUsed', 'declaredHere',
    'case', 'prefix', 'hump', 'length', 'fresh', 'isConst', 'isCall', 'parameter', 'inCall', 'alike', 'assigned'];
const RARE = -9;        // logarithm for "never seen"
const NEAR = 6000;      // characters before the cursor that are looked at closely

const OTHER = new Set(['if', 'for', 'while', 'switch', 'return', 'sizeof', 'else', 'do', 'case']);

/** Texts and comments become spaces, so that every position stays the same */
const blank = text => text.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/g, match =>
    (match[0] === '"' ? '"' : ' ') + match.slice(1).replace(/[^\n]/g, ' '));

/** Names that belong to a user and mean nothing elsewhere become their kind */
const KIND = { constant: '#const', function: '#function', method: '#method', object: '#object', class: '#class', keyword: '#keyword', file: '#file' };
const general = (symbol, vocabulary) => vocabulary.has(symbol.name) ? symbol.name : KIND[symbol.kind] || '#variable';

/**
 * Where is the cursor?
 * @param {string} before - Code before the word at the cursor
 * @param {Object} context - Result of contextAt in symbols.js
 */
function placeAt(before, context) {
    const code = blank(before.slice(-NEAR)).replace(/\s+$/, '');
    // Innermost open bracket of this statement
    let depth = 0, commas = 0, call = null, i = code.length - 1, end = code.length;
    for (; i >= 0; i--) {
        const char = code[i];
        if (char === ')' || char === ']') depth++;
        else if (char === '(' || char === '[') {
            if (depth) { depth--; continue; }
            const name = code.slice(0, i).match(/((?:\.|->)\s*)?([A-Za-z_]\w*)\s*$/);
            call = char === '[' ? '[]' : name ? (name[1] ? '.' : '') + name[2] : '()';
            end = i;
            break;
        } else if (depth) continue;
        else if (char === ',') commas++;
        else if (char === ';' || char === '{' || char === '}') break;
    }
    const last = code.match(/([A-Za-z_]\w*|\d+|[=!<>]=|&&|\|\||[+*/%&|<>-]=?|\S)$/)?.[0] || '';
    const start = !last || /[;{}]$/.test(code) || (last === ')' && /\b(?:if|for|while)\s*\([^;{}]*\)$/.test(code)) || last === 'else' || last === ':';
    // digitalRead(x) == ?   state == ?
    const compared = /^(?:[=!<>]=?|[<>])$|^==$/.test(last) ? code.slice(0, -last.length).match(/(?:([A-Za-z_]\w*)\s*\([^()]*\)|([A-Za-z_]\w*))\s*$/) : null;
    // The statement before: its call, and on which object
    const calls = [...code.matchAll(/(?:([A-Za-z_]\w*)\s*(?:\.|->)\s*)?([A-Za-z_]\w*)\s*\(/g)].filter(match => !OTHER.has(match[2]));
    const previous = calls.length ? calls[calls.length - 1] : null;
    const block = [...code.matchAll(/\b(setup|loop)\s*\(\s*(?:void)?\s*\)\s*\{|(?:^|\n)[\w*&<>]+[ \t*&]+(\w+)\s*\([^;{}]*\)\s*\{/g)].pop();
    let level = 0;
    if (block) for (const char of code.slice(block.index)) level += char === '{' ? 1 : char === '}' ? -1 : 0;
    return {
        code, start, last,
        arg: call && call !== '()' ? `${call}#${commas}` : null,
        // What stands in this call already, and what gets the value
        inCall: new Set(code.slice(end).match(/[A-Za-z_]\w*/g)),
        left: code.match(/([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)?[+*\/|&-]?=[^=;{}]*$/)?.[1] || null,
        operator: start ? null : compared ? `${last} ${compared[1] ? `${compared[1]}()` : '#name'}` : `op ${/^\w+$/.test(last) && !/^(?:return|case|new)$/.test(last) ? '#name' : last}`,
        place: context.kind === 'member' ? 'member' : start ? `start ${!block || level <= 0 ? 'file' : block[1] || 'function'}` : call ? 'inside' : 'middle',
        after: start || context.kind === 'member' ? previous && (previous[1] ? `.${previous[2]}` : previous[2]) : null,
        same: previous && context.kind === 'member' ? calls.filter(match => match[1] === context.object).pop()?.[2] || '' : null
    };
}

/** What this sketch has done so far */
function memoryOf(before, place) {
    const code = blank(before), words = new Map(), args = new Set(), pairs = new Map();
    let index = 0, last = '';
    for (const match of code.matchAll(/[A-Za-z_]\w*|[^\s\w]/g)) {
        const word = match[0];
        if (/\w/.test(word)) {
            const entry = words.get(word) || { count: 0, last: 0 };
            entry.count++;
            entry.last = ++index;
            words.set(word, entry);
        }
        // Which name came after these two?
        const key = last;
        if (/^[A-Za-z_]/.test(word)) { let next = pairs.get(key); if (!next) pairs.set(key, next = new Map()); next.set(word, (next.get(word) || 0) + 1); }
        last = /\w/.test(word) ? word : `${last.split(' ')[0]} ${word}`;
    }
    if (place.arg) {
        const [call, number] = [place.arg.split('#')[0], Number(place.arg.split('#')[1])];
        const name = call.replace(/^\./, '');
        for (const match of code.matchAll(new RegExp(`${call[0] === '.' ? '(?:\\.|->)\\s*' : '(?<![.\\w])'}${name.replace(/\W/g, '\\$&')}\\s*\\(([^;{}]*?)\\)\\s*[;)&|,<>=!+-]`, 'g'))) {
            const word = match[1].split(',')[number]?.match(/^\s*([A-Za-z_]\w*)/)?.[1];
            if (word) args.add(word);
        }
    }
    return { words, args, next: pairs.get(last) || new Map(), index };
}

/**
 * How likely does the model find a name?
 * @param {Array} steps - [{token, logprob, top: [{token, logprob}]}], the way the model went by itself
 * @param {string} name
 * @returns {number} Logarithm of the chance. A name that leaves the way gets its chance at the crossing.
 */
function modelChance(steps, name) {
    const open = rest => Math.min(3, rest * 0.25);      // others can begin like this too
    let sum = 0, done = 0;
    for (const { token, logprob, top } of steps) {
        const rest = name.slice(done), fits = text => {
            const word = (done ? text : text.trimStart()).match(/^\w*/)[0], ended = word.length < (done ? text : text.trimStart()).length;
            if (!rest) return word ? -1 : ended ? 0 : -1;
            return word && (ended ? word === rest : rest.startsWith(word)) ? word.length : -1;
        };
        const step = fits(token);
        if (step >= 0) {
            sum += logprob;
            done += step;
            if (!rest || /\w\W/.test(token.trimStart())) return sum;
            continue;
        }
        const other = top.map(one => ({ chance: one.logprob, step: fits(one.token), token: one.token })).filter(one => one.step >= 0).sort((x, y) => y.chance - x.chance)[0];
        if (other) return sum + other.chance - open(rest.length - other.step);
        return sum + Math.min(...top.map(one => one.logprob), -5) - 1;
    }
    return sum - open(name.length - done);
}

const MODEL = 0.8;      // what the opinion of the model counts beside the habits

class Ranker {
    /** @param {Object} habits - {words: [names], tables: {name: {key: {name: count}}}, weights: {feature: number}, values} */
    constructor(habits) {
        this.vocabulary = new Set(habits.words);
        this.tables = habits.tables;
        this.choices = habits.choices || {};
        this.weights = FEATURES.map(name => habits.weights?.[name] || 0);
        this.totals = new WeakMap();
    }

    /** Logarithm of how often a name stands here, with a little for the ones never seen */
    chance(table, key, name) {
        const row = key != null && Object.hasOwn(this.tables[table], key) ? this.tables[table][key] : null;
        if (!row) return null;
        let total = this.totals.get(row);
        if (!total) this.totals.set(row, total = Object.values(row).reduce((sum, count) => sum + count, 0));
        return Math.log(((Object.hasOwn(row, name) ? row[name] : 0) + 0.02) / (total + 1));
    }

    /** One line of numbers for each symbol */
    features(symbols, before, context) {
        const place = placeAt(before, context), memory = memoryOf(before, place), word = context.word || '', small = word.toLowerCase();
        const names = symbols.map(symbol => general(symbol, this.vocabulary));
        // A kind like "#variable" is shared by all of them
        const crowd = new Map();
        for (const name of names) if (name[0] === '#') crowd.set(name, (crowd.get(name) || 0) + 1);
        const nextTotal = [...memory.next.values()].reduce((sum, count) => sum + count, 0);
        const object = context.kind === 'member' ? this.objectKey(context) : null;
        const wanted = parts(context.parameter?.(place.arg) || ''), neighbours = [...place.inCall].map(parts), left = parts(place.left || '');
        return symbols.map((symbol, index) => {
            const name = names[index], share = name[0] === '#' ? Math.log(crowd.get(name)) * 0.7 : 0;
            const look = (table, key) => { const value = this.chance(table, key, name); return value === null ? null : Math.max(RARE, value - share); };
            const base = look('habit', context.kind) ?? RARE, used = memory.words.get(symbol.name);
            const or = value => value === null ? 0 : value - base;      // how much more often than usual
            const tail = symbol.name.slice(word.length), own = parts(symbol.name);
            return [
                base,
                or(look('place', place.place)),
                or(look('arg', place.arg)),
                or(look('operator', place.operator)),
                or(look('after', place.after)),
                object ? or(look('member', place.same ? `${object} ${place.same}` : object) ?? look('member', object)) : 0,
                memory.args.has(symbol.name) ? 1 : 0,
                nextTotal ? (memory.next.get(symbol.name) || 0) / (nextTotal + 1) : 0,
                used ? Math.log1p(used.count) : 0,
                used ? Math.exp(-(memory.index - used.last) / 40) : 0,
                nextTotal && memory.next.has(symbol.name) ? 1 : 0,
                used && memory.index - used.last < 2 ? 1 : 0,
                symbol.detail === 'from this sketch' || (symbol.weight || 0) > 1 ? 1 : 0,
                word && symbol.name.startsWith(word) ? 1 : 0,
                word && symbol.name.toLowerCase().startsWith(small) ? 1 : 0,
                word && humps(symbol.name).startsWith(small) ? 1 : 0,
                Math.min(tail.length, 20) / 10,
                (symbol.weight || 0),
                symbol.kind === 'constant' && place.start ? 1 : 0,
                (symbol.kind === 'function' || symbol.kind === 'method') ? place.start ? 1 : -0.3 : 0,
                wanted.length ? common(wanted, own) : 0,
                place.inCall.has(symbol.name) ? 1 : 0,
                Math.max(0, ...neighbours.map(other => common(other, own))),
                left.length && place.left !== symbol.name ? common(left, own) : 0
            ];
        });
    }

    objectKey({ object, type }) {
        for (const key of [type, object]) if (key && Object.hasOwn(this.tables.member, key)) return key;
        return null;
    }

    /**
     * Most likely first
     * @param {Array} symbols - Names that fit to the typed letters
     * @returns {Array} [{symbol, points}]
     */
    rank(symbols, before, context) {
        const rows = this.features(symbols, before, context), steps = context.steps?.length ? context.steps : null;
        return symbols.map((symbol, index) => ({
            symbol,
            points: rows[index].reduce((sum, value, i) => sum + value * this.weights[i], 0)
                + (steps ? (context.trust ?? MODEL) * Math.max(-14, modelChance(steps, symbol.name)) : 0)
        }))
            .sort((a, b) => b.points - a.points || a.symbol.name.length - b.symbol.name.length);
    }
}

/** ledPin -> led, pin */
const split = new Map();
function parts(name) {
    let found = split.get(name);
    if (!found) {
        if (split.size > 20000) split.clear();
        split.set(name, found = (name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+/g) || []).map(part => part.toLowerCase().replace(/(?<=..)s$/, '')).filter(part => part.length > 1));
    }
    return found;
}
/** Which part of the words do two names share? The last word says what it is. */
const common = (a, b) => a.length && b.length ? (a.filter(part => b.includes(part)).length / Math.max(a.length, b.length) + (a[a.length - 1] === b[b.length - 1] ? 1 : 0)) / 2 : 0;

/** digitalWrite -> dw, LED_BUILTIN -> lb */
const humps = name => [...name.matchAll(/^[A-Za-z]|(?<=_)[A-Za-z\d]|(?<=[a-z\d])[A-Z]|(?<=[A-Za-z])\d/g)].map(match => match[0]).join('').toLowerCase();

module.exports = { Ranker, modelChance, placeAt, FEATURES, general, blank, humps };
