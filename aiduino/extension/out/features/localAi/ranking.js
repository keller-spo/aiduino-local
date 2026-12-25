/*
 * AI.duino Local - The finished ranking, matched to one PC
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Every model of Hugging Face takes part in a scan, and the promising ones in an exam with Arduino
 * tasks (scan/ in the repository). The result is a list with points, file and answer length for each
 * model. Here it only has to be compared with the PC: Does it fit? Is it quick enough? Do the filters
 * allow it? Then the one with the most points wins. If the list has nothing for this PC or these
 * filters, hub.js looks on Hugging Face as before.
 *
 * Plain functions without Node or VS Code, because the setup window loads this file too.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./advisor'), require('./hub'));
    else root.ranking = factory(root.advisor, root.hub);
})(typeof self !== 'undefined' ? self : this, function (advisor, hub) {
    'use strict';

    const ADDRESS = 'https://raw.githubusercontent.com/keller-spo/aiduino-local/main/ranking.json';
    const GOOD = 30;            // points in the exam. Below that, most answers about sketches are wrong.
    const SUGGESTIONS = 0.4;    // what the suggestions count beside the chat
    const LINE = 30;            // words (tokens) of a suggestion
    const WAIT = 10;            // points that one second of waiting for a suggestion costs
    const QUICKER = 1.6;        // times quicker than the smartest one, to be shown as the quick one
    const TESTED_GB = 12.5;     // bigger files did not fit into the machines of the exam
    const UNSURE = 3;           // points that an estimated model loses beside a tested one
    const CLOSE = 8;            // less than that between two models can be luck

    const valid = list => list?.version === 1 && Array.isArray(list.chat) && Array.isArray(list.suggestions) && list.chat.length > 0;

    /** The newest list, or the one that came along with this version */
    async function load(getJson, built) {
        try {
            const list = await getJson(ADDRESS);
            if (valid(list) && !(valid(built) && built.date > list.date)) return list;
        } catch { /* no connection: the built-in one is good enough */ }
        return valid(built) ? built : null;
    }

    const maker = id => String(id || '').split('/')[0];
    /** An entry of the list as the rest of the program wants it */
    function read(entry) {
        const pictures = entry.picturesGB || 0, author = maker(entry.repo), made = maker(entry.original) || author;
        const file = { quant: entry.quant, path: entry.file.path };
        return {
            repo: entry.repo, author, maker: made, original: entry.original, billions: entry.billions,
            name: (entry.name || entry.repo.split('/').pop()).split('/').pop().replace(/[-_.]?(i1[-_.])?gguf$/i, ''),
            id: hub.ollamaName(entry, file), url: `${hub.SITE}/${entry.repo}`, quant: entry.quant, path: entry.file.path, exact: true,
            sizeGB: entry.sizeGB + pictures, picturesGB: pictures, perToken: entry.perToken || 200, active: entry.active || 1, answer: entry.answer,
            parts: entry.file.sha && !pictures ? [entry.file] : [], looks: pictures > 0, thinks: Boolean(entry.thinks),
            mainstream: Boolean(entry.known), knownMaker: Boolean(entry.known), uncensored: Boolean(entry.uncensored),
            value: entry.value ?? entry.points, style: entry.style, chat: true, suggest: false,
            about: made === author ? `By ${author}.` : `By ${made}, packed by ${author}.`,
            estimated: Boolean(entry.estimated),
            proof: entry.estimated ? `Too big for our exam, so estimated from public tests: ${entry.estimated}` : `Our Arduino exam: ${entry.points} of 100 points`
        };
    }

    const allowed = (model, { known, uncensored }) => model.uncensored === Boolean(uncensored) && (!known || model.mainstream);

    /** What a model for suggestions is worth here. A better one that answers later can be the worse one. */
    const helperPoints = (helper, perSecond) => perSecond ? helper.value - WAIT * LINE / perSecond : -Infinity;

    /**
     * @param {Object} list - ranking.json
     * @param {Object} hardware - see advisor.js
     * @param {Object} filters - {known, pictures, uncensored, helper: model for suggestions that is there already, false for none}
     * @returns {{picks: Object[], helper: Object|null, why: string|null}} like recommend() of hub.js
     */
    function match(list, hardware, filters = {}) {
        const fills = new Map();
        for (const model of list.suggestions.map(read)) if (!fills.has(model.repo)) fills.set(model.repo, model);
        const chat = [...list.chat, ...(list.big || [])].map(read).filter(model => allowed(model, filters) && (!filters.pictures || model.looks) && model.value >= GOOD)
            .map(model => ({ ...model, suggest: fills.has(model.repo), style: fills.get(model.repo)?.style }));

        // The second model: of two that are as big, only the better one is interesting
        const worth = new Map(), given = filters.helper;
        let small = [];
        if (!given && given !== false) {
            let best = -Infinity;
            small = list.suggestions.map(read).map(model => ({ ...model, chat: false, suggest: true })).filter(model => allowed(model, filters))
                .filter(model => { const here = advisor.rate(model, hardware); worth.set(model.id, helperPoints(model, here.perSecond)); return advisor.canSuggest({ ...model, ...here }); })
                .sort((a, b) => a.sizeGB - b.sizeGB || worth.get(b.id) - worth.get(a.id))
                .filter(model => worth.get(model.id) > best && (best = worth.get(model.id), true));
        } else if (given) small = [given];

        let best = null;
        for (const helper of advisor.canHoldTwo(hardware) ? [...small, null] : [null]) {
            const fitting = chat.map(model => ({ ...model, ...advisor.rateBoth(model, helper, hardware) })).filter(model => model.fits && model.speed !== 'slow' && !advisor.heavy(model, hardware)).map(model => {
                const beside = helper ? given ? 0 : helperPoints(helper, advisor.helperSpeed(helper, model.helperOn, hardware)) : advisor.canSuggest(model) ? helperPoints(fills.get(model.repo), model.perSecond) : 0;
                return { ...model, points: model.value - (model.speed === 'okay' ? 3 : 0) - (model.estimated ? UNSURE : 0) + SUGGESTIONS * beside };
            }).sort((a, b) => b.points - a.points || a.sizeGB - b.sizeGB);
            if (fitting.length && (!best || !given && fitting[0].points > best.models[0].points)) best = { helper, models: fitting };
        }

        const models = hub.withoutTwins(best?.models || []);
        const picks = trio(models);
        if (picks.length) return { picks, helper: best.helper, why: null };
        // Too weak for a chat that is worth it, but maybe not for the suggestions
        const alone = given || small.sort((a, b) => worth.get(b.id) - worth.get(a.id))[0] || null;
        return { picks, helper: alone, why: alone ? 'weak' : null };
    }

    /** Three clear reasons to pick one, not three times nearly the same */
    function trio(models) {
        const picks = [], [first] = models;
        const add = (model, role) => { if (model && picks.length < 3 && !picks.some(pick => pick.id === model.id)) picks.push({ ...model, role }); };
        add(first, 'smartest');
        if (first && !first.mainstream) add(models.find(model => model.mainstream), 'known');
        if (first) add(models.filter(model => model.seconds <= first.seconds / QUICKER).sort((a, b) => b.value - a.value)[0], 'quick');
        for (const model of models) add(model, 'other');
        if (picks.length) picks[0].best = true;
        return picks;
    }

    /** Is the file still there? A model can be deleted or changed after the exam. */
    async function check(model, get) {
        if (!model?.path) return model;       // the user has it already
        let files;
        try { files = hub.readFiles(await get(hub.treeUrl(model.repo))); }
        catch (error) { return /does not exist|not public/i.test(String(error?.message)) ? null : { ...model, unseen: String(error?.message || error) }; }
        const file = files.find(one => one.path === model.path);
        return file ? { ...model, parts: file.parts } : null;
    }

    /**
     * The best models for this PC. Same questions and answers as recommend() of hub.js, and where from:
     * exam: {tested, date}, or without it the search on Hugging Face. offline: the message if there was no connection.
     */
    async function recommend(hardware, getJson, filters = {}, built = null) {
        const live = async () => hub.recommend(hardware, getJson, filters);
        let list = await load(getJson, built);
        if (!list) return live();
        let found;
        for (let tries = 0; tries < 6; tries++) {
            found = match(list, hardware, filters);
            const every = [...found.picks, ...(found.helper ? [found.helper] : [])], now = await Promise.all(every.map(model => check(model, getJson)));
            const gone = every.filter((_, index) => !now[index]);
            if (!gone.length) {
                found.picks = now.slice(0, found.picks.length);
                if (found.helper) found.helper = now[now.length - 1];
                break;
            }
            const names = new Set(gone.map(model => `${model.repo} ${model.path}`)), rest = part => part.filter(entry => !names.has(`${entry.repo} ${entry.file.path}`));
            list = { ...list, chat: rest(list.chat), big: rest(list.big || []), suggestions: rest(list.suggestions) };
        }
        const offline = found.picks.concat(found.helper || []).find(model => model.unseen)?.unseen || null;
        const exam = { tested: new Set([...list.chat, ...list.suggestions].map(entry => entry.repo)).size, date: list.date };
        if (!found.picks.length && !(found.why === 'weak' && !filters.known && !filters.pictures && !filters.uncensored)) {
            // Nothing in the list for these filters. Without a connection, that is the answer.
            try { const other = await live(); if (other.picks.length) return other; } catch (error) { if (!found.why) throw error; }
            return { ...found, exam, offline };
        }
        // A PC with much memory can run models that were too big for the machines of the exam. An older list has no estimates for them.
        const room = advisor.budget(hardware);
        if (!list.big && found.picks.length && !offline && Math.max(room.gpu, room.gpu + room.cpu - 4) > TESTED_GB + 2) {
            try {
                const other = await hub.recommend(hardware, getJson, { ...filters, helper: found.helper || false });
                const bigger = other.picks.find(model => model.sizeGB > TESTED_GB && !found.picks.some(pick => pick.name === model.name));
                if (bigger) found.picks = [...found.picks.slice(0, 2), { ...bigger, best: false, role: 'bigger' }];
            } catch { /* the list alone is fine */ }
        }
        return { ...found, exam, offline };
    }

    return { ADDRESS, load, match, recommend, read, GOOD, CLOSE };
});
