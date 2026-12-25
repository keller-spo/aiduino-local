/*
 * AI.duino Local - Keeps the local AI tied to Arduino IDE
 *
 * Licensed under the Apache License, Version 2.0
 *
 * A small program of its own, started by power.js. It starts Ollama if nothing answers there, and
 * looks once a second whether a window of Arduino IDE is still open. When the last one is gone, also
 * after a crash, or when somebody has stopped the local AI, it takes the models out of the memory
 * and ends the Ollama that it has started. An Ollama that was running before is left alone.
 *
 *   node guard.js folder http://127.0.0.1:11434 /path/to/ollama
 *
 * folder/windows/123   an open window, 123 is the number of its process
 * folder/off           somebody has stopped the local AI
 * folder/models.json   what was loaded: ["qwen3.5:4b"]
 * folder/guard.json    this program: {pid, server}
 */

"use strict";

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');

const LOOK_MS = 1000;
const START_MS = 40000;

const alive = pid => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const readJson = (file, usual) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return usual; } };
const remove = file => { try { fs.unlinkSync(file); } catch { /* gone already */ } };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function ask(url, route, body, timeout = 5000) {
    return new Promise(resolve => {
        const request = http.request(url + route, { method: body ? 'POST' : 'GET', timeout, headers: body ? { 'Content-Type': 'application/json' } : {} }, answer => {
            answer.resume();
            answer.on('end', () => resolve(answer.statusCode === 200));
            answer.on('error', () => resolve(false));
        });
        request.on('error', () => resolve(false));
        request.on('timeout', () => request.destroy());
        request.end(body && JSON.stringify(body));
    });
}

/** Windows of Arduino IDE that are open. Notes of windows that crashed are removed. */
function openWindows(folder) {
    let names = [];
    try { names = fs.readdirSync(path.join(folder, 'windows')); } catch { /* none yet */ }
    return names.filter(name => {
        if (alive(Number(name))) return true;
        remove(path.join(folder, 'windows', name));
        return false;
    });
}

/** With everything that it has started itself */
function end(pid) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true });
    else try { process.kill(-pid, 'SIGTERM'); } catch { /* gone already */ }
}

async function main([folder, url, program]) {
    const note = path.join(folder, 'guard.json'), off = path.join(folder, 'off');
    const other = readJson(note, null);
    if (other && other.pid !== process.pid && alive(other.pid)) return;
    let server = null, ended = false;
    const write = () => fs.writeFileSync(note, JSON.stringify({ pid: process.pid, server: server && !ended ? server.pid : null }));
    write();
    if (!await ask(url, '/api/version')) {
        if (!program) { remove(note); return; }
        const log = fs.openSync(path.join(folder, 'ollama.log'), 'w');
        // Without a limit, Ollama keeps old questions in up to 8 GB of the normal memory, for each model
        const env = { LLAMA_ARG_CACHE_RAM: '512', ...process.env };
        server = spawn(program, ['serve'], { detached: process.platform !== 'win32', stdio: ['ignore', log, log], windowsHide: true, env });
        server.on('error', () => { ended = true; });
        server.on('exit', () => { ended = true; });
        write();
        for (const until = Date.now() + START_MS; Date.now() < until && !ended && !await ask(url, '/api/version'); await wait(300));
    }
    while (openWindows(folder).length && !fs.existsSync(off) && !(server && ended)) await wait(LOOK_MS);
    // First out of the memory: with an Ollama of somebody else that is all that has to be done
    if (!server) for (const model of readJson(path.join(folder, 'models.json'), [])) await ask(url, '/api/generate', { model, keep_alive: 0 });
    else if (!ended) end(server.pid);
    remove(note);
}

if (require.main === module) main(process.argv.slice(2)).then(() => process.exit(0), () => process.exit(1));

module.exports = { alive, openWindows, readJson, remove };
