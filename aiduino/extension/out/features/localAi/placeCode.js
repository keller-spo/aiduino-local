/*
 * AI.duino Local - Put code from the chat into the sketch
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Pasting an answer at the cursor often gives a second loop() that does not compile.
 * So a function that the sketch already has is replaced, a new one goes to the end, and
 * includes and variables go to the top. Loose lines go to the cursor.
 */

"use strict";

const HEAD = /(?:^|[;}\n])[ \t]*((?:(?:static|inline|const|volatile|unsigned|signed|long|short|struct|enum|IRAM_ATTR|ICACHE_RAM_ATTR)\s+)*[A-Za-z_][\w:<>]*(?:\s*[*&]+\s*|\s+)(?:IRAM_ATTR\s+|ICACHE_RAM_ATTR\s+)?)([A-Za-z_]\w*)\s*\(([^(){};]*)\)\s*(?:const\s*)?\{/g;
const NO_FUNCTION = new Set(['if', 'for', 'while', 'switch', 'else', 'do', 'return', 'catch']);
const LEFT_OUT = /(?:\/\/|\/\*)\s*(?:\.\.\.|…)|(?:\/\/|\/\*)[^\n]*\b(?:rest of (?:the|your)|remaining (?:code|part)|existing code|same as (?:before|above)|(?:stays|remains?) (?:the same|unchanged)|your code here|other code|previous code)\b|^\s*(?:\.\.\.|…)\s*$/im;
const DECLARED = /^\s*(?:(?:static|const|constexpr|volatile|unsigned|signed|long|short)\s+)*[A-Za-z_][\w:<>]*[\s*&]+([A-Za-z_]\w*)\s*(?:=[^;]*|\[[^;]*|\([^;]*\))?;|^\s*#\s*define\s+(\w+)/;

/** Same length, but comments and texts are blank, so that brackets can be counted */
function blank(text) {
    return text.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g,
        match => match.replace(/[^\n]/g, ' '));
}

function endOfBlock(code, open) {
    let depth = 0;
    for (let i = open; i < code.length; i++) {
        if (code[i] === '{') depth++;
        else if (code[i] === '}' && --depth === 0) return i + 1;
    }
    return -1;
}

/** Functions at the top level: {name, count of parameters, start, end} */
function functions(text) {
    const code = blank(text);
    const found = [];
    let depth = 0, counted = 0, match;
    HEAD.lastIndex = 0;
    while ((match = HEAD.exec(code))) {
        const nameAt = match.index + match[0].lastIndexOf(match[2], match[0].lastIndexOf('('));
        const start = match.index + match[0].indexOf(match[1]);
        for (; counted < start; counted++) depth += code[counted] === '{' ? 1 : code[counted] === '}' ? -1 : 0;
        const open = match.index + match[0].length - 1;
        if (depth !== 0 || NO_FUNCTION.has(match[2]) || /^(?:else|return|new)\b/.test(match[1].trim())) { HEAD.lastIndex = open; continue; }
        const end = endOfBlock(code, open);
        if (end < 0) break;
        found.push({ name: match[2], parameters: match[3].trim() && match[3].trim() !== 'void' ? match[3].split(',').length : 0, start, end, nameAt });
        HEAD.lastIndex = end - 1;   // the closing bracket may stand before the next function
    }
    return found;
}

/** Comment lines directly above belong to the function */
function withComment(text, start) {
    let at = text.lastIndexOf('\n', start - 1) + 1;
    while (at > 0) {
        const before = text.lastIndexOf('\n', at - 2) + 1;
        if (!/^\s*(\/\/|\/\*.*\*\/\s*$)/.test(text.slice(before, at - 1))) break;
        at = before;
    }
    return at;
}

/** Line after the last include or, without one, after the comment at the top */
function afterIncludes(text) {
    let at = 0;
    for (const match of text.matchAll(/^[ \t]*#[ \t]*include[^\n]*(?:\n|$)/gm)) at = match.index + match[0].length;
    if (!at) at = text.match(/^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*)\s*?\n)+/)?.[0].length || 0;
    return at;
}

function indentLike(block, indent) {
    const lines = block.replace(/\s+$/, '').split('\n');
    const least = Math.min(...lines.filter(line => line.trim()).map(line => line.match(/^\s*/)[0].length));
    return lines.map(line => line.trim() ? indent + line.slice(least) : '').join('\n');
}

const list = names => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];

/**
 * @param {string} source - Text of the file
 * @param {string} block - Code from the answer
 * @param {{start: number, end: number}} selection - Cursor or selected part
 * @returns {{edits: {start: number, end: number, text: string}[], done: string}|{problem: string}}
 */
function place(source, block, selection) {
    const code = block.replace(/\r\n/g, '\n').replace(/^\n+|\s+$/g, '');
    if (!code) return { problem: 'There is no code in it.' };
    const news = functions(code), olds = functions(source);
    const names = news.map(fn => fn.name);

    // A whole sketch
    if (names.includes('setup') && names.includes('loop') && LEFT_OUT.test(code) === false
        && olds.every(old => names.includes(old.name))) {
        return { edits: [{ start: 0, end: source.length, text: `${code}\n` }], done: 'Replaced the whole sketch' };
    }

    if (!news.length) {
        const nl = source.lastIndexOf('\n', selection.start - 1) + 1;
        // Includes never go into the middle of a function
        const loose = [], top = [];
        for (const line of code.split('\n')) (/^\s*#\s*include/.test(line) ? top : loose).push(line);
        const edits = [];
        const missing = top.filter(line => !source.includes(line.trim()));
        if (missing.length) {
            const at = afterIncludes(source);
            edits.push({ start: at, end: at, text: missing.map(line => `${line.trim()}\n`).join('') });
        }
        const rest = loose.join('\n').replace(/^\n+|\s+$/g, '');
        if (rest) {
            if (selection.end > selection.start) {
                const indent = source.slice(nl).match(/^[ \t]*/)[0];
                const whole = !source.slice(nl, selection.start).trim();
                edits.push({ start: whole ? nl : selection.start, end: selection.end, text: indentLike(rest, whole ? indent : '') + (source[selection.end - 1] === '\n' ? '\n' : '') });
            } else {
                let end = source.indexOf('\n', selection.start);
                if (end < 0) end = source.length;
                const line = source.slice(nl, end);
                const indent = line.match(/^\s*/)[0] + (/\{\s*(\/\/.*)?$/.test(line) ? '  ' : '');
                edits.push(line.trim()
                    ? { start: end, end, text: `\n${indentLike(rest, indent)}` }
                    : { start: nl, end, text: indentLike(rest, indent) });
            }
        }
        if (!edits.length) return { problem: 'The sketch already has this.' };
        return { edits, done: selection.end > selection.start ? 'Replaced the selected part' : 'Put it at the cursor' };
    }

    const edits = [], replaced = [], added = [];
    for (const fn of news) {
        const text = code.slice(withComment(code, fn.start), fn.end);
        const same = olds.filter(old => old.name === fn.name);
        const old = same.find(entry => entry.parameters === fn.parameters) || (same.length === 1 ? same[0] : null);
        if (old) {
            if (LEFT_OUT.test(code.slice(fn.start, fn.end))) {
                return { problem: `The answer leaves out parts of ${fn.name}(), so putting it in would delete your code.` };
            }
            // Keep the comment of the sketch if the answer has none
            const own = withComment(code, fn.start) < code.lastIndexOf('\n', fn.start - 1) + 1;
            edits.push({ start: own ? withComment(source, old.start) : old.start, end: old.end, text: own ? text : code.slice(fn.start, fn.end) });
            replaced.push(`${fn.name}()`);
        } else {
            added.push({ name: `${fn.name}()`, text });
        }
    }
    if (added.length) {
        const end = source.replace(/\s+$/, '').length;
        edits.push({ start: end, end: source.length, text: `\n\n${added.map(fn => fn.text.trim()).join('\n\n')}\n` });
    }

    // What stands outside of the functions: includes and variables
    let outside = '', at = 0;
    for (const fn of news) { outside += code.slice(at, withComment(code, fn.start)); at = fn.end; }
    outside += code.slice(at);
    const top = [];
    const codeLines = source.split('\n').map(line => line.trim());
    for (const line of outside.split('\n')) {
        const plain = line.trim();
        if (!plain || /^(\/\/|\/\*|\*)/.test(plain) || /^\w+\s*\([^)]*\);$/.test(plain) || codeLines.includes(plain)) continue;
        const name = plain.match(DECLARED)?.slice(1).find(Boolean);
        if (name) {
            const old = [...source.matchAll(/^.*$/gm)].find(row => !/^\s/.test(row[0]) && row[0].match(DECLARED)?.slice(1).includes(name));
            if (old) { edits.push({ start: old.index, end: old.index + old[0].length, text: plain }); continue; }
        }
        top.push(plain);
    }
    if (top.length) {
        const includes = top.filter(line => /^#\s*include/.test(line)), others = top.filter(line => !/^#\s*include/.test(line));
        const place = afterIncludes(source);
        edits.push({ start: place, end: place, text: [...includes, ...others].map(line => `${line}\n`).join('') });
    }

    const parts = [];
    if (replaced.length) parts.push(`replaced ${list(replaced)}`);
    if (added.length) parts.push(`added ${list(added.map(fn => fn.name))}`);
    if (top.length) parts.push(`added ${top.length} line${top.length > 1 ? 's' : ''} at the top`);
    const done = parts.join(', ');
    return { edits: edits.sort((a, b) => a.start - b.start), done: done[0].toUpperCase() + done.slice(1) };
}

/** For tests: the text after the edits */
function apply(source, edits) {
    let text = source;
    for (const { start, end, text: piece } of [...edits].sort((a, b) => b.start - a.start)) text = text.slice(0, start) + piece + text.slice(end);
    return text;
}

module.exports = { place, apply, functions, blank };
