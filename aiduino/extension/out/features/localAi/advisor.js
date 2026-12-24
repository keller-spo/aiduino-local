/*
 * AI.duino Local - Which models can this computer run safely?
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Plain functions without Node or VS Code, because the setup window loads this file too.
 *
 * "Safely" means that the whole model fits into memory with room left for Windows,
 * Arduino IDE and a browser, and that answers come at a speed a person can wait for.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.advisor = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const CONTEXT = 8192;               // tokens the chat uses
    const WORK_GB = 0.3;                // buffers of the program that runs the model
    const KEEP_RAM_GB = 5.5;            // Windows, Arduino IDE, browser
    const KEEP_VRAM_GB = 1.5;            // the screen and other windows
    const KEEP_DISK_GB = 5;
    const OLLAMA_DISK_GB = 4;
    const MIN_VRAM_GB = 1.9;            // smaller cards do not help
    const RAM_SPEED = 30;               // GB per second that a common PC reads from memory
    const VRAM_SPEED = 180;
    const FAST = 20, OKAY = 9, SLOWEST = 4;     // words (tokens) per second
    const SUGGEST_SPEED = 12;           // suggestions must keep up with typing

    const MIN_NVIDIA_DRIVER = { win32: 551.61, linux: 535 };    // what Ollama asks for
    // Graphics inside the processor share the normal memory and are no help
    const BUILT_IN = /intel|radeon(\(tm\))? graphics|vega \d+ graphics|radeon \d{3}m\b|microsoft|virtual|remote|parsec|displaylink/i;

    /** Lines of nvidia-smi: "NVIDIA GeForce RTX 3060, 12288, 566.03" */
    function readNvidia(text, platform) {
        return text.split('\n').map(line => line.split(',').map(part => part.trim())).filter(parts => parts.length >= 3 && Number(parts[1]) > 0)
            .map(([name, memory, driver]) => {
                const old = parseFloat(driver) < (MIN_NVIDIA_DRIVER[platform] || 0);
                return { name: name.replace(/^NVIDIA\s+/, ''), vramGB: Number(memory) / 1024, usable: !old, ...(old && { note: 'driver' }) };
            });
    }

    /** Other cards: Ollama runs on AMD cards of the Radeon RX/Pro kind */
    function rateCard(card) {
        const usable = !BUILT_IN.test(card.name) && /radeon (rx|pro|vii)/i.test(card.name) && card.vramGB >= 3.5;
        return { ...card, name: card.name.replace(/^AMD\s+/, ''), usable };
    }

    const shortCpu = name => (name || '').replace(/\((R|TM)\)|CPU|Processor|\d+-Core|@.*$|with Radeon.*$/gi, '').replace(/\s+/g, ' ').trim();

    /** Memory in GB for the model with its context */
    function memoryNeeded(model, context = CONTEXT) {
        return model.sizeGB + (model.perToken || 60) * context / 1e6 + WORK_GB;
    }

    /** What is free for a model */
    function budget(hardware) {
        const ram = hardware.ramGB || 0;
        const cards = (hardware.gpus || []).filter(gpu => gpu.usable && gpu.vramGB >= MIN_VRAM_GB);
        const card = cards.sort((a, b) => b.vramGB - a.vramGB)[0] || null;
        return {
            card,
            gpu: hardware.unified ? Math.max(0, Math.min(ram * 0.66, ram - KEEP_RAM_GB)) : card ? Math.max(0, card.vramGB - KEEP_VRAM_GB) : 0,
            cpu: hardware.unified ? 0 : Math.max(0, ram - KEEP_RAM_GB),
            disk: hardware.diskGB == null ? Infinity : hardware.diskGB - KEEP_DISK_GB - (hardware.ollama ? 0 : OLLAMA_DISK_GB)
        };
    }

    /**
     * How one model would run here
     * @returns {{fits: boolean, on?: string, speed?: string, perSecond?: number, why?: string, needsGB: number}}
     */
    function rate(model, hardware) {
        const room = budget(hardware);
        const needsGB = memoryNeeded(model);
        const work = model.sizeGB * (model.active || 1);
        if (model.sizeGB > room.disk && !model.installed) return { fits: false, why: 'disk', needsGB };
        let on, perSecond;
        if (needsGB <= room.gpu) {
            on = 'gpu';
            perSecond = (hardware.unified ? 70 : VRAM_SPEED) / work;
        } else if (needsGB <= room.cpu) {
            on = 'cpu';
            perSecond = RAM_SPEED / work * ((hardware.cores || 4) < 4 ? 0.5 : 1);
        } else {
            return { fits: false, why: 'memory', needsGB };
        }
        if (perSecond < SLOWEST) return { fits: false, why: 'speed', on, needsGB };
        return { fits: true, on, needsGB, perSecond, speed: perSecond >= FAST ? 'fast' : perSecond >= OKAY ? 'okay' : 'slow' };
    }

    /** Slow answers and thinking on a processor cost more than a few points of quality */
    function score(model, result, hardware) {
        let points = model.quality;
        if (result.speed === 'slow') points -= 30;
        // Possible, but the PC would have little left for anything else
        if (result.on === 'cpu' && result.needsGB > hardware.ramGB / 2) points -= 50;
        if (model.thinks && result.on === 'cpu') points -= 15;
        // One model for the chat and for suggestions saves a second download and memory
        if (canSuggest({ ...model, ...result })) points += 12;
        return points;
    }

    /**
     * Up to three models, best first
     * @param {Object} hardware - {ramGB, cores, gpus: [{name, vramGB, usable}], unified, diskGB, ollama}
     * @param {Object[]} models - from models.json
     * @returns {{picks: Object[], why: string|null, suggestId: string|null}} why: reason if nothing fits
     */
    function recommend(hardware, models) {
        const rated = models.map(model => ({ ...model, ...rate(model, hardware) }));
        const fitting = rated.filter(model => model.fits)
            .sort((a, b) => score(b, b, hardware) - score(a, a, hardware) || a.sizeGB - b.sizeGB);
        const picks = fitting.slice(0, 3);
        // One of them should be able to complete code while typing
        if (picks.length === 3 && !picks.some(canSuggest)) {
            const helper = fitting.find(canSuggest);
            if (helper) picks[2] = helper;
        }
        if (picks.length) picks[0].best = true;
        const why = picks.length ? null
            : rated.some(model => model.why === 'disk') && !rated.some(model => model.why === 'memory' && model.sizeGB < 1) ? 'disk' : 'memory';
        return { picks, why, suggestId: fitting.find(canSuggest)?.id || null };
    }

    /** Quick enough for suggestions while typing */
    const canSuggest = model => Boolean(model.suggest && model.fits && model.perSecond >= SUGGEST_SPEED);

    /** Text for people */
    function explain(result) {
        if (!result.fits) {
            return result.why === 'disk' ? 'Not enough free space on the disk'
                : result.why === 'speed' ? 'Would answer too slowly here' : 'Needs more memory than this PC can spare';
        }
        const place = result.on === 'gpu' ? 'on your graphics card' : 'on your processor';
        return { fast: `Fast ${place}`, okay: `Fine ${place}`, slow: `Runs, but slowly ${place}` }[result.speed];
    }

    function describeHardware(hardware) {
        const { card } = budget(hardware);
        const parts = [];
        if (hardware.cpu) parts.push(hardware.cpu);
        parts.push(`${Math.round(hardware.ramGB)} GB memory`);
        if (hardware.unified) parts.push('shared with the graphics chip');
        else if (card) parts.push(`${card.name}, ${Math.round(card.vramGB)} GB`);
        else parts.push('no graphics card for AI');
        if (hardware.diskGB != null) parts.push(`${Math.floor(hardware.diskGB)} GB free on the disk`);
        return parts;
    }

    return { recommend, rate, explain, describeHardware, memoryNeeded, budget, canSuggest, readNvidia, rateCard, shortCpu, CONTEXT };
});
