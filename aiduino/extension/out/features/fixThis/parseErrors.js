/*
 * AI.duino Local - Read the errors in the output of Arduino IDE
 *
 * Licensed under the Apache License, Version 2.0
 */

"use strict";

const ERROR = /^((?:[A-Za-z]:)?[^:\n]+):(\d+):(?:(\d+):)?\s*(fatal error|error):\s*(.+)$/;
const LINKER = /undefined reference to|multiple definition of|region [`'"]?\w+['"]? overflowed|section .* will not fit/;
const FAILED = /^exit status \d+|^Compilation error|^Error compiling|collect2(?:\.exe)?: error/m;
const MAX_TEXT = 3000;

/** The compiler writes curly quotes on some systems and broken ones on others */
const plain = text => text.replace(/[‘’`´]|â€˜|â€™/g, "'").replace(/\s*\[-[\w=-]+\]\s*$/, '');

/**
 * @param {string} output - Text of the output panel
 * @returns {{failed: boolean, errors: {file: string|null, line: number, column: number, message: string}[], text: string}}
 */
function parseErrors(output) {
    const errors = [];
    const lines = output.replace(/\r/g, '').split('\n');
    let first = -1;
    lines.forEach((line, index) => {
        const match = line.match(ERROR);
        if (match) {
            errors.push({ file: match[1], line: Number(match[2]), column: Number(match[3] || 1), message: plain(match[5]) });
        } else if (LINKER.test(line)) {
            errors.push({ file: null, line: 0, column: 0, message: plain(line.replace(/^.*?:\s*(?=undefined|multiple|region|section)/, '')) });
        } else return;
        if (first < 0) first = index;
    });
    // The line before the first error often says in which function it is
    if (first > 0 && /: In (?:member )?function|: At global scope/.test(lines[first - 1])) first--;
    const text = first < 0 ? '' : lines.slice(first).filter(line => !/^exit status|^Compilation error|^Using library|^Multiple libraries/.test(line)).join('\n').trim();
    return {
        failed: errors.length > 0 && FAILED.test(output),
        errors,
        text: text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n...` : text
    };
}

/** Long paths say nothing to the model and tell the name of the user */
function shorten(text, folder) {
    const both = [folder + '\\', folder + '/', folder.replace(/\\/g, '/') + '/'];
    return both.reduce((result, path) => result.split(path).join(''), text).replace(/(?:[A-Za-z]:)?[\\/](?:[^\\/:\n]+[\\/])+(?=[^\\/:\n]+:\d+:)/g, '');
}

module.exports = { parseErrors, shorten };
