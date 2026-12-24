/*
 * AI.duino Local - Remembers the choices of the user
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Arduino IDE writes the memory of extensions to the disk only about once a minute. Whoever picks a
 * model and closes the window right away would lose the choice. This file is written at once, and all
 * windows see the same.
 */

"use strict";

const fs = require('fs');
const path = require('path');

class Memory {
    /** @param {string} file @param {Object} old - globalState, where older versions kept it */
    constructor(file, old) {
        this.file = file;
        this.old = old;
        this.values = {};
        this.time = 0;
    }

    read() {
        try {
            const { mtimeMs } = fs.statSync(this.file);
            if (mtimeMs !== this.time) { this.values = JSON.parse(fs.readFileSync(this.file, 'utf8')); this.time = mtimeMs; }
        } catch { /* nothing yet, or another window is writing: what is known counts */ }
        return this.values;
    }

    get(name, usual) {
        const value = this.read()[name] ?? this.old?.get(name);
        return value ?? usual;
    }

    async update(name, value) {
        this.values = { ...this.read(), [name]: value };
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        // First beside it, so that a crash cannot leave half a file
        const next = `${this.file}.${process.pid}`;
        fs.writeFileSync(next, JSON.stringify(this.values));
        fs.renameSync(next, this.file);
        this.time = fs.statSync(this.file).mtimeMs;
    }
}

module.exports = { Memory };
