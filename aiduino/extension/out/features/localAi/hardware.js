/*
 * AI.duino Local - What is in this computer?
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Reads memory, processor, graphics card and free disk space. Nothing is changed, nothing
 * is sent anywhere, and no administrator rights are needed. Whatever cannot be read counts
 * as "not there", so the recommendation stays on the safe side.
 */

"use strict";

const os = require('os');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { readNvidia, rateCard, shortCpu } = require('./advisor');

const GB = 1024 ** 3;
const TOOL_TIMEOUT = 6000;  // ms
const DISPLAY_CLASS = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}';

function run(file, args) {
    return new Promise(resolve => {
        execFile(file, args, { timeout: TOOL_TIMEOUT, windowsHide: true, maxBuffer: 4e6 }, (error, stdout) => resolve(error ? '' : String(stdout)));
    });
}

/** Output of "reg query ... /s": one block for each display adapter */
function parseRegistry(text) {
    return text.split(/\r?\n(?=HKEY_)/).map(block => {
        const name = block.match(/^\s+DriverDesc\s+REG_SZ\s+(.+?)\s*$/m)?.[1];
        const size = block.match(/^\s+HardwareInformation\.qwMemorySize\s+REG_QWORD\s+(0x[0-9a-f]+)/mi)?.[1];
        return name && size ? { name, vramGB: Number(BigInt(size)) / GB } : null;
    }).filter(Boolean);
}

async function findCards(platform) {
    const nvidia = readNvidia(await run('nvidia-smi', ['--query-gpu=name,memory.total,driver_version', '--format=csv,noheader,nounits']), platform);
    if (nvidia.length) return nvidia;
    if (platform === 'win32') {
        return parseRegistry(await run('reg', ['query', DISPLAY_CLASS, '/s'])).map(rateCard);
    }
    if (platform === 'linux') {
        try {
            const cards = [];
            for (const entry of fs.readdirSync('/sys/class/drm').filter(name => /^card\d+$/.test(name))) {
                const file = `/sys/class/drm/${entry}/device/mem_info_vram_total`;
                if (!fs.existsSync(file)) continue;
                const vramGB = Number(fs.readFileSync(file, 'utf8')) / GB;
                cards.push({ name: 'Radeon graphics card', vramGB, usable: vramGB >= 3.5 });
            }
            return cards;
        } catch { /* no such folder */ }
    }
    return [];
}

/** Where Ollama puts its models */
function modelFolder(env = process.env) {
    return env.OLLAMA_MODELS || path.join(os.homedir(), '.ollama', 'models');
}

async function freeDisk(folder) {
    // The folder may not exist yet, its drive does
    for (let place = folder; ; place = path.dirname(place)) {
        try {
            const info = await fs.promises.statfs(place);
            return info.bavail * info.bsize / 1e9;
        } catch {
            if (path.dirname(place) === place) return null;
        }
    }
}

/** @returns {Promise<Object>} what advisor.recommend() wants */
async function detect({ platform = process.platform, arch = process.arch } = {}) {
    const cpus = os.cpus();
    const unified = platform === 'darwin' && arch === 'arm64';
    return {
        platform,
        cpu: shortCpu(cpus[0]?.model),
        // cpus() counts threads, and most processors have two for each core
        cores: Math.max(1, cpus.length > 4 ? Math.round(cpus.length / 2) : cpus.length),
        ramGB: os.totalmem() / GB,
        unified,
        gpus: unified ? [] : await findCards(platform),
        diskGB: await freeDisk(modelFolder())
    };
}

module.exports = { detect, parseRegistry, modelFolder, freeDisk };
