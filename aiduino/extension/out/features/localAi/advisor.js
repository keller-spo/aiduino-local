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
    const TIGHT_RAM_GB = 3.5;           // the least that Windows and Arduino IDE need
    const TIGHT_VRAM_GB = 0.6;
    const EASY = 0.75;                  // green: at least a quarter of the free memory stays free
    const KEEP_DISK_GB = 5;
    const OLLAMA_DISK_GB = 4;
    const MIN_VRAM_GB = 1.9;            // smaller cards do not help
    const RAM_SPEED = 30;               // GB per second that a common PC reads from memory
    const VRAM_SPEED = 180;
    // People wait for the whole answer, not for a word. A normal one with a sketch has about this many
    // words (tokens). For models that took the exam it is measured, some write three times as much.
    const ANSWER = 300;
    const FAST = 8, OKAY = 15, SLOWEST = 60;    // seconds until a normal answer is finished. Above OKAY a model is never suggested, only found.
    const SUGGEST_SPEED = 12;           // words per second, so that a suggestion comes in less than two seconds
    const HELPER_GB = 1.3;              // a second model only for suggestions must be small
    const GOOD_QUALITY = 45;            // of the built-in list. Smaller ones get most questions about sketches wrong.

    const MIN_NVIDIA_DRIVER = { win32: 551.61, linux: 535 };    // what Ollama asks for
    // Graphics inside the processor share the normal memory and are no help
    const ARC = /\barc\b.*\b[ab]\d{3}m?\b/i;      // real cards, "Arc Graphics" alone is inside a processor
    const BUILT_IN = /intel|radeon(\(tm\))? graphics|vega \d+ graphics|radeon \d{3}m\b|microsoft|virtual|remote|parsec|displaylink/i;

    /** Lines of nvidia-smi: "NVIDIA GeForce RTX 3060, 12288, 566.03" */
    function readNvidia(text, platform) {
        return text.split('\n').map(line => line.split(',').map(part => part.trim())).filter(parts => parts.length >= 3 && Number(parts[1]) > 0)
            .map(([name, memory, driver]) => {
                const old = parseFloat(driver) < (MIN_NVIDIA_DRIVER[platform] || 0);
                return { name: name.replace(/^NVIDIA\s+/, ''), vramGB: Number(memory) / 1024, usable: !old, ...(old && { note: 'driver' }) };
            });
    }

    /** Other cards: Ollama runs on AMD cards of the Radeon RX/Pro kind, and on others with a driver for Vulkan */
    function rateCard(card) {
        const usable = card.vramGB >= 3.5 && (ARC.test(card.name) || !BUILT_IN.test(card.name) && /radeon (rx|pro|vii)/i.test(card.name));
        return { ...card, name: card.name.replace(/\((R|TM)\)/gi, '').replace(/^AMD\s+/, '').replace(/\s+/g, ' ').trim(), usable };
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
        const free = (keepRam, keepVram, on) => Math.max(0, hardware.unified ? (on === 'gpu' ? Math.min(ram * 0.66, ram - keepRam) : 0)
            : on === 'cpu' ? ram - keepRam : card ? card.vramGB - keepVram : 0);
        return {
            card,
            gpu: free(KEEP_RAM_GB, KEEP_VRAM_GB, 'gpu'),
            cpu: free(KEEP_RAM_GB, KEEP_VRAM_GB, 'cpu'),
            // The same without the reserve: it just fits
            tightGpu: free(TIGHT_RAM_GB, TIGHT_VRAM_GB, 'gpu'),
            tightCpu: free(TIGHT_RAM_GB, TIGHT_VRAM_GB, 'cpu'),
            disk: hardware.diskGB == null ? Infinity : hardware.diskGB - KEEP_DISK_GB - (hardware.ollama ? 0 : OLLAMA_DISK_GB)
        };
    }

    /**
     * How one model would run here
     *
     * level is the colour that people see:
     *   green   fits easily and is fast
     *   orange  fits, but with less room or slower answers
     *   red     just fits, the PC may become slow. Never recommended, but possible
     *   none    does not fit or takes forever
     * fits is true for green and orange.
     * @param {Object} taken - What another model uses at the same time: {gpu, cpu, disk} in GB
     */
    function rate(model, hardware, taken = {}) {
        const room = budget(hardware);
        const needsGB = memoryNeeded(model);
        const work = (model.sizeGB - (model.picturesGB || 0)) * (model.active || 1);    // the part for pictures is not read for every word
        const ofGB = on => on === 'gpu' && !hardware.unified ? room.card.vramGB : hardware.ramGB;
        const speedOn = on => on === 'gpu' ? (hardware.unified ? 70 : VRAM_SPEED) / work : RAM_SPEED / work * ((hardware.cores || 4) < 4 ? 0.5 : 1);
        if (model.sizeGB + (taken.disk || 0) > room.disk && !model.installed) return { fits: false, level: 'none', why: 'disk', needsGB };

        // Too big for the card, but not by much: Ollama puts the rest into the normal memory. Slower than all of
        // it on the card, but a lot faster than none. A second model on the card would have to go each time.
        const split = room.card && !hardware.unified && !taken.gpu && room.gpu >= 2 && needsGB > room.gpu && needsGB - room.gpu + (taken.cpu || 0) <= room.cpu;
        const spillGB = needsGB - room.gpu;
        for (const [on, limit, tight, part] of [['gpu', room.gpu, false], ...(split ? [['gpu', Infinity, false, true]] : []), ['cpu', room.cpu, false], ['gpu', room.tightGpu, true], ['cpu', room.tightCpu, true]]) {
            const share = part ? spillGB / needsGB : 0;
            const perSecond = part ? 0.8 / ((1 - share) / speedOn('gpu') + share / speedOn('cpu')) : speedOn(on), load = needsGB + (taken[on] || 0);
            const seconds = (model.answer || ANSWER) / perSecond;
            if (load > limit || seconds > SLOWEST) continue;
            const speed = seconds <= FAST ? 'fast' : seconds <= OKAY ? 'okay' : 'slow';
            if (part) return { fits: true, level: 'orange', on, needsGB, ofGB: ofGB(on), roomy: false, perSecond, seconds, speed, spillGB, onCardGB: room.gpu };
            const level = tight ? 'red' : load <= limit * EASY && speed === 'fast' ? 'green' : 'orange';
            return { fits: !tight, level, on, needsGB, ofGB: ofGB(on), roomy: load <= limit * EASY, perSecond, seconds, speed, ...(tight && { why: 'memory' }) };
        }
        return { fits: false, level: 'none', why: needsGB <= Math.max(room.gpu, room.cpu) ? 'speed' : 'memory', needsGB };
    }

    /** On Radeon cards under Windows, Ollama keeps only one model in memory */
    const canHoldTwo = hardware => !/radeon/i.test(budget(hardware).card?.name || '');

    const helperSpeed = (helper, on, hardware) => on === 'gpu' ? VRAM_SPEED / helper.sizeGB : RAM_SPEED / helper.sizeGB * ((hardware.cores || 4) < 4 ? 0.5 : 1);

    /**
     * The same with a small second model that writes the suggestions. Both stay in memory, because
     * loading one of them again and again takes seconds. If the graphics card has no room for the
     * small one, it runs on the processor.
     * @returns {Object} like rate(), with helperOn and helperGB
     */
    function rateBoth(model, helper, hardware) {
        if (!helper || helper.id === model.id) return rate(model, hardware);
        const room = budget(hardware), helperGB = memoryNeeded(helper);
        const results = ['gpu', 'cpu'].filter(on => helperGB <= room[on] && helperSpeed(helper, on, hardware) >= SUGGEST_SPEED)
            .map(on => ({ ...rate(model, hardware, { [on]: helperGB, disk: helper.installed ? 0 : helper.sizeGB }), helperOn: on, helperGB }))
            .filter(result => result.level !== 'none');
        // Suggestions have to come at once, so the small one gets its place on the card if the chat does not suffer
        const order = { green: 0, orange: 0, red: 1, fast: 0, okay: 1, slow: 2 };
        results.sort((a, b) => order[a.level] - order[b.level] || order[a.speed] - order[b.speed]);
        return results[0] || { ...rate(model, hardware), fits: false, level: 'none', why: 'both' };
    }

    /** What the suggestions are worth. On the processor they come late, and a tiny model is hardly worse there. */
    function suggestPoints(model, helper) {
        if (!helper) return canSuggest(model) ? 12 : 0;
        const tiny = helper.sizeGB < 0.7;
        return model.helperOn === 'gpu' ? (tiny ? 11 : 14) : (tiny ? 7 : 8);
    }

    /**
     * Which models for the chat, and is there room for a small one beside them that writes the suggestions?
     * @param {Object[]} models - Candidates with sizeGB, perToken, suggest
     * @param {Object[]} helpers - Small models for suggestions, [null] for "one model has to do both"
     * @param {Function} points - model => how good it is here
     * @returns {{helper: Object|null, models: Object[]}} the models that fit, best first
     */
    function pair(models, helpers, hardware, points) {
        let best = null;
        for (const helper of helpers) {
            const fitting = models.filter(model => !helper || model.sizeGB > helper.sizeGB)
                .map(model => ({ ...model, ...rateBoth(model, helper, hardware) })).filter(model => model.fits && model.speed !== 'slow')
                .map(model => ({ ...model, points: points(model) + suggestPoints(model, helper) }))
                .sort((a, b) => b.points - a.points || a.sizeGB - b.sizeGB);
            if (!fitting.length) continue;
            if (!best || fitting[0].points > best.models[0].points) best = { helper, models: fitting };
        }
        return best || { helper: null, models: [] };
    }

    /** The PC would have little left for anything else */
    const heavy = (model, hardware) => (model.on === 'cpu' ? model.needsGB : model.spillGB || 0) + (model.helperOn === 'cpu' ? model.helperGB : 0) > hardware.ramGB / 2;

    /**
     * Up to three models, best first
     * @param {Object} hardware - {ramGB, cores, gpus: [{name, vramGB, usable}], unified, diskGB, ollama}
     * @param {Object[]} models - from models.json
     * @returns {{picks: Object[], helper: Object|null, why: string|null}} why: reason if there is no model for the chat:
     *     weak (enough for suggestions, see helper), memory or disk
     */
    function recommend(hardware, models, { helper } = {}) {
        const small = models.filter(model => model.suggest && model.sizeGB <= HELPER_GB);
        const found = pair(models.filter(model => model.quality >= GOOD_QUALITY), !canHoldTwo(hardware) ? [null] : helper ? [helper, null] : helper === false ? [null] : [null, ...small], hardware, model => {
            let points = model.quality;
            if (model.speed === 'slow') points -= 30;
            if (heavy(model, hardware)) points -= 50;
            if (model.thinks && model.on === 'cpu') points -= 15;
            return points;
        });
        const picks = found.models.slice(0, 3);
        // One of them should be able to complete code while typing
        if (!found.helper && picks.length === 3 && !picks.some(canSuggest)) {
            const other = found.models.find(canSuggest);
            if (other) picks[2] = other;
        }
        if (picks.length) picks[0].best = true;
        const rated = models.map(model => ({ ...model, ...rate(model, hardware) }));
        const only = picks.length || helper === false ? null : helper || small.map(model => ({ ...model, ...rate(model, hardware) })).filter(canSuggest).sort((a, b) => b.quality - a.quality)[0];
        if (only) return { picks: [], helper: only, why: 'weak' };
        const why = picks.length ? null
            : rated.some(model => model.why === 'disk') && !rated.some(model => model.why === 'memory' && model.sizeGB < 1) ? 'disk' : 'memory';
        return { picks, helper: found.helper, why };
    }

    /** Quick enough for suggestions while typing */
    const canSuggest = model => Boolean(model.suggest && model.fits && model.perSecond >= SUGGEST_SPEED);

    /** How long people wait: "about 10 s for an answer" */
    function waiting({ seconds, speed }) {
        const text = seconds < 4 ? 'a few seconds' : `about ${seconds < 20 ? Math.round(seconds) : Math.round(seconds / 5) * 5} s`;
        return speed === 'slow' ? `slow, ${text} for an answer` : `${text} for an answer`;
    }

    /** Text for people. The colour never stands alone, because not everybody can tell them apart. */
    function explain(result) {
        if (result.level === 'none') {
            return result.why === 'disk' ? 'Not enough free space on the disk'
                : result.why === 'speed' ? 'Would answer too slowly here'
                    : result.why === 'both' ? 'Too big together with the suggestion model' : 'Too big for this PC';
        }
        if (result.level === 'red') return 'Very tight, the PC may become slow';
        return `${result.roomy ? 'Fits easily' : 'Fits, with some room left'}, ${waiting(result)}`;
    }

    /** For the small bar: how much of the memory the model takes */
    function usage(result) {
        if (!result.ofGB) return null;
        if (result.spillGB) return { share: 1, text: `Uses about ${result.onCardGB.toFixed(1)} of ${Math.round(result.ofGB)} GB graphics memory and ${(result.spillGB + (result.helperGB || 0)).toFixed(1)} GB of normal memory` };
        const place = result.on === 'gpu' ? 'graphics memory' : 'memory', together = result.helperGB && result.helperOn === result.on;
        const used = result.needsGB + (together ? result.helperGB : 0);
        return {
            share: Math.min(1, used / result.ofGB),
            text: `${together ? 'Both models use' : 'Uses'} about ${used.toFixed(1)} of ${Math.round(result.ofGB)} GB ${place}${result.helperGB && !together ? `, the suggestions ${result.helperGB.toFixed(1)} GB of ${result.helperOn === 'gpu' ? 'graphics' : 'normal'} memory` : ''}`
        };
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

    return { recommend, rate, rateBoth, helperSpeed, canHoldTwo, pair, suggestPoints, heavy, explain, waiting, usage, describeHardware, memoryNeeded, budget, canSuggest, readNvidia, rateCard, shortCpu, CONTEXT, HELPER_GB };
});
