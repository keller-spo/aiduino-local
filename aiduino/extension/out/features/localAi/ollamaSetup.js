/*
 * AI.duino Local - Find, start and install Ollama
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Windows: downloads the official installer from ollama.com, checks that it is signed, and
 * runs it. It installs into the folder of the user and does not ask for administrator rights.
 * macOS and Linux: opens the download page, because installing there takes other steps.
 */

"use strict";

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const { spawn, execFile } = require('child_process');

const SETUP_URL = 'https://ollama.com/download/OllamaSetup.exe';
const PAGE_URL = 'https://ollama.com/download';
const START_TIMEOUT = 40000;
const MAX_REDIRECTS = 5;
const PROGRESS_MS = 200;

/** Where the program may be */
function candidates(platform = process.platform, env = process.env) {
    if (platform === 'win32') {
        return [env.LOCALAPPDATA, env.ProgramFiles].filter(Boolean).flatMap(base => [
            path.join(base, 'Programs', 'Ollama', 'ollama app.exe'),
            path.join(base, 'Ollama', 'ollama app.exe'),
            path.join(base, 'Programs', 'Ollama', 'ollama.exe')
        ]);
    }
    if (platform === 'darwin') return ['/Applications/Ollama.app', path.join(os.homedir(), 'Applications/Ollama.app')];
    return ['/usr/local/bin/ollama', '/usr/bin/ollama', path.join(os.homedir(), '.local/bin/ollama')];
}

const find = (platform, env) => candidates(platform, env).find(file => fs.existsSync(file)) || null;

/** The program without a window and without an icon beside the clock */
function program(platform = process.platform, env = process.env) {
    const file = find(platform, env);
    if (!file) return null;
    const plain = platform === 'win32' ? path.join(path.dirname(file), 'ollama.exe') : platform === 'darwin' ? path.join(file, 'Contents', 'Resources', 'ollama') : file;
    return fs.existsSync(plain) ? plain : null;
}

/**
 * Ollama wants to start with Windows. If AI.duino Local has installed it, it only runs with Arduino IDE
 * instead. Never done with an Ollama that somebody has installed himself.
 */
async function onlyWithIde(env = process.env) {
    if (process.platform !== 'win32') return;
    if (env.APPDATA) await fs.promises.rm(path.join(env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Ollama.lnk'), { force: true }).catch(() => { });
    for (const name of ['ollama app.exe', 'ollama.exe']) await new Promise(resolve => execFile('taskkill', ['/IM', name, '/T', '/F'], { windowsHide: true, timeout: 10000 }, () => resolve()));
}

async function waitUntilRunning(ollama, timeout = START_TIMEOUT, signal) {
    for (const end = Date.now() + timeout; Date.now() < end;) {
        if (signal?.aborted) return false;
        if (await ollama.version()) return true;
        await new Promise(resolve => setTimeout(resolve, 700));
    }
    return false;
}

function download(url, file, { signal, onProgress }, redirects = 0) {
    return new Promise((resolve, reject) => {
        https.get(url, { signal }, response => {
            const { statusCode, headers } = response;
            if (statusCode >= 300 && statusCode < 400 && headers.location) {
                response.resume();
                const next = new URL(headers.location, url);
                if (redirects >= MAX_REDIRECTS || next.protocol !== 'https:') { reject(new Error('The download address is not right.')); return; }
                resolve(download(next, file, { signal, onProgress }, redirects + 1));
                return;
            }
            if (statusCode !== 200) { response.resume(); reject(new Error(`The download failed (${statusCode}).`)); return; }
            const total = Number(headers['content-length']) || 0;
            let done = 0, shown = 0;
            const target = fs.createWriteStream(file);
            response.on('data', chunk => {
                done += chunk.length;
                if (Date.now() - shown > PROGRESS_MS) { shown = Date.now(); onProgress({ done, total, text: 'Downloading Ollama' }); }
            });
            response.on('error', reject);
            target.on('error', reject);
            target.on('finish', () => total && done < total ? reject(new Error('The download stopped too early.')) : resolve());
            response.pipe(target);
        }).on('error', reject);
    });
}

/** Windows knows who signed a program. Anything that is not from Ollama is not started. */
function signer(file) {
    const command = "$s = Get-AuthenticodeSignature -LiteralPath $env:AIDUINO_FILE; \"$($s.Status)|$($s.SignerCertificate.Subject)\"";
    return new Promise(resolve => {
        execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', command],
            { env: { ...process.env, AIDUINO_FILE: file }, windowsHide: true, timeout: 60000 },
            (error, stdout) => resolve(error ? '' : String(stdout).trim()));
    });
}

const isFromOllama = text => /^Valid\|.*\bOllama\b/i.test(text);

/**
 * Download and install on Windows
 * @returns {Promise<boolean>} installed. It is started by power.js.
 */
async function install(ollama, { signal, onProgress }) {
    const folder = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'aiduino-'));
    const file = path.join(folder, 'OllamaSetup.exe');
    try {
        await download(SETUP_URL, file, { signal, onProgress });
        onProgress({ done: 1, total: 1, text: 'Checking the download' });
        if (!isFromOllama(await signer(file))) throw new Error('The downloaded file is not signed by Ollama, so it was not started. Get it from ollama.com yourself.');
        onProgress({ done: 1, total: 1, text: 'Installing Ollama' });
        await new Promise((resolve, reject) => {
            const child = spawn(file, ['/SILENT', '/NORESTART', '/SUPPRESSMSGBOXES'], { stdio: 'ignore' });
            child.on('error', () => reject(new Error('This PC does not allow the Ollama installer to start.')));
            child.on('exit', code => code === 0 ? resolve() : reject(new Error(`The Ollama installer stopped (${code}).`)));
        });
        onProgress({ done: 1, total: 1, text: 'Starting Ollama' });
        await waitUntilRunning(ollama, 15000, signal);      // its installer starts it
        await onlyWithIde();
        return true;
    } finally {
        await fs.promises.rm(folder, { recursive: true, force: true }).catch(() => { });
    }
}

module.exports = { find, program, candidates, install, onlyWithIde, waitUntilRunning, isFromOllama, PAGE_URL };
