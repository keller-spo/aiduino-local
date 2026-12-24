/*
 * AI.duino Local - Put the models of the scan in order
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Most models have no test scores. So the tested ones are used to learn what else tells how smart
 * a model is: size, age, who made it, what it was made from, how it was made (for example with
 * answers of a stronger model), and how many people like it. The report says how often that is right.
 */

import { createRequire } from 'node:module';
import { TESTS } from './tests.mjs';
import { STEPS, FILL_STEPS, BITS, LIMIT, stepOf, seconds, activePart } from './exam/steps.mjs';

const require = createRequire(import.meta.url);
const hub = require('../aiduino/extension/out/features/localAi/hub.js');
const smart = require('../aiduino/extension/out/features/localAi/smart.js');

const NOW = Date.now(), MONTH = 2.63e9;
const PACKERS = new Set(['unsloth', 'bartowski', 'ggml-org', 'lmstudio-community', 'mradermacher']);
const BIGGEST = 250;        // billions, about 130 GB. For everything from old laptops to workstations
const BANDS = [0.4, 0.7, 1.3, 2.2, 3.3, 4.8, 7.5, 9.9, 13, 17, 25, 33, 45, 80, 130, BIGGEST];

// How a model was made. The names of stronger models in a name mean that it has learned from their answers.
const KINDS = {
    taught: /distil|opus|claude|sonnet|fable|mythos|gpt[-_ ]?[45]|gemini|kimi|deepseek|\br1\b|glm[-_ ]?[45]|grok/i,
    code: /cod(e|er|ing|estral)\b|coder|swe\b|agentic|devstral/i,
    thinking: /reason|think|\bcot\b|grpo|\bo1\b/i,
    merge: /merge|slerp|\bties\b|frankenmerge|moe-?merge/i,
    story: /role-?play|\be?rp\b|story|writer|novel|creative|dark|horror|waifu/i,
    uncensored: /ablit|ablat|uncensor|decensor|heretic|obliterat|derestrict|nsfw|unfiltered|unshackl|dolphin|josiefied|amoral|no-?refus/i
};
const NAMES = Object.keys(KINDS);

// Made for one special thing. They cannot talk about a sketch, however good they are.
const SPECIAL = /ocr|encoder|function-?gemma|classif|translat|rerank|embed|whisper|transcri|\btts\b|\basr\b|guard|draft|router|reward|verifier|\bprm\b|decision|\bsvg\b|speculat|for-testing|tiny-random|text-?(2|to)-?(sql|image|speech)|nl2|sentiment|summari|humaniz|\bstsb?\b|\bclip\b|diffusion|-mt\d|music|caption|-gui-|\btipo\b|genom|protein/i;
const SPECIAL_TAGS = /^(music|music-generation|audio|biology|chemistry|genomics|protein|dna|translation|ocr|medical|image-captioning|text-to-(image|speech|video|audio|music)|image-generation|diffusion|embeddings?|reranker|robotics)$/i;
// Can fill a gap in the middle of the code: made for that, or made from a model that was
const FILLS = /\bfim\b|fill-?in|(?<!in)complet(e|ion)|auto-?comp|copilot|next-?edit|tab-?(model|complet)|ghost-?text/i;
const FILL_FAMILY = /starcoder|stable-?code|codegemma|deepseek-coder|code-?llama|granite.*code|qwen-?2\.5-coder|codeqwen|mellum|refact\b|replit|codestral|seed-coder|\bzeta\b/i;
const NO_FILL = /ocr|embed|rerank|whisper|\btts\b|\basr\b|guard|draft|router|verifier|\bvl\b|vision|for-testing/i;

const key = id => String(id || '').toLowerCase();
const tidy = id => key(id).replace(/[-_](bf16|fp16|hf)$/, '');
const log = value => Math.log10(Math.max(0, value) + 1);

const makeGroup = (id, entry, more = entry) => ({
    id, name: entry.name, maker: entry.maker, billions: entry.billions || more.billions, atWork: entry.atWork || more.atWork, from: entry.from, packs: [], created: Infinity,
    downloads: 0, all: 0, likes: 0, says: 0, looks: false, code: false, suggest: false, uncensored: false, other: false, gated: false, tags: new Set(),
    takeFiles(pack, tree) {
        const files = hub.readFiles(tree);
        if (!files.length) return false;
        Object.assign(this, { repo: pack.id, files, looks: files.some(file => file.looks) });
        // Does the size fit the files? A name can be wrong, and some repositories only hold a small helper of a huge model.
        const file = files.find(entry => entry.quant === 'Q4_K_M') || files[0];
        const bits = this.billions ? (file.sizeGB - (file.picturesGB || 0)) * 8 / this.billions : 0;
        this.wrongSize = bits > 0 && (bits < 0.8 || bits > 36 || (file.quant === 'Q4_K_M' && (bits < 3 || bits > 9)));
        return true;
    }
});

/** Tested models without a .gguf file cannot be used, but there is something to learn from them */
export function addTested(groups, scores) {
    const added = [];
    for (const { modelId, num_parameters } of Object.values(scores).flat()) {
        const name = tidy(modelId);
        if (modelId && num_parameters > 5e7 && groups.has(name)) groups.get(name).counted = num_parameters / 1e9;
        if (!modelId || groups.has(name)) continue;
        const entry = hub.read({ id: modelId, tags: [] });
        groups.set(name, Object.assign(makeGroup(modelId, entry), { created: null, other: entry.other, ...(num_parameters > 5e7 && { counted: num_parameters / 1e9 }) }));
        added.push(name);
    }
    return added.length;
}
export const isTested = scores => { const ids = new Set(Object.values(scores).flat().map(entry => tidy(entry.modelId))); return group => ids.has(tidy(group.id)); };

/** Packed versions of the same model belong together */
export function gather(models) {
    const byId = new Map(models.map(model => [key(model.id), model]));
    const seen = new Map();
    const look = model => {
        if (!seen.has(model.id)) {
            const entry = hub.read(model);
            // What the site itself says is better than the name of a tag
            if (entry.from && model.base?.ids[0]) entry.from = model.base.ids[0];
            seen.set(model.id, entry);
        }
        return seen.get(model.id);
    };
    const groups = new Map();
    for (const model of models) {
        const first = look(model);
        let last = first;
        // A packed version of a packed version
        for (let i = 0; i < 4; i++) {
            const next = byId.get(key(last.original));
            if (!next || key(next.id) === key(last.repo)) break;
            last = look(next);
        }
        const id = last.original, name = tidy(id);
        if (!groups.has(name)) groups.set(name, makeGroup(id, last, first));
        const group = groups.get(name);
        group.packs.push({ id: model.id, author: first.author, downloads: model.downloads, gated: first.gated });
        group.created = Math.min(group.created, first.created || Infinity);
        for (const count of ['downloads', 'likes']) group[count] += model[count];
        group.all += model.all;
        group.says = Math.max(group.says, model.says || 0);
        for (const flag of ['looks', 'code', 'suggest', 'uncensored']) group[flag] ||= first[flag] || last[flag];
        group.other ||= first.other && last.other;
        group.billions ||= first.billions;
        group.atWork ||= first.atWork;
        for (const tag of model.tags) if (group.tags.size < 60) group.tags.add(tag);
    }
    for (const group of groups.values()) {
        const famous = author => PACKERS.has(key(author)) || key(author) === key(group.maker);
        group.packs = group.packs.filter(pack => !pack.gated).sort((a, b) => famous(b.author) - famous(a.author) || b.downloads - a.downloads);
        if (group.created === Infinity) group.created = NOW - 24 * MONTH;
    }
    return groups;
}

/** Weighted ridge regression. The first column (1) is not held back. */
function fit(rows, pull) {
    const n = rows[0].x.length;
    const mean = Array.from({ length: n }, (_, i) => i ? rows.reduce((sum, row) => sum + row.x[i], 0) / rows.length : 0);
    const width = mean.map((middle, i) => i ? Math.sqrt(rows.reduce((sum, row) => sum + (row.x[i] - middle) ** 2, 0) / rows.length) || 1 : 1);
    const shape = x => x.map((value, i) => (value - mean[i]) / width[i]);
    const a = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i === j && i ? pull : 0));
    for (const row of rows) {
        const x = shape(row.x), w = row.w ?? 1;
        for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) a[i][j] += w * x[i] * x[j]; a[i][n] += w * x[i] * row.y; }
    }
    for (let i = 0; i < n; i++) {
        let best = i;
        for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[best][i])) best = j;
        [a[i], a[best]] = [a[best], a[i]];
        const pivot = a[i][i] || 1e-9;
        for (let j = i; j <= n; j++) a[i][j] /= pivot;
        for (let k = 0; k < n; k++) if (k !== i) { const factor = a[k][i]; for (let j = i; j <= n; j++) a[k][j] -= factor * a[i][j]; }
    }
    const weights = a.map(row => row[n]);
    return { weights: weights.map((weight, i) => weight / width[i]), say: x => shape(x).reduce((sum, value, i) => sum + value * weights[i], 0) };
}

/** Learned from nine tenths, tried with the rest: how far off is it? */
function trial(rows, pull) {
    if (rows.length < 20) return null;
    const misses = [], pairs = [];
    for (let part = 0; part < 10; part++) {
        const rule = fit(rows.filter((_, i) => i % 10 !== part), pull);
        rows.forEach((row, i) => { if (i % 10 === part) { const guess = rule.say(row.x); misses.push(guess - row.y); pairs.push([guess + (row.base || 0), row.y + (row.base || 0)]); } });
    }
    // Two models at random: does the rule say which one is smarter?
    let right = 0, all = 0;
    for (let i = 0; i < pairs.length; i++) for (let j = 0; j < i; j++) {
        if (Math.abs(pairs[i][1] - pairs[j][1]) < 0.15) continue;
        all++;
        if ((pairs[i][0] - pairs[j][0]) * (pairs[i][1] - pairs[j][1]) > 0) right++;
    }
    return { rows: rows.length, off: Math.sqrt(misses.reduce((sum, miss) => sum + miss * miss, 0) / misses.length), right: right / Math.max(1, all) };
}

/** Gives every group a level, with the reason */
export function rank(groups, scores) {
    const know = smart.learn(scores, hub.sizeOf, TESTS);
    const tested = new Map([...know.models.values()].map(entry => [tidy(entry.id), entry]));
    // Only the tests about code and about following instructions. They decide when the own exam says "about the same".
    const purpose = TESTS.filter(test => test.code || /instructions|format/.test(test.name)), some = Object.fromEntries(purpose.map(test => [test.id, scores[test.id] || []]));
    const suits = new Map([...(smart.learn(some, hub.sizeOf, purpose)?.models.values() || [])].filter(entry => entry.scores.length).map(entry => [tidy(entry.id), entry.level]));
    const known = group => hub.read({ id: `${group.maker}/x`, tags: [] }).knownMaker || (know.authors.get(key(group.maker)) || 0) >= 5000;

    // Names of models that others are made from. "Huihui-Qwen3.5-9B-abliterated" has "Qwen3.5-9B" in it.
    const names = new Map();
    for (const [id, entry] of tested) if (entry.scores.length) names.set(hub.bare(id.split('/')[1] || ''), id);
    for (const [id, group] of groups) if (known(group) && !names.has(hub.bare(group.name))) names.set(hub.bare(group.name), id);
    // What a model weighs, from the best source: its name, the counted numbers, the files
    for (const group of groups.values()) {
        if (hub.sizeFromName(group.name).billions) continue;
        const counted = group.page?.counted || group.counted;
        if (counted) Object.assign(group, { billions: counted, atWork: counted });
        else if (group.measured && !group.billions) Object.assign(group, { billions: group.measured, atWork: group.measured, unsure: true });
    }
    const sizeOf = id => groups.get(id)?.billions || hub.sizeFromName(id.split('/').pop()).billions || tested.get(id)?.size && 2 ** tested.get(id).size || null;
    /** "unsloth/Qwen3.5-9B" is Qwen/Qwen3.5-9B */
    const real = id => PACKERS.has(id.split('/')[0]) || !(groups.has(id) || tested.has(id)) ? names.get(hub.bare(id.split('/')[1] || '')) || id : id;
    // A 4B model called "DeepSeek-V4-Pro-Qwen3.5-4B" was made from Qwen3.5-4B. DeepSeek was only its teacher.
    const alike = (own, id) => { const size = sizeOf(id); return !own || !size || (size / own < 1.55 && own / size < 1.55); };
    const partsOf = group => {
        const parts = group.name.split(/[-_]/), found = [];
        for (let length = parts.length - 1; length > 0; length--) {
            for (let from = 0; from + length <= parts.length; from++) {
                const part = hub.bare(parts.slice(from, from + length).join('-'));
                if (part.length >= 7 && /\d/.test(part) && names.has(part) && names.get(part) !== tidy(group.id)) found.push(names.get(part));
            }
        }
        return found;
    };

    for (const group of groups.values()) {
        const { page } = group;
        const created = page?.createdAt ? Math.min(Date.parse(page.createdAt), group.created ?? Infinity) : group.created;
        group.dated = Number.isFinite(created);
        const text = `${group.name} ${[...group.tags].join(' ')} ${(page?.tags || []).join(' ')}`.replace(/base_model:\S+/g, '');
        group.months = group.dated ? Math.max(0, NOW - created) / MONTH : 14;
        group.known = known(group);
        group.people = log(group.likes + (page?.likes || 0));
        group.used = log(group.all + (page?.all || 0));
        const relation = page?.base?.relation;
        const own = hub.sizeFromName(group.name).billions || (group.unsure ? null : group.billions);
        const given = [...(page?.base && relation !== 'quantized' ? page.base.ids : []), group.from].filter(Boolean).map(id => real(tidy(id))).filter(id => id !== tidy(group.id));
        // Known makers name their own models, a similar name there is no remix
        const wanted = [...given, ...(group.known && !given.length ? [] : partsOf(group))];
        group.parent = wanted.find(id => alike(own, id) && (groups.has(id) || tested.has(id))) || wanted.find(id => alike(own, id)) || '';
        group.teacher = group.parent ? '' : wanted[0] || '';
        if (group.parent && (!group.billions || group.unsure)) {
            const from = groups.get(group.parent), size = from?.billions ? from : hub.sizeFromName(group.parent.split('/').pop());
            if (size.billions) Object.assign(group, { billions: size.billions, atWork: size.atWork, unsure: Boolean(size.unsure) });
        }
        group.size = group.billions ? Math.log2(Math.max(0.1, hub.strength(group))) : null;
        const before = group.parent.split('/').pop();
        // "DeepSeek" in the name of a child of DeepSeek says nothing new
        group.kinds = Object.fromEntries(NAMES.map(name => [name, KINDS[name].test(name === 'code' || name === 'taught' ? group.name : text) && !(before && KINDS[name].test(before)) ? 1 : 0]));
        if (relation === 'merge') group.kinds.merge = 1;
        group.uncensored ||= KINDS.uncensored.test(`${group.name} ${group.parent}`);
        // "gemma-4-12B" is not finished for chatting if there is a "gemma-4-12B-it"
        group.raw = /[-_.]base\b/i.test(group.name) || ['-it', '-instruct', '-chat', '-instruct-2507'].some(end => groups.has(`${tidy(group.id)}${end}`));
        group.special = !tested.get(tidy(group.id))?.scores.length && (SPECIAL.test(group.name) || [...group.tags].some(tag => SPECIAL_TAGS.test(tag)));
        const about = `${group.name} ${[...group.tags].filter(tag => !/^(license|region):/.test(tag)).join(' ')}`, line = `${group.parent} ${groups.get(group.parent)?.parent || ''}`;
        group.fills = NO_FILL.test(group.name) ? 0 : FILLS.test(group.name) ? 3 : FILLS.test(about) ? 2 : FILL_FAMILY.test(`${group.name} ${line}`) ? 1 : 0;
        group.suggest ||= group.fills > 0;
        const entry = tested.get(tidy(group.id));
        group.entry = entry?.scores.length ? entry : null;
        group.public = suits.get(tidy(group.id)) ?? null;
        group.level = null;
    }

    const originalRow = group => [1, group.size, Math.min(40, group.months), group.known ? 1 : 0, group.people, group.used, group.kinds.code];
    const childRow = group => [1, ...NAMES.map(name => group.kinds[name]), group.known ? 1 : 0, group.people];
    const levelOf = id => tested.get(id)?.scores.length ? tested.get(id).level : null;

    const usable = [...groups.values()].filter(group => group.size !== null && !group.other && group.entry && group.dated);
    const firstRows = usable.map(group => ({ x: originalRow(group), y: group.entry.level, w: group.entry.trust }));
    const childRows = usable.filter(group => levelOf(group.parent) !== null)
        .map(group => ({ x: childRow(group), y: group.entry.level - levelOf(group.parent), base: levelOf(group.parent), w: group.entry.trust }));
    const first = firstRows.length >= 12 ? fit(firstRows, 6) : null;
    const child = childRows.length >= 12 ? fit(childRows, 12) : null;
    const tries = { first: trial(firstRows, 6), child: trial(childRows, 12) };
    const offFirst = tries.first?.off ?? 0.5, offChild = tries.child?.off ?? 0.3;

    // Parents before children
    const depth = new Map();
    const deep = group => {
        if (depth.has(group)) return depth.get(group);
        depth.set(group, 0);
        const parent = groups.get(group.parent);
        const value = parent ? deep(parent) + 1 : 0;
        depth.set(group, value);
        return value;
    };
    for (const group of [...groups.values()].sort((a, b) => deep(a) - deep(b))) {
        if (group.size === null) continue;
        if (group.entry) {
            group.level = group.entry.level;
            group.sure = group.level;
            const list = group.entry.scores.map(score => ({ ...score, ...TESTS.find(test => test.id === score.test) })).sort((a, b) => b.weight - a.weight);
            group.how = 'tested';
            group.proof = `Tests: ${[list.find(score => score.code), list.find(score => !score.code)].filter(Boolean).map(score => `${score.name} ${Math.round(score.value)}%`).join(', ')}`;
            continue;
        }
        const parent = groups.get(group.parent), base = levelOf(group.parent) ?? parent?.level ?? null;
        if (base !== null) {
            // Nobody gets far ahead of its parent without a test
            const gain = child ? Math.max(-0.5, Math.min(0.25, child.say(childRow(group)))) : -0.06;
            group.level = base + gain;
            group.sure = group.level - 0.4 * offChild - (parent && !parent.entry && levelOf(group.parent) === null ? 0.4 * offFirst : 0);
            group.how = 'made from';
            group.proof = `Made from ${(parent?.name || group.parent.split('/').pop())}, no tests of its own`;
        } else {
            group.level = first ? first.say(originalRow(group)) : smart.estimate(know, group.size, group.months);
            group.sure = group.level - 0.5 * offFirst - (group.known ? 0 : 0.15);
            group.how = 'estimated';
            group.proof = 'No tests published, estimated from size, age and use';
        }
    }
    return { know, tries, rules: { first: first?.weights, child: child?.weights }, counts: { first: firstRows.length, child: childRows.length } };
}

/**
 * The quick filter. Only what is certainly no use goes: wrong type, too big, not public. And what
 * has nothing at all that speaks for it: unknown maker, unknown origin, nothing said about it,
 * hardly used, nobody likes it, and old enough that somebody could have found it.
 * @returns {string} reason, empty if the model stays
 */
export function outReason(group) {
    if (!group.packs.length) return 'not public';
    if (group.other || group.special) return 'other purpose';
    if (group.wrongSize) return 'size and files do not fit';
    if (group.billions > BIGGEST) return 'too big';
    if (!group.billions) return group.likes >= 3 || group.all >= 2000 ? 'size unknown' : 'size unknown and hardly used';
    if (group.months >= 40) return 'outdated';
    const says = [...group.tags].filter(tag => !/^(license:|base_model:|llama-cpp|llama\.cpp|unsloth|trl|sft|lora|safetensors|pytorch|text-generation|qwen|llama|gemma|mistral|phi)/i.test(tag)).length;
    if (!group.known && !group.entry && !group.parent && says < 2 && group.likes + (group.page?.likes || 0) === 0 && group.all < 150 && group.months > 1) return 'nothing speaks for it';
    return '';
}

const fine = group => !outReason(group) && group.level !== null && group.level !== undefined && !group.other && !group.gated && group.packs.length && group.billions <= BIGGEST && group.months < 40;
const band = group => BANDS.findIndex(limit => hub.strength(group) <= limit);
const LISTS = { all: () => true, known: group => group.known && !group.uncensored, uncensored: group => group.uncensored, pictures: group => group.looks, code: group => group.kinds?.code || group.code, suggest: group => group.suggest };

/** The leaders of every size and of every filter, so that no kind of PC goes away empty */
export function choose(groups, count) {
    const all = [...groups.values()].filter(fine).sort((a, b) => b.sure - a.sure);
    const queues = [];
    for (let i = 0; i < BANDS.length; i++) for (const test of Object.values(LISTS)) queues.push(all.filter(group => band(group) === i && test(group)));
    const chosen = new Set();
    for (let place = 0; chosen.size < count && queues.some(queue => place < queue.length); place++) {
        for (const queue of queues) if (queue[place] && chosen.size < count) chosen.add(queue[place]);
    }
    return [...chosen].sort((a, b) => b.sure - a.sure);
}

// ===== Who takes the exam =====

// Autofill models are small and take minutes only, so many more of them can take the exam. That is
// how one without likes and with a name that gives nothing away gets its chance.
const TICKETS = 0.5;
const ticket = group => [...`${group.id} ${Math.floor(NOW / 6.048e8)}`].reduce((sum, letter) => (sum * 33 + letter.charCodeAt(0)) % 1000003, 7);
const FILL_PLACES = { 0.7: 2.4, 1.45: 5, 2.5: 2 };
// Share of the places for every step of size, and for those that are quick without a graphics card
const CHAT_PLACES = { 0.7: 0.8, 1.4: 0.8, 2.4: 0.8, 3.2: 0.8, 4.2: 0.6, 5: 0.8, 6: 0.8, 7: 0.5, 8.5: 0.6, 10: 0.5, 12.5: 0.3 };
const PROCESSOR_PLACES = 0.5;
/** GB that are read for every word */
const workOf = group => { const file = group.files && examFile(group); return (file ? file.sizeGB - (file.picturesGB || 0) : group.billions * BITS.Q4_K_M) * activePart(group); };
/** About four bits, that is where a model keeps nearly all it knows and is small. Others only if there is nothing else. */
const EXAM_FILES = ['Q4_K_M', 'Q4_K_S', 'Q5_K_M', 'Q5_K_S', 'IQ4_XS', 'Q4_0', 'Q6_K', 'Q8_0'];
export const examFile = group => EXAM_FILES.map(quant => group.files?.find(file => file.quant === quant && file.parts?.[0]?.sha)).find(Boolean);
const sizeAtQ4 = group => (group.files ? examFile(group)?.sizeGB ?? Infinity : group.billions * 0.61);

/** Takes from the lists by turns, but not too much from one maker or one parent */
function fair(lists, limits, { perMaker = 3, perParent = 6 } = {}) {
    const chosen = [], makers = new Map(), parents = new Map(), seen = new Set();
    // The same model in another wrapping: "-MTP", "-qat-q4_0-unquantized"
    const plain = group => hub.bare(group.name.replace(/[-_.](mtp|dspark|qat|q\d_\w+|unquantized|awq|gptq|fp8|bf16|128k|flute|pure|localai|ax\d+|llama\.cpp|preview)(?=[-_.]|$)/gi, ''));
    const count = (map, name) => map.get(name) || 0;
    for (const [i, list] of lists.entries()) {
        let left = limits[i];
        for (const strict of [true, false]) for (const group of list) {
            if (!left) break;
            const maker = key(group.maker);
            if (chosen.includes(group) || seen.has(plain(group)) || (strict && (count(makers, maker) >= perMaker || (group.parent && count(parents, group.parent) >= perParent)))) continue;
            chosen.push(group); seen.add(plain(group)); left--;
            makers.set(maker, count(makers, maker) + 1); parents.set(group.parent, count(parents, group.parent) + 1);
        }
    }
    return chosen;
}

/**
 * The candidates for the exam: so many for every size of file. Half of the places belong to
 * makers that nobody knows, and a part of those to models that nobody has liked yet.
 */
export function plan(groups, places, { withFiles = false } = {}) {
    const result = [], all = [...groups.values()].filter(group => group.packs.length && !group.gated && group.billions && !group.wrongSize && group.months < 40 && (!withFiles || group.files?.length));
    const promise = group => group.level + 0.12 * group.people + 0.07 * group.used + 0.1 * group.kinds.code + 0.05 * Math.min(4, group.says);
    const chat = all.filter(group => fine(group) && !group.special && !group.raw);
    // Nobody waits longer than 15 seconds: who needs more on a common graphics card gets no place
    const quick = chat.filter(group => seconds(workOf(group)).card <= LIMIT);
    const choose = (list, count, taken = []) => {
        const here = list.filter(group => !taken.includes(group)).sort((a, b) => promise(b) - promise(a)), part = share => Math.round(count * share);
        const known = here.filter(group => (group.known || group.entry) && !group.uncensored).sort((a, b) => b.sure - a.sure);
        const strangers = here.filter(group => !group.known && !group.entry && !group.uncensored);
        const lists = [known, strangers.filter(group => group.people >= 0.5), strangers.filter(group => group.people < 0.5), here.filter(group => group.uncensored)];
        // The last list fills the places that the others left free
        return fair([...lists, here], [part(0.36), part(0.24), part(0.22), part(0.18), Infinity]).slice(0, count);
    };
    const add = (group, why) => result.push({ group, class: stepOf(sizeAtQ4(group)), part: 'jobs', quant: examFile(group)?.quant || 'Q4_K_M', why, seconds: seconds(workOf(group)) });
    for (const step of STEPS) for (const group of choose(quick.filter(group => stepOf(sizeAtQ4(group)) === step), Math.round(places * CHAT_PLACES[step]))) add(group, `chat, file up to ${step} GB`);
    // Without a graphics card only few models are quick enough, mostly mixed ones that use a small part for every word
    const taken = result.map(entry => entry.group);
    for (const group of choose(quick.filter(group => group.billions >= 2.8 && stepOf(sizeAtQ4(group)) && seconds(workOf(group)).processor <= LIMIT * 1.2), Math.round(places * PROCESSOR_PLACES), taken)) add(group, 'chat, for PCs without a graphics card');
    // Suggestions while you type. Models that are not finished for chatting ("base") are welcome here.
    const month = group => Math.max(0, 1 - group.months / 24);
    const worth = group => group.fills + 0.35 * group.people + 0.15 * group.used + 0.5 * month(group) + 0.1 * Math.min(4, group.says) + (group.known ? 0.4 : 0);
    const fillers = all.filter(group => group.fills);
    for (const gb of FILL_STEPS) {
        const here = fillers.filter(group => stepOf(sizeAtQ4(group), FILL_STEPS) === gb).sort((a, b) => worth(b) - worth(a));
        const count = Math.round(places * FILL_PLACES[gb]);
        const lists = [here.filter(group => group.fills > 1 && !group.uncensored), here.filter(group => group.fills === 1 && !group.uncensored), here.filter(group => group.uncensored)];
        // Nearly all of them were made from the same few models, so the parent does not matter here
        const chosen = fair([...lists, here], [0.45, 0.47, 0.08].map(share => Math.round(count * share)).concat(Infinity), { perMaker: 5, perParent: Infinity }).slice(0, count);
        for (const group of chosen) result.push({ group, class: gb, part: 'gaps', quant: examFile(group)?.quant || 'Q4_K_M', why: `autofill, file up to ${gb} GB`, seconds: seconds(workOf(group)) });
        // Tickets for models whose name and page say nothing at all: every week others get the chance
        const silent = all.filter(group => !group.fills && !group.known && !group.entry && !group.special && !group.other && !group.uncensored && group.months < 18 && group.likes < 3 && stepOf(sizeAtQ4(group), FILL_STEPS) === gb);
        for (const group of silent.sort((a, b) => ticket(a) - ticket(b)).slice(0, Math.round(places * TICKETS))) result.push({ group, class: gb, part: 'gaps', quant: examFile(group)?.quant || 'Q4_K_M', why: `autofill ticket, file up to ${gb} GB`, seconds: seconds(workOf(group)) });
    }
    return result;
}

const round = (value, digits = 2) => Number(value.toFixed(digits));

/** Often liked, but nothing says how big they are */
export const withoutSize = (groups, count) => [...groups.values()].filter(group => !group.billions && !group.other && group.packs.length).sort((a, b) => b.likes - a.likes || b.all - a.all).slice(0, count);

export function report(groups, leaders, learned, { scanned, date }) {
    const ready = leaders.filter(group => group.files?.length);
    const models = ready.map(group => ({
        repo: group.repo, name: group.name, maker: group.maker, original: group.id, level: round(group.sure), how: group.how, proof: group.proof, billions: group.billions, atWork: group.atWork,
        created: new Date(NOW - group.months * MONTH).toISOString().slice(0, 10), downloads: group.downloads, likes: group.likes + (group.page?.likes || 0),
        ...(group.known && { known: 1 }), ...(group.uncensored && { uncensored: 1 }), ...(group.looks && { looks: 1 }), ...((group.kinds.code || group.code) && { code: 1 }), ...(group.suggest && { suggest: 1 }),
        ...(group.perToken && { perToken: group.perToken }), ...(group.arch && { arch: group.arch }),
        files: group.files.map(file => [file.quant, round(file.sizeGB, 3), file.path, ...(file.picturesGB ? [round(file.picturesGB, 3)] : [])])
    }));
    const all = [...groups.values()].filter(group => group.packs.length), many = test => all.filter(test).length;
    const { tries, rules, counts } = learned;
    const percent = value => `${Math.round(value * 100)}%`;
    const lines = [`# Scan of ${date}`, '', `- Models with .gguf files: **${scanned}**`, `- Different models: **${all.length}**`, `- With test scores: **${many(group => group.entry)}**`,
        `- For something else (pictures, speech, embeddings and so on): ${many(group => group.other)}`, `- Uncensored: ${many(group => group.uncensored)}`, `- Size unknown: ${many(group => group.size === null)}`, '', '## How good are the estimates?', ''];
    for (const [name, what] of [['first', 'From size, age, maker and use'], ['child', 'From the model it was made from']]) {
        lines.push(tries[name] ? `- ${what}: learned from ${tries[name].rows} tested models. Of two of them it did not know, it picks the smarter one in **${percent(tries[name].right)}** of the cases (chance: 50%)` : `- ${what}: only ${counts[name]} tested models, too few to check`);
    }
    if (rules.child) lines.push('', 'What a remix gains or loses, compared with the model it was made from (1 is the usual distance between two tested models):', '', ...NAMES.map((name, i) => `- ${name}: ${rules.child[i + 1] >= 0 ? '+' : ''}${rules.child[i + 1].toFixed(2)}`), `- known maker: ${rules.child[NAMES.length + 1].toFixed(2)}`, `- ten times the likes: ${rules.child[NAMES.length + 2].toFixed(2)}`);
    lines.push('', '## Leaders by size');
    BANDS.forEach((limit, i) => {
        const part = leaders.filter(group => band(group) === i).slice(0, 12);
        if (!part.length) return;
        lines.push('', `### Up to ${limit}B`, '', '| Level | Model | Maker | Why | Likes |', '| --- | --- | --- | --- | --- |', ...part.map(group => `| ${group.sure.toFixed(2)} | ${group.name}${group.uncensored ? ' (uncensored)' : ''} | ${group.maker}${group.known ? '' : ' ?'} | ${group.proof.replace(/\|/g, '/')} | ${group.likes + (group.page?.likes || 0)} |`));
    });
    const reasons = {};
    for (const group of all) { const reason = outReason(group) || 'stays'; (reasons[reason] ||= []).push(group); }
    const sample = list => { const step = Math.max(1, Math.floor(list.length / 12)); return list.filter((_, i) => i % step === 0).slice(0, 12); };
    lines.push('', '## Quick filter', '', '| What | Models | Examples |', '| --- | --- | --- |', ...Object.entries(reasons).sort((a, b) => b[1].length - a[1].length).map(([reason, list]) => `| ${reason} | ${list.length} | ${sample(list).slice(0, 4).map(group => group.id).join(', ')} |`));
    const thrown = Object.entries(reasons).filter(([reason]) => reason !== 'stays').flatMap(([reason, list]) => sample(list).map(group => [reason, group.id, group.billions || '', group.all, group.likes, group.months.toFixed(1), group.packs[0]?.id || ''].join('\t'))).join('\n');
    const table = [['level', 'sure', 'how', 'size', 'id', 'parent', 'kinds', 'known', 'uncensored', 'looks', 'suggest', 'months', 'likes', 'downloadsAll', 'repo', 'perToken', 'proof', 'discussions', 'titles'].join('\t'),
        ...leaders.map(group => [group.level.toFixed(2), group.sure.toFixed(2), group.how, group.billions, group.id, group.parent, NAMES.filter(name => group.kinds[name]).join('+'), group.known ? 1 : 0, group.uncensored ? 1 : 0, group.looks ? 1 : 0, group.suggest ? 1 : 0,
            group.months.toFixed(1), group.likes + (group.page?.likes || 0), group.all + (group.page?.all || 0), group.repo || '', group.perToken || '', group.proof, group.talk?.count ?? '', (group.talk?.titles || []).join(' / ').replace(/\s+/g, ' ').slice(0, 400)].join('\t'))].join('\n');
    return { list: { version: 1, date, scanned, tested: learned.know.count, models }, text: lines.join('\n') + '\n', table, thrown };
}
