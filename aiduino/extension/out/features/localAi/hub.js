/*
 * AI.duino Local - Find models on Hugging Face
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Asks the public search of Hugging Face, so new models show up by themselves. No account is
 * needed. What is sent: the words of the search. Nothing about the PC leaves it, the models
 * are matched with the hardware here.
 *
 * Plain functions without Node or VS Code, because the setup window loads this file too. The
 * caller gives a function that fetches JSON.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./advisor'));
    else root.hub = factory(root.advisor);
})(typeof self !== 'undefined' ? self : this, function (advisor) {
    'use strict';

    const SITE = 'https://huggingface.co';
    const FIELDS = ['downloads', 'likes', 'createdAt', 'tags', 'pipeline_tag', 'gated'];
    const LIST = 100;           // models for each question, the most that one answer holds
    const LOOK_INTO = 14;       // of the best ones, the files are looked at
    const AT_ONCE = 6;
    const GOOD_BITS = 0.61;     // GB for a billion parameters at Q4_K_M

    // Who makes models. A remix of an unknown author is not bad by itself, but nobody has checked it.
    const MAKERS = new Set(['qwen', 'google', 'meta-llama', 'microsoft', 'mistralai', 'deepseek-ai', 'openai', 'ibm-granite', 'huggingfacetb', 'liquidai', 'nvidia', 'zai-org', 'thudm',
        'minimaxai', 'moonshotai', 'allenai', 'bigcode', 'internlm', 'openbmb', 'bytedance-seed', 'tencent', 'baidu', 'cohereforai', 'coherelabs', 'tiiuae', 'kwaipilot', 'stabilityai', 'ornith-ai', 'thinkingmachines']);
    // Who turns them into .gguf files, carefully and for years
    const PACKERS = new Set(['unsloth', 'bartowski', 'ggml-org', 'lmstudio-community', 'mradermacher', 'mungert']);

    const UNCENSORED = /ablit|uncensor|decensor|heretic|obliterat|nsfw|unfiltered/i;
    const OTHER_USE = /embed|rerank|whisper|\btts\b|\basr\b|guard|reward|\bocr\b|flux|\bwan\d|\bltx|image-(?!text)|-image\b|medgemma|medical|\bmed\b|translat|\bmath\b|role-?play|\brp\b|story|3d-?coder|draft|dflash|eagle|[-_.]base\b|vocab/i;
    const TASKS = new Set(['text-generation', 'image-text-to-text', 'any-to-any', undefined, null, '']);
    const CODE = /cod(e|er|ing|estral)\b|coder|devstral/i;
    const COMPLETES = /qwen-?2\.5-coder|ki-?complete/i;     // knows the format of the ghost text

    // From best to smallest. Below Q3 the answers get bad.
    const QUANTS = ['Q8_0', 'Q6_K', 'Q5_K_M', 'Q5_K_S', 'Q4_K_M', 'Q4_K_S', 'IQ4_XS', 'Q4_0', 'Q3_K_L', 'Q3_K_M', 'IQ3_M'];
    const QUANT_LOSS = { Q3_K_L: 6, Q3_K_M: 8, IQ3_M: 9, IQ4_XS: 2, Q4_0: 2, Q4_K_S: 1 };

    /** Size from the name: "Qwen3.5-9B", "Qwen4-35B-A3B" (3 of 35 work at a time), "gemma-4-E4B" */
    function sizeFromName(name) {
        const mixed = name.match(/(\d+(?:\.\d+)?)B-A(\d+(?:\.\d+)?)B/i);
        if (mixed) return { billions: Number(mixed[1]), atWork: Number(mixed[2]) };
        const several = name.match(/(\d+)x(\d+(?:\.\d+)?)B/i);
        if (several) return { billions: several[1] * several[2], atWork: Number(several[2]) * 2 };
        // "E4B" works like 4B but has about twice the size on the disk
        const effective = name.match(/(?:^|[-_ ])E(\d+(?:\.\d+)?)B(?=$|[-_ .])/);
        if (effective) return { billions: effective[1] * 1.9, atWork: Number(effective[1]) };
        const plain = name.match(/(?:^|[-_ ])(\d+(?:\.\d+)?)(B|M)(?=$|[-_ .])/i);
        if (!plain) return { billions: null, atWork: null };
        const billions = plain[2].toUpperCase() === 'M' ? plain[1] / 1000 : Number(plain[1]);
        return { billions, atWork: billions };
    }

    /** Memory in KB that one token of context needs. A bit too much rather than too little. */
    function perToken(billions, name) {
        const usual = billions < 1 ? 50 : billions < 3.5 ? 115 : billions < 10 ? 150 : billions < 20 ? 200 : 265;
        return /qwen-?2\.5/i.test(name) && billions < 10 ? Math.round(usual * 0.4) : usual;
    }

    /** One entry of the search as the rest of the program wants it */
    function read(entry) {
        const id = entry.id || entry.modelId || '';
        const [author, repo = ''] = id.split('/');
        const tags = (entry.tags || []).map(String);
        const words = `${repo} ${tags.filter(tag => !/^(base_model|dataset|arxiv|license|region):/.test(tag)).join(' ')}`;
        const original = tags.map(tag => tag.match(/^base_model:quantized:([^/]+)\/(.+)$/)).find(Boolean) || tags.map(tag => tag.match(/^base_model:([^/:]+)\/(.+)$/)).find(Boolean);
        const maker = original ? original[1] : author;
        const { billions, atWork } = sizeFromName(original && !sizeFromName(repo).billions ? original[2] : repo);
        const name = repo.replace(/[-_.]?(i1[-_.])?gguf([-_.].*)?$/i, '').replace(new RegExp(`^${maker.replace(/[^\w-]/g, '')}_`, 'i'), '');
        const knownMaker = MAKERS.has(maker.toLowerCase());
        const lower = author.toLowerCase();
        return {
            repo: id, author, maker, name, billions, atWork,
            downloads: entry.downloads || 0, likes: entry.likes || 0,
            created: entry.createdAt ? Date.parse(entry.createdAt) : null,
            license: tags.find(tag => tag.startsWith('license:'))?.slice(8) || '',
            // Made by somebody known and packed by the maker or somebody known
            mainstream: knownMaker && (lower === maker.toLowerCase() || PACKERS.has(lower)),
            knownMaker,
            uncensored: UNCENSORED.test(`${repo} ${maker} ${original?.[2] || ''} ${words}`),
            code: CODE.test(repo),
            suggest: COMPLETES.test(repo),
            other: OTHER_USE.test(repo) || !TASKS.has(entry.pipeline_tag),
            gated: Boolean(entry.gated),
            looks: entry.pipeline_tag === 'image-text-to-text' || entry.pipeline_tag === 'any-to-any'
        };
    }

    /**
     * How good is it for Arduino, whatever the PC is?
     * Size says most about what a model can do. After that: made for code, new, and used by many.
     */
    function quality(model, now = Date.now()) {
        const size = model.billions ? (model.atWork < model.billions ? model.billions * 0.7 : model.billions) : 1;
        let points = 14 * Math.log2(Math.max(0.4, size) + 1);
        if (model.code) points += 9;
        const months = model.created ? (now - model.created) / 2.63e9 : 24;
        points += months < 5 ? 14 : months < 11 ? 11 : months < 18 ? 4 : months < 24 ? 0 : -4;
        points += 2.5 * Math.log10(model.downloads + 1) + 2 * Math.log10(model.likes + 1);
        // Download counts can be pushed up, a known maker cannot be made up
        points += model.mainstream ? 14 : model.knownMaker ? -4 : model.likes > 2000 ? -2 : -16;
        return points;
    }

    /** Files of one model that Ollama can use: {quant, sizeGB, path} */
    function readFiles(tree) {
        const files = (Array.isArray(tree) ? tree : []).filter(file => file.type === 'file' && /\.gguf$/i.test(file.path) && !file.path.includes('/'));
        const extra = files.filter(file => /mmproj/i.test(file.path)).map(file => file.size / 1e9).sort((a, b) => a - b)[0] || 0;
        const found = new Map();
        for (const file of files) {
            // Files in several parts are not supported by Ollama
            if (/mmproj|imatrix|-of-\d{5}/i.test(file.path)) continue;
            const quant = QUANTS.find(known => new RegExp(`(^|[-_.])${known}\\.gguf$`, 'i').test(file.path));
            if (!quant) continue;
            const special = /(^|[-_.])UD-/i.test(file.path);
            if (!found.has(quant) || !special) found.set(quant, { quant, sizeGB: file.size / 1e9 + extra, path: file.path });
        }
        return [...found.values()];
    }

    const loadFor = (model, sizeGB) => ({
        sizeGB, perToken: perToken(model.billions || sizeGB / GOOD_BITS, model.repo),
        active: model.atWork && model.atWork < model.billions ? Math.min(1, model.atWork / model.billions * 1.3) : 1
    });

    /** The best file for this PC: more bits as long as it stays green, fewer bits to make it fit */
    function pickFile(model, files, hardware) {
        const small = (model.billions || 9) <= 5;
        const rated = QUANTS.map(quant => files.find(file => file.quant === quant)).filter(Boolean)
            .map(file => ({ ...file, result: advisor.rate(loadFor(model, file.sizeGB), hardware) }));
        const usual = rated.findIndex(file => file.quant === 'Q4_K_M');
        const better = rated.filter((file, index) => file.result.level === 'green' && (small || file.quant !== 'Q8_0' && file.quant !== 'Q6_K') && (usual < 0 || index <= usual));
        return better[0]
            || rated.slice(usual < 0 ? 0 : usual).find(file => file.result.fits)
            || rated.slice(usual < 0 ? 0 : usual).find(file => file.result.level === 'red')
            || rated[usual < 0 ? rated.length - 1 : usual] || null;
    }

    /**
     * Name for Ollama. "repo:Q4_K_M" is refused if the repository also has that file in parts,
     * as the ones of Qwen do. The full name of the file always works, but Ollama allows 80 characters.
     */
    const ollamaName = (model, file) => `hf.co/${model.repo}:${file.path && file.path.length <= 80 && /^[\w.-]+$/.test(file.path) ? file.path : file.quant}`;

    /** What the pages show and what is installed */
    function finish(model, file, hardware) {
        const load = loadFor(model, file.sizeGB);
        const result = advisor.rate(load, hardware);
        const people = model.downloads >= 1e6 ? `${(model.downloads / 1e6).toFixed(1)} million` : model.downloads >= 1000 ? `${Math.round(model.downloads / 1000)},000` : String(model.downloads);
        return {
            ...model, ...load, ...result, quant: file.quant, exact: !file.guess,
            id: ollamaName(model, file),
            url: `${SITE}/${model.repo}`,
            chat: !/ki-?complete/i.test(model.repo),
            about: `${model.maker === model.author ? `By ${model.author}` : `By ${model.maker}, packed by ${model.author}`}. ${people} downloads last month.`
        };
    }

    const guess = model => ({ quant: 'Q4_K_M', sizeGB: model.billions * GOOD_BITS + (model.looks ? 0.8 : 0), guess: true });

    function listUrl(options) {
        const query = new URLSearchParams({ filter: 'gguf', sort: 'downloads', direction: '-1', limit: String(LIST), ...options });
        for (const field of FIELDS) query.append('expand[]', field);
        return `${SITE}/api/models?${query}`;
    }
    const treeUrl = repo => `${SITE}/api/models/${repo}/tree/main`;

    /** At most a few questions at the same time */
    async function each(items, work) {
        const results = new Array(items.length);
        let next = 0;
        await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, async () => {
            while (next < items.length) { const index = next++; results[index] = await work(items[index]); }
        }));
        return results;
    }

    /** One of the same model from several packers is enough */
    function withoutTwins(models) {
        const seen = new Set();
        return models.filter(model => {
            const key = model.name.toLowerCase().replace(/[^a-z0-9.]+/g, '').replace(/mtp$|qat$/, '');
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    /** Look at the files of these models and choose one for the PC */
    async function look(models, hardware, getJson) {
        const done = await each(models, async model => {
            try {
                const file = pickFile(model, readFiles(await getJson(treeUrl(model.repo))), hardware);
                return file && finish(model, file, hardware);
            } catch { return null; }
        });
        return done.filter(Boolean);
    }

    /** Points on this PC: slow, tight and low-quality files count less */
    function score(model, hardware, now) {
        let points = quality(model, now) - (QUANT_LOSS[model.quant] || 0);
        if (model.speed === 'okay') points -= 6;
        if (model.speed === 'slow') points -= 34;
        if (model.on === 'cpu' && model.needsGB > hardware.ramGB / 2) points -= 40;
        if (advisor.canSuggest(model)) points += 12;
        return points;
    }

    /**
     * The best models of Hugging Face for this PC
     * @param {Object} hardware - see advisor.js
     * @param {Function} getJson - async url => parsed answer
     * @returns {Promise<{picks: Object[], searched: number}>} up to three, best first. Throws without a connection.
     */
    async function recommend(hardware, getJson, { uncensored = false, now = Date.now() } = {}) {
        const questions = [{ search: 'coder' }, { pipeline_tag: 'text-generation' }, { pipeline_tag: 'image-text-to-text' },
            ...['Qwen', 'unsloth', 'bartowski', 'ggml-org', 'lmstudio-community'].map(author => ({ author }))];
        if (uncensored) questions.push({ search: 'abliterated' }, { search: 'uncensored' });
        let problem = null;
        const answers = await each(questions, async options => {
            try { return await getJson(listUrl(options)); } catch (error) { problem = error; return []; }
        });
        const all = new Map(answers.flat().filter(entry => entry?.id).map(entry => [entry.id, entry]));
        if (!all.size) throw problem || new Error('Hugging Face gave no answer.');

        const fitting = [...all.values()].map(read)
            .filter(model => !model.other && !model.gated && model.uncensored === uncensored && (model.mainstream || uncensored) && model.billions)
            .map(model => ({ ...model, ...finish(model, guess(model), hardware) }))
            .filter(model => model.fits)
            .sort((a, b) => score(b, hardware, now) - score(a, hardware, now));
        // The best ones, and the best that can write suggestions
        const unique = withoutTwins(fitting);
        const short = [...new Set([...unique.slice(0, LOOK_INTO), ...unique.filter(model => model.suggest).slice(0, 3), ...unique.filter(model => model.level === 'green').slice(0, 3)])];
        const ready = (await look(short, hardware, getJson)).filter(model => model.fits).sort((a, b) => score(b, hardware, now) - score(a, hardware, now));

        const picks = ready.slice(0, 1);
        const add = model => { if (model && picks.length < 3 && !picks.includes(model)) picks.push(model); };
        if (!picks.some(advisor.canSuggest)) add(ready.find(advisor.canSuggest));
        if (!picks.some(model => model.level === 'green')) add(ready.find(model => model.level === 'green'));
        // Something else, not the next size of the same family
        const family = model => model.name.toLowerCase().match(/^[a-z]+[\d.-]*/)?.[0].replace(/-$/, '');
        add(ready.find(model => !picks.some(pick => pick === model || family(pick) === family(model))));
        for (const model of ready) add(model);
        const order = [picks[0], ...picks.slice(1).sort((a, b) => score(b, hardware, now) - score(a, hardware, now))].filter(Boolean);
        if (order.length) order[0].best = true;
        return { picks: order, searched: all.size };
    }

    /** "https://huggingface.co/Qwen/Qwen3-8B-GGUF" or "Qwen/Qwen3-8B-GGUF" */
    const repoFrom = text => text.trim().match(/^(?:https?:\/\/)?(?:(?:www\.)?huggingface\.co\/|hf\.co\/)?([\w.-]+\/[\w.-]+?)(?::[\w.-]+)?(?:\/(?:tree|blob|resolve)\/.*)?\/?$/)?.[1] || null;

    /**
     * Search all .gguf models
     * @param {string} text - Words or a link
     * @param {Object} options - {known: only known makers, uncensored: show those too, from: skip so many}
     * @returns {Promise<{models: Object[], more: boolean}>}
     */
    async function search(text, hardware, getJson, { known = false, uncensored = false, from = 0, count = 12, now = Date.now() } = {}) {
        const repo = repoFrom(text);
        let entries;
        if (repo) {
            const query = new URLSearchParams();
            for (const field of FIELDS) query.append('expand[]', field);
            entries = [await getJson(`${SITE}/api/models/${repo}?${query}`)];
        } else entries = await getJson(listUrl(text.trim() ? { search: text.trim() } : { pipeline_tag: 'text-generation' }));
        const models = entries.filter(entry => entry?.id).map(read)
            .filter(model => repo || (!model.other && !model.gated && (uncensored || !model.uncensored) && (!known || model.mainstream)))
            // Relevance is the job of Hugging Face, the order here is the job of quality()
            .map(model => ({ model, points: quality(model, now) + (model.billions && !finish(model, guess(model), hardware).fits ? -60 : 0) }))
            .sort((a, b) => b.points - a.points).map(entry => entry.model);
        const part = models.slice(from, from + count);
        return { models: await look(part, hardware, getJson), more: models.length > from + count, total: models.length };
    }

    return { recommend, search, read, readFiles, pickFile, quality, sizeFromName, repoFrom, SITE };
});
