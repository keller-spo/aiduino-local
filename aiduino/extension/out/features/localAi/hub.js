/*
 * AI.duino Local - Find models on Hugging Face
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Asks the public search of Hugging Face, so new models show up by themselves. No account is
 * needed. What is sent: the words of the search. Nothing about the PC leaves it, the models
 * are matched with the hardware here. The order comes from published test scores, see smart.js.
 *
 * Plain functions without Node or VS Code, because the setup window loads this file too. The
 * caller gives a function that fetches JSON.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./advisor'), require('./smart'));
    else root.hub = factory(root.advisor, root.smart);
})(typeof self !== 'undefined' ? self : this, function (advisor, smart) {
    'use strict';

    const SITE = 'https://huggingface.co';
    const FIELDS = ['downloads', 'likes', 'createdAt', 'tags', 'pipeline_tag', 'gated'];
    const LIST = 100;           // models for each question, the most that one answer holds
    const LOOK_INTO = 14;       // of the best ones, the files are looked at
    const AT_ONCE = 6;
    const LOOK_FOR = 10;        // smart models that the lists do not contain are searched by name
    const FRESH = 60 * 60 * 1000;
    const FAMOUS = 5000;        // followers that make an account a known one
    const GOOD_CHAT = 2.8;      // billions. In the exam (scan/exam), smaller ones got nearly every job wrong.
    const QUICK = 6;            // seconds for an answer
    const SQUEEZE = 7;          // billions. Small models lose too much below four bits: 1.5B fell from 62 to 38 points in the exam.
    const GOOD_BITS = 0.61;     // GB for a billion parameters at Q4_K_M

    // Who makes models. A remix of an unknown author is not bad by itself, but nobody has checked it.
    const MAKERS = new Set(['qwen', 'google', 'meta-llama', 'microsoft', 'mistralai', 'deepseek-ai', 'openai', 'ibm-granite', 'huggingfacetb', 'liquidai', 'nvidia', 'zai-org', 'thudm',
        'minimaxai', 'moonshotai', 'allenai', 'bigcode', 'internlm', 'openbmb', 'bytedance-seed', 'tencent', 'baidu', 'cohereforai', 'coherelabs', 'tiiuae', 'kwaipilot', 'stabilityai', 'ornith-ai', 'thinkingmachines',
        'amazon', 'apple', 'arcee-ai', 'facebook', 'inclusionai', 'jetbrains', 'lgai-exaone', 'nousresearch', 'poolside', 'salesforce', 'servicenow-ai', 'stepfun-ai', 'swiss-ai', 'upstage', 'xiaomimimo', '01-ai']);
    // Who turns them into .gguf files, carefully and for years
    const PACKERS = new Set(['unsloth', 'bartowski', 'ggml-org', 'lmstudio-community', 'mradermacher', 'mungert']);

    const UNCENSORED = /ablit|ablat|uncensor|decensor|heretic|obliterat|derestrict|nsfw|unfiltered|unshackl|dolphin|josiefied|amoral|no-?refus/i;
    const OTHER_USE = /embed|rerank|whisper|\btts\b|\basr\b|guard|reward|\bocr\b|flux|\bwan\d|\bltx|image-(?!text)|-image\b|medgemma|medical|\bmed\b|translat|\bmath\b|role-?play|\brp\b|story|3d-?coder|draft|dflash|eagle|[-_.]base\b|vocab/i;
    const TASKS = new Set(['text-generation', 'image-text-to-text', 'any-to-any', undefined, null, '']);
    const CODE = /cod(e|er|ing|estral)\b|coder|devstral/i;
    const COMPLETES_ONLY = /(?:^|[^a-z])fim(?:[^a-z]|$)|fill-?in|(?<!in)complet(?:e|ion)|auto-?comp/i;     // made for the ghost text, whoever has made it
    const COMPLETES = new RegExp(`qwen-?2\\.5-coder|${COMPLETES_ONLY.source}`, 'i');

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
        return /qwen-?2\.5/i.test(name) && billions < 10 ? Math.round(usual * (billions < 3.5 ? 0.33 : 0.4)) : usual;
    }

    /** Name of a model without everything that only says how it is packed */
    const bare = name => name.replace(/[-_.](gguf|i1|imatrix|mtp|qat|bf16|fp16|fp8|nvfp4|hf|q4_0|unquantized)(?=[-_.]|$)/gi, '').toLowerCase().replace(/^nvidia[-_]/, '').replace(/[^a-z0-9.]+/g, '');

    /** One entry of the search as the rest of the program wants it */
    function read(entry) {
        const id = entry.id || entry.modelId || '';
        const [author, repo = ''] = id.split('/');
        const tags = (entry.tags || []).map(String);
        const words = `${repo} ${tags.filter(tag => !/^(base_model|dataset|arxiv|license|region):/.test(tag)).join(' ')}`;
        const original = tags.map(tag => tag.match(/^base_model:quantized:([^/]+)\/(.+)$/)).find(Boolean) || tags.map(tag => tag.match(/^base_model:([^/:]+)\/(.+)$/)).find(Boolean);
        const withoutMaker = text => original ? text.replace(new RegExp(`^${original[1].replace(/[^\w-]/g, '')}_`, 'i'), '') : text;
        // Many remixes call themselves a plain copy of a famous model. The name tells the truth.
        const copy = Boolean(original) && bare(withoutMaker(repo)) === bare(original[2]);
        const maker = copy ? original[1] : author;
        const { billions, atWork } = sizeFromName(original && !sizeFromName(repo).billions ? original[2] : repo);
        const name = withoutMaker(repo).replace(/[-_.]?(i1[-_.])?gguf([-_.].*)?$/i, '');
        const knownMaker = MAKERS.has(maker.toLowerCase());
        const lower = author.toLowerCase();
        return {
            repo: id, author, maker, name, billions, atWork, original: copy ? `${original[1]}/${original[2]}` : id.replace(/[-_.]?gguf$/i, ''), from: original && !copy ? `${original[1]}/${original[2]}` : '',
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

    /** Size that says something about what a model can do. Of a mixed one only a part works at a time, "E4B" is a bit more than 4B. */
    const strength = ({ billions, atWork }) => billions && (atWork < billions / 2 ? billions * 0.7 : atWork < billions ? atWork * 1.3 : billions);
    /** Size for smart.js, which knows the name and maybe the number of parameters */
    const sizeOf = (id, parameters) => strength(sizeFromName(id.split('/').pop())) || parameters;
    const monthsOld = (model, now) => model.created ? Math.max(0, now - model.created) / 2.63e9 : 24;

    /** Names of models that others are made from, the longest first */
    function parents(know, more = [], now) {
        const list = [...know.models.values()].filter(entry => entry.scores.length).map(entry => ({ name: entry.name.split('/').pop(), level: entry.level }));
        const there = new Set(list.map(entry => bare(entry.name)));
        for (const model of more) if (model.mainstream && !there.has(bare(model.name))) list.push({ name: model.name, level: brains(model, know, now).level });
        know.parents = list.map(entry => ({ ...entry, plain: bare(entry.name) }))
            .filter(entry => entry.plain.length >= 7 && /\d/.test(entry.plain)).sort((a, b) => b.plain.length - a.plain.length);
    }

    /** The model that this one was made from, if its name still tells: "Qwen3.5-9B-Artemis" */
    function parentOf(model, know) {
        const from = model.from ? know.models.get(smart.key(model.from)) : null;
        if (from?.scores.length) return { name: from.name.split('/').pop(), level: from.level };
        const names = [bare(model.name), bare(model.from.split('/').pop())];
        return know.parents?.find(entry => names.some(own => own.includes(entry.plain))) || null;
    }

    /**
     * How smart is it, whatever the PC is? From its own test scores, else from the model it was
     * made from, else from size and age. Without scores at all: from size and age only.
     * @returns {{level: number, proof: string}}
     */
    function brains(model, know, now) {
        const months = monthsOld(model, now), size = Math.log2(Math.max(0.1, strength(model) || 1));
        const own = know?.models.get(smart.key(model.original)) || know?.models.get(smart.key(model.original).replace(/[-_](bf16|fp16)$/, ''));
        if (own?.scores.length) {
            const rest = own.scores.map(score => ({ ...score, ...know.tests.get(score.test) })).filter(score => score.name).sort((a, b) => b.weight - a.weight);
            const shown = [rest.find(score => score.code), rest.find(score => !score.code)].filter(Boolean);
            const tested = rest.some(score => score.code);
            return { level: own.level + (model.code && !tested ? 0.2 : 0), proof: `Tests: ${shown.map(score => `${score.name} ${Math.round(score.value)}%`).join(', ')}` };
        }
        const parent = know && !model.mainstream && parentOf(model, know);
        // Made from a good model is no promise. Without a test of its own it stays a little behind it.
        if (parent) return { level: parent.level - (model.uncensored ? 0.12 : 0.06), proof: `Made from ${parent.name}, no tests of its own` };
        const guess = smart.estimate(know || smart.GUESS, size, months);
        return { level: guess + (model.code ? 0.2 : 0) - (model.knownMaker ? 0.2 : 0.4), proof: 'No tests published, ranked by size and age' };
    }

    /** Points for the order. Between equals, the one that more people use comes first. */
    function quality(model, now = Date.now(), know = null) {
        return smart.points(brains(model, know, now).level) + 0.2 * Math.log10(model.downloads + 1);
    }

    /** Files of one model that Ollama can use: {quant, sizeGB, path}. looks: there is a part for pictures. */
    function readFiles(tree) {
        const files = (Array.isArray(tree) ? tree : []).filter(file => file.type === 'file' && /\.gguf$/i.test(file.path) && !file.path.includes('/'));
const eyes = files.filter(file => /mmproj/i.test(file.path)).sort((a, b) => a.size - b.size)[0] || null;
        const extra = eyes ? eyes.size / 1e9 : 0;
        const part = file => ({ path: file.path, bytes: file.size, sha: file.lfs?.oid || '' });
        const found = new Map();
        for (const file of files) {
            // Files in several parts are not supported by Ollama
            if (/mmproj|imatrix|-of-\d{5}/i.test(file.path)) continue;
            const quant = QUANTS.find(known => new RegExp(`(^|[-_.])${known}\\.gguf$`, 'i').test(file.path));
            if (!quant) continue;
            const special = /(^|[-_.])UD-/i.test(file.path);
            if (!found.has(quant) || !special) found.set(quant, { quant, sizeGB: file.size / 1e9 + extra, path: file.path, looks: extra > 0, picturesGB: extra, parts: [part(file), ...(eyes ? [part(eyes)] : [])] });
        }
        return [...found.values()];
    }

    const loadFor = (model, { sizeGB, picturesGB = 0 }) => ({
        sizeGB, picturesGB, perToken: perToken(model.billions || sizeGB / GOOD_BITS, model.repo),
        active: model.atWork && model.atWork < model.billions ? Math.min(1, model.atWork / model.billions * 1.3) : 1
    });

    /** The best file for this PC: more bits as long as it stays green, fewer bits to make it fit */
    function pickFile(model, files, hardware, helper) {
        const small = (model.billions || 9) <= 5;
        const rated = QUANTS.map(quant => files.find(file => file.quant === quant)).filter(file => file && !((model.billions || 9) < SQUEEZE && QUANT_LOSS[file.quant] >= 6 && files.some(other => !(QUANT_LOSS[other.quant] >= 6))))
            .map(file => ({ ...file, result: advisor.rateBoth(loadFor(model, file), helper, hardware) }));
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
    function finish(model, file, hardware, helper = null) {
        const load = loadFor(model, file);
        const result = advisor.rateBoth(load, helper, hardware);
        const people = model.downloads >= 1e6 ? `${(model.downloads / 1e6).toFixed(1)} million` : model.downloads >= 1000 ? `${Math.round(model.downloads / 1000)},000` : String(model.downloads);
        return {
            ...model, ...load, ...result, quant: file.quant, exact: !file.guess, looks: file.guess ? model.looks : Boolean(file.looks),
            id: ollamaName(model, file), parts: file.parts || [],
            url: `${SITE}/${model.repo}`,
            chat: !COMPLETES_ONLY.test(model.repo),
            about: `${model.maker === model.author ? `By ${model.author}` : `By ${model.maker}, packed by ${model.author}`}. ${people} downloads last month.`
        };
    }

    const guess = (model, quant = 'Q4_K_M', bits = GOOD_BITS) => ({ quant, sizeGB: model.billions * bits + (model.looks ? 0.8 : 0), picturesGB: model.looks ? 0.8 : 0, guess: true });
    /** A bigger model with more compression is often smarter than a smaller one with less, so both ways count. What it loses is in QUANT_LOSS. */
    const guessBest = (model, hardware) => {
        const usual = finish(model, guess(model), hardware);
        if (usual.fits && usual.speed !== 'slow' || model.billions < SQUEEZE) return usual;
        const small = finish(model, guess(model, 'Q3_K_M', 0.49), hardware);
        return small.fits ? small : usual;
    };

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
            const key = bare(model.name);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    /** Look at the files of these models and choose one for the PC */
    async function look(models, hardware, get, helper = null) {
        const done = await each(models, async model => {
            try {
                const file = pickFile(model, readFiles(await get(treeUrl(model.repo))), hardware, helper);
                return file && finish(model, file, hardware, helper);
            } catch { return null; }
        });
        return done.filter(Boolean);
    }

    /** Answers are kept for an hour, so that a click on a filter does not ask everything again */
    const kept = new WeakMap();
    function keeper(getJson) {
        if (!kept.has(getJson)) kept.set(getJson, new Map());
        const answers = kept.get(getJson);
        return url => {
            const old = answers.get(url);
            if (old && Date.now() - old.time < FRESH) return old.answer;
            const answer = getJson(url);
            answers.set(url, { time: Date.now(), answer });
            answer.catch(() => answers.delete(url));
            return answer;
        };
    }

    const scoresUrl = test => `${SITE}/api/datasets/${test.id}/leaderboard?base_model=false`;

    /** Test scores of open models. null without them, then size and age decide. */
    async function learn(get) {
        const answers = {};
        await each(smart.TESTS, async test => { try { answers[test.id] = await get(scoresUrl(test)); } catch { /* the others are enough */ } });
        return smart.learn(answers, sizeOf);
    }

    /** What read() cannot know: accounts with many followers are known ones too */
    function known(model, know) {
        if (model.knownMaker || !(know?.authors.get(model.maker.toLowerCase()) >= FAMOUS)) return model;
        const lower = model.author.toLowerCase();
        return { ...model, knownMaker: true, mainstream: lower === model.maker.toLowerCase() || PACKERS.has(lower) };
    }

    // Uncensored: only those, or none of them. They never come from the makers themselves, so "known"
    // asks there who has made the model that they were made from.
    const wanted = (model, filters) => !model.other && !model.gated && Boolean(filters.uncensored) === model.uncensored
        && (!filters.known || (filters.uncensored ? MAKERS.has(model.from.split('/')[0].toLowerCase()) || model.knownMaker : model.mainstream))
        && (!filters.pictures || model.looks);

    /** Everything worth a look: the most used models, and the smartest ones wherever they are */
    async function gather(hardware, get, filters, now) {
        const questions = [{ search: 'coder' }, { pipeline_tag: 'text-generation' }, { pipeline_tag: 'image-text-to-text' },
            ...['Qwen', 'unsloth', 'bartowski', 'ggml-org', 'lmstudio-community'].map(author => ({ author }))];
        if (filters.uncensored) questions.push({ search: 'abliterated' }, { search: 'uncensored' }, { search: 'heretic' }, { search: 'qwen2.5-coder abliterated' });
        let problem = null;
        const [answers, know] = await Promise.all([each(questions, async options => {
            try { return await get(listUrl(options)); } catch (error) { problem = error; return []; }
        }), learn(get)]);
        const all = new Map();
        const add = entries => { for (const entry of Array.isArray(entries) ? entries : []) if (entry?.id && !all.has(entry.id)) all.set(entry.id, known(read(entry), know)); };
        answers.forEach(add);
        if (!all.size) throw problem || new Error('Hugging Face gave no answer.');
        if (know) {
            smart.learnAge(know, [...all.values()].filter(model => model.created && strength(model)).map(model => ({ model, entry: know.models.get(smart.key(model.original)) }))
                .filter(({ entry }) => entry).map(({ model, entry }) => ({ size: Math.log2(strength(model)), months: monthsOld(model, now), level: entry.level })));
            // Smart models that would fit but are not in the lists of the most used ones
            const there = new Set([...all.values()].map(model => smart.key(model.original)));
            const missing = [...know.models.values()].filter(entry => {
                const billions = entry.size === null ? null : 2 ** entry.size, maker = entry.id.split('/')[0];
                return billions && !there.has(entry.id) && !OTHER_USE.test(entry.name) && (!filters.known || MAKERS.has(maker) || know.authors.get(maker) >= FAMOUS)
                    && !/[-_](nvfp4|mxfp4|fp8|fp16|bf16|mlx|awq|gptq|gguf)\b/i.test(entry.name)
                    && advisor.rate({ sizeGB: billions * GOOD_BITS, perToken: perToken(billions, entry.name) }, hardware).fits;
            }).sort((a, b) => b.level - a.level).slice(0, LOOK_FOR);
            (await each(missing, async entry => {
                try { return (await get(listUrl({ search: entry.name.split('/').pop(), limit: '10' }))).filter(found => smart.key(read(found).original) === entry.id); } catch { return []; }
            })).forEach(add);
            parents(know, [...all.values()], now);
        }
        return { all: [...all.values()], know };
    }

    /** Points on this PC: slow, tight and low-quality files count less */
    function score(model, hardware, now, know) {
        let points = quality(model, now, know) - (QUANT_LOSS[model.quant] || 0);
        if (model.speed === 'okay') points -= 3;     // still less than half a minute, and there is a quick one beside it
        if (model.speed === 'slow') points -= 34;
        if (advisor.heavy(model, hardware)) points -= 40;
        if (model.level === 'green') points += 2;
        return points;
    }

    /** "Tests: ..." for people, and one name for each model */
    const prove = (model, know, now) => ({ ...model, proof: brains(model, know, now).proof });

    /**
     * The best models of Hugging Face for this PC
     * @param {Object} hardware - see advisor.js
     * @param {Function} getJson - async url => parsed answer
     * @param {Object} filters - {known: only known makers, pictures: only models that can see pictures, uncensored: only those,
     *     helper: model for suggestions that is there already, false for no second model}
     * @returns {Promise<{picks: Object[], helper: Object|null, why: string|null, searched: number, tested: number}>} up to three for the chat:
     *     the smartest, the smartest of a known maker, a quick one (role says which), and a small one for suggestions if there is
     *     room for both. why: 'weak' if the PC is only good for the suggestions. Throws without a connection.
     */
    async function recommend(hardware, getJson, { known: only = false, pictures = false, uncensored = false, helper: given, now = Date.now() } = {}) {
        const get = keeper(getJson), filters = { known: only, pictures, uncensored };
        const { all, know } = await gather(hardware, get, filters, now);
        const points = model => score(model, hardware, now, know);

        // Small models that complete code. The files are needed first, because the others have to fit beside them.
        let helpers = [null];
        if (given) helpers = [given, null];
        else if (given !== false) {
            const small = withoutTwins(all.filter(model => model.suggest && !model.gated && model.billions <= 1.6 && (uncensored ? model.uncensored : model.mainstream && !model.uncensored))
                .sort((a, b) => b.billions - a.billions || quality(b, now, know) - quality(a, now, know)));
            const ready = await each(small.slice(0, 3), async model => {
                try {
                    const files = readFiles(await get(treeUrl(model.repo)));
                    const file = files.find(entry => entry.quant === (model.billions < 1 ? 'Q8_0' : 'Q4_K_M')) || files.find(entry => entry.quant === 'Q4_K_M');
                    return file && prove(finish(model, file, hardware), know, now);
                } catch { return null; }
            });
            helpers = [null, ...ready.filter(model => model && model.sizeGB <= advisor.HELPER_GB && advisor.canSuggest(model))];
        }

        const candidates = all.filter(model => wanted(model, filters) && strength(model) >= GOOD_CHAT && !COMPLETES_ONLY.test(model.repo))
            .map(model => guessBest(model, hardware));
        const { helper, models } = advisor.pair(candidates, advisor.canHoldTwo(hardware) ? helpers : [null], hardware, points);
        const order = list => list.map(model => ({ ...model, points: points(model) + advisor.suggestPoints(model, helper) })).sort((a, b) => b.points - a.points);
        // The best ones, and the best of the kinds that should not be missing
        const unique = withoutTwins(models);
        const some = test => unique.filter(test).slice(0, 3);
        const short = [...new Set([...unique.slice(0, LOOK_INTO), ...some(model => model.suggest), ...some(model => model.level === 'green'), ...some(model => model.looks), ...some(model => model.mainstream), ...some(model => model.seconds <= QUICK)])];
        const ready = order((await look(short, hardware, get, helper)).filter(model => model.fits && (!pictures || model.looks)));

        // Three clear reasons to pick one, not three times nearly the same
        const picks = [], people = model => model.uncensored ? wanted(model, { uncensored: true, known: true }) : model.mainstream;
        const add = (model, role) => { if (model && picks.length < 3 && !picks.some(pick => pick.id === model.id)) picks.push({ ...prove(model, know, now), role }); };
        const usable = ready.filter(model => model.speed !== 'slow');
        const [first] = usable;
        add(first, 'smartest');
        if (first && !people(first)) add(usable.find(people), 'known');
        if (first) add(usable.filter(model => model.seconds <= first.seconds / 1.6).sort((x, y) => quality(y, now, know) - quality(x, now, know))[0], 'quick');
        const family = model => model.name.toLowerCase().match(/^[a-z]+[\d.-]*/)?.[0].replace(/-$/, '');
        add(usable.find(model => !picks.some(pick => family(pick) === family(model))), 'other');
        for (const model of usable) add(model, 'other');
        if (picks.length) picks[0].best = true;
        // Too weak for a chat that is worth it, but maybe not for the suggestions
        const weak = !picks.length && !all.some(model => { const result = strength(model) >= GOOD_CHAT && finish(model, guess(model), hardware); return result && result.fits && result.speed !== 'slow'; });
        const alone = weak ? given || helpers.find(Boolean) || null : null;
        return { picks, helper: helper || alone, why: alone ? 'weak' : null, searched: all.length, tested: know?.count || 0 };
    }

    /** "https://huggingface.co/Qwen/Qwen3-8B-GGUF" or "Qwen/Qwen3-8B-GGUF" */
    const repoFrom = text => text.trim().match(/^(?:https?:\/\/)?(?:(?:www\.)?huggingface\.co\/|hf\.co\/)?([\w.-]+\/[\w.-]+?)(?::[\w.-]+)?(?:\/(?:tree|blob|resolve)\/.*)?\/?$/)?.[1] || null;

    /**
     * Search all .gguf models. The smartest that fit come first.
     * @param {string} text - Words or a link, empty for the smartest of all
     * @param {Object} options - filters like recommend(), helper: model that runs beside it, from: skip so many
     * @returns {Promise<{models: Object[], more: boolean, hidden: number}>} hidden: left out because the maker is not known
     */
    async function search(text, hardware, getJson, { known: only = false, pictures = false, uncensored = false, helper = null, from = 0, count = 12, now = Date.now() } = {}) {
        const get = keeper(getJson), filters = { known: only, pictures, uncensored };
        const repo = repoFrom(text);
        if (!advisor.canHoldTwo(hardware)) helper = null;
        let models, know;
        if (repo) {
            const query = new URLSearchParams();
            for (const field of FIELDS) query.append('expand[]', field);
            const [entry, scores] = await Promise.all([get(`${SITE}/api/models/${repo}?${query}`), learn(get)]);
            know = scores;
            models = [entry].filter(one => one?.id).map(one => known(read(one), know));
        } else if (text.trim()) {
            const [entries, scores] = await Promise.all([get(listUrl({ search: text.trim() })), learn(get)]);
            know = scores;
            models = entries.filter(entry => entry?.id).map(entry => known(read(entry), know));
        } else ({ all: models, know } = await gather(hardware, get, filters, now));
        if (know && !know.parents) parents(know, models, now);
        const found = repo ? models : models.filter(model => wanted(model, filters));
        const hidden = only && !repo ? models.filter(model => wanted(model, { ...filters, known: false })).length - found.length : 0;
        const sorted = found.map(model => ({ model, points: quality(model, now, know) + (model.billions && !finish(model, guess(model), hardware, helper).fits ? -200 : 0) }))
            .sort((a, b) => b.points - a.points).map(entry => entry.model);
        const list = withoutTwins(sorted);
        const part = (await look(list.slice(from, from + count), hardware, get, helper)).filter(model => repo || !pictures || model.looks);
        // Now that the real files are known, the order of what fits can be a little different
        const place = model => (model.fits ? 0 : model.level === 'red' ? 1 : 2);
        return { models: part.sort((a, b) => place(a) - place(b)).map(model => prove(model, know, now)), more: list.length > from + count, total: list.length, hidden };
    }

    return { recommend, search, learn, ollamaName, treeUrl, withoutTwins, brains, sizeOf, strength, bare, read, readFiles, pickFile, quality, sizeFromName, repoFrom, SITE };
});
