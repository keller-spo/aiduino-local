/*
 * AI.duino Local - Typo-tolerant matching for the suggestion list
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The list of the IDE only finds names that contain the typed letters in the same order.
 * One wrong letter ("pimMode") and it is empty. This module measures how many typing
 * mistakes lie between the typed letters and the beginning of a name.
 */

"use strict";

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEYS = new Map();
ROWS.forEach((row, y) => [...row].forEach((key, x) => KEYS.set(key, [x + y * 0.4, y])));

function areNeighbours(a, b) {
    const first = KEYS.get(a);
    const second = KEYS.get(b);
    return Boolean(first && second) && Math.abs(first[0] - second[0]) <= 1.1 && Math.abs(first[1] - second[1]) <= 1;
}

/** Are the letters of word in name, in this order? This is what the IDE accepts. */
function isSubsequence(word, name) {
    const small = name.toLowerCase();
    let at = -1;
    for (const char of word.toLowerCase()) {
        at = small.indexOf(char, at + 1);
        if (at < 0) return false;
    }
    return true;
}

/** Mistakes that are still accepted for this number of typed letters */
function allowedMistakes(length) {
    if (length < 3) return 0;
    if (length < 5) return 1;
    if (length < 7) return 1.5;
    return length < 10 ? 2.2 : 3;
}

/**
 * Typing mistakes between word and the best matching beginning of name
 * @param {string} word - Typed letters
 * @param {string} name - Candidate
 * @param {number} limit - Stop when it gets worse than this
 * @returns {number} Cost, Infinity above the limit
 */
function typoDistance(word, name, limit = allowedMistakes(word.length)) {
    const a = word.toLowerCase();
    const b = name.toLowerCase().slice(0, a.length + 4);
    let beforeLast = null;
    let last = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        let best = i;
        for (let j = 1; j <= b.length; j++) {
            const same = a[i - 1] === b[j - 1];
            const replace = same ? 0 : areNeighbours(a[i - 1], b[j - 1]) ? 0.8 : 1;
            const doubled = i > 1 && a[i - 1] === a[i - 2] ? 0.7 : 1;
            let cost = Math.min(last[j - 1] + replace, last[j] + doubled, row[j - 1] + 1);
            // Two letters swapped is one mistake
            if (beforeLast && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, beforeLast[j - 2] + 0.8);
            row.push(cost);
            best = Math.min(best, cost);
        }
        if (best > limit) return Infinity;
        beforeLast = last;
        last = row;
    }
    let result = Infinity;
    for (let j = 1; j <= b.length; j++) result = Math.min(result, last[j] + (name.length - j) * 0.02);
    // People rarely get the first letter wrong
    if (a[0] !== b[0]) result += 0.4;
    // The letters that must be typed for the rest of the name do not count as mistakes
    return result - Math.max(0, name.length - b.length) * 0.02 > limit + 0.4 ? Infinity : result;
}

/**
 * Best corrections for a mistyped word
 * @param {string} word - Typed letters
 * @param {Array} symbols - [{name, weight}]
 * @param {number} count - Maximum number
 * @returns {Array} [{symbol, distance}], best first
 */
function corrections(word, symbols, count = 5) {
    const limit = allowedMistakes(word.length);
    if (!limit) return [];
    return symbols
        .map(symbol => ({ symbol, distance: typoDistance(word, symbol.name, limit) }))
        .filter(entry => entry.distance <= limit + 0.4 && entry.distance < Infinity)
        .sort((x, y) => (x.distance - (x.symbol.weight || 0) * 0.1) - (y.distance - (y.symbol.weight || 0) * 0.1)
            || x.symbol.name.length - y.symbol.name.length)
        .slice(0, count);
}

/**
 * Names that contain the typed letters in order, best first
 */
function matches(word, symbols) {
    const small = word.toLowerCase();
    return symbols
        .filter(symbol => isSubsequence(word, symbol.name))
        .map(symbol => {
            const prefix = symbol.name.startsWith(word) ? 3 : symbol.name.toLowerCase().startsWith(small) ? 2.5 : 0;
            return { symbol, rank: prefix + (symbol.weight || 0) - symbol.name.length * 0.01 };
        })
        .sort((x, y) => y.rank - x.rank)
        .map(entry => entry.symbol);
}

const hasPrefixMatch = (word, symbols) => {
    const small = word.toLowerCase();
    return symbols.some(symbol => symbol.name.toLowerCase().startsWith(small));
};

module.exports = { isSubsequence, typoDistance, corrections, matches, hasPrefixMatch };
