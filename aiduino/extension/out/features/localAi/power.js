/*
 * AI.duino Local - Switches the local AI on and off
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The local AI belongs to Arduino IDE: it starts with the first window and ends with the last one.
 * In between it can be stopped at any time, for example to have the graphics memory for a game,
 * while Arduino IDE stays open. All windows share one state, see guard.js.
 */

"use strict";

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { alive, openWindows, readJson, remove } = require('./guard');

const KEEP = '10m';                 // a loaded model stays that long after the last sign of life
const SIGN_MS = 4 * 60 * 1000;
const LOOK_MS = 2000;               // another window may have stopped it
const START_MS = 45000, STOP_MS = 12000;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

class Power {
    /**
     * @param {Object} options
     * @param {Object} options.ollama - see engines.js
     * @param {string} options.folder - where the windows leave their notes
     * @param {Function} options.program - () => path of the ollama program, or null
     * @param {Function} options.models - async () => [{id, options}] to have ready
     * @param {Function} options.onChange - called with the new state
     */
    constructor({ ollama, folder, program, models, onChange, pid = process.pid }) {
        Object.assign(this, { ollama, folder, program, models, onChange });
        this.state = 'off';         // off, starting, on, stopping
        this.off = path.join(folder, 'off');
        this.guard = path.join(folder, 'guard.json');
        this.window = path.join(folder, 'windows', String(pid));
        this.turn = Promise.resolve();
    }

    set(state) {
        if (this.state === state) return;
        this.state = state;
        this.onChange?.(state);
    }

    guardRuns() {
        const note = readJson(this.guard, null);
        return Boolean(note && alive(note.pid));
    }

    /** A window of Arduino IDE has opened. start: the local AI may start with it. */
    async open(start) {
        fs.mkdirSync(path.dirname(this.window), { recursive: true });
        const first = !openWindows(this.folder).length;
        fs.writeFileSync(this.window, '');
        this.timer = setInterval(() => this.look(), LOOK_MS);
        this.timer.unref?.();
        // The first window decides, the others join in
        if (first ? start : !fs.existsSync(this.off) && this.guardRuns()) await this.start();
        else if (first) fs.writeFileSync(this.off, '');
    }

    /** Has another window switched it off or on? Did the program end by itself? */
    look() {
        if (this.state === 'on' && (fs.existsSync(this.off) || !this.guardRuns())) { clearInterval(this.signs); this.set('off'); }
        else if (this.state === 'off' && !fs.existsSync(this.off) && this.guardRuns()) this.start().catch(() => { });
    }

    /** One after the other, so that a quick Stop and Start cannot get mixed up */
    inTurn(work) {
        const result = this.turn.then(work);
        this.turn = result.catch(() => { });
        return result;
    }

    /** Ollama answers afterwards, without a model in the memory. @returns {Promise<boolean>} */
    async server(signal) {
        remove(this.off);
        if (!this.guardRuns()) {
            const program = this.program();
            if (!program && !await this.ollama.version()) return false;
            // The program of Arduino IDE can run plain scripts too
            const child = spawn(process.execPath, ['--max-old-space-size=32', path.join(__dirname, 'guard.js'), this.folder, this.ollama.url, program || ''],
                { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
            child.on('error', () => { });
            child.unref();
        }
        for (const until = Date.now() + START_MS; Date.now() < until && !signal?.aborted; await wait(400)) if (await this.ollama.version()) return true;
        return false;
    }

    start() {
        return this.inTurn(async () => {
            if (this.state === 'on') return true;
            this.set('starting');
            const ready = await this.server();
            if (ready) await this.load();
            this.set(ready && !fs.existsSync(this.off) ? 'on' : 'off');
            clearInterval(this.signs);
            if (this.state === 'on') { this.signs = setInterval(() => this.load(), SIGN_MS); this.signs.unref?.(); }
            return ready;
        });
    }

    /** Put the models into the memory, or tell that they are still needed */
    async load() {
        const models = await this.models().catch(() => []);
        const known = path.join(this.folder, 'models.json');
        if (models.length) fs.writeFileSync(known, JSON.stringify([...new Set([...readJson(known, []), ...models.map(model => model.id)])]));
        for (const { id, options } of models) await this.ollama.load(id, options, KEEP).catch(() => { });
    }

    /** Out of the memory. Arduino IDE stays open. */
    stop() {
        return this.inTurn(async () => {
            clearInterval(this.signs);
            fs.writeFileSync(this.off, '');
            if (this.state !== 'off') this.set('stopping');
            for (const until = Date.now() + STOP_MS; Date.now() < until && this.guardRuns(); await wait(200));
            remove(path.join(this.folder, 'models.json'));
            this.set('off');
        });
    }

    /** This window closes. The guard does the rest if it was the last one. Has to be quick. */
    close() {
        clearInterval(this.timer);
        clearInterval(this.signs);
        remove(this.window);
    }
}

module.exports = { Power };
