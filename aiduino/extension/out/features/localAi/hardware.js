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

const GB = 1024 ** 3;
const TOOL_TIMEOUT = 6000;  // ms
const MIN_NVIDIA_DRIVER = { win32: 551.61, linux: 535 };    // what Ollama asks for
const DISPLAY_CLASS = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}';
// Graphics inside the processor share the normal memory and are no help
const BUILT_IN = /intel|radeon(\(tm\))? graphics|vega \d+ graphics|radeon \d{3}m\b|microsoft|virtual|remote|parsec|displaylink/i;

function run(file, args) {
    return new Promise(resolve => {
        execFile(file, args, { timeout: TOOL_TIMEOUT, windowsHide: true, maxBuffer: 4e6 }, (error, stdout) => resolve(error ? '' : String(stdout)));
    });
}

/** Lines "NVIDIA GeForce RTX 3060, 12288, 566.03" */
function parseNvidia(text, platform = process.platform) {
    return text.split('\n').map(line => line.split(',').map(part => part.trim())).filter(parts => parts.length >= 3 && Number(parts[1]) > 0)
        .map(([name, memory, driver]) => {
            const old = parseFloat(driver) < (MIN_NVIDIA_DRIVER[platform] || 0);
            return { name: name.replace(/^NVIDIA\s+/, ''), vramGB: Number(memory) / 1024, usable: !old, ...(old && { note: 'driver' }) };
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

/** Ollama runs on NVIDIA cards and on AMD cards of the Radeon RX/Pro kind */
function rateCard(card) {
    const usable = !BUILT_IN.test(card.name) && /radeon (rx|pro|vii)/i.test(card.name) && card.vramGB >= 3.5;
    return { ...card, name: card.name.replace(/^AMD\s+/, ''), usable };
}

async function findCards(platform) {
    const nvidia = parseNvidia(await run('nvidia-smi', ['--query-gpu=name,memory.total,driver_version', '--format=csv,noheader,nounits']), platform);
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
        cpu: (cpus[0]?.model || '').replace(/\((R|TM)\)|CPU|Processor|\d+-Core|@.*$|with Radeon.*$/gi, '').replace(/\s+/g, ' ').trim(),
        // cpus() counts threads, and most processors have two for each core
        cores: Math.max(1, cpus.length > 4 ? Math.round(cpus.length / 2) : cpus.length),
        ramGB: os.totalmem() / GB,
        unified,
        gpus: unified ? [] : await findCards(platform),
        diskGB: await freeDisk(modelFolder())
    };
}

module.exports = { detect, parseNvidia, parseRegistry, rateCard, modelFolder, freeDisk };
