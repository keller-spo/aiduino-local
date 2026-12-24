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
    uncensored: /ablit|uncensor|decensor|heretic|obliterat|nsfw|unfiltered/i
};
const NAMES = Object.keys(KINDS);

const key = id => String(id || '').toLowerCase();
const tidy = id => key(id).replace(/[-_](bf16|fp16|hf)$/, '');
const log = value => Math.log10(Math.max(0, value) + 1);

const makeGroup = (id, entry, more = entry) => ({
    id, name: entry.name, maker: entry.maker, billions: entry.billions || more.billions, atWork: entry.atWork || more.atWork, from: entry.from, packs: [], created: Infinity,
    downloads: 0, all: 0, likes: 0, looks: false, code: false, suggest: false, uncensored: false, other: false, gated: false, tags: new Set(),
    takeFiles(pack, tree) {
        const files = hub.readFiles(tree);
        if (!files.length) return false;
        Object.assign(this, { repo: pack.id, files, looks: files.some(file => file.looks) });
        return true;
    }
});

/** Tested models without a .gguf file cannot be used, but there is something to learn from them */
export function addTested(groups, scores) {
    const added = [];
    for (const { modelId } of Object.values(scores).flat()) {
        const name = tidy(modelId);
        if (!modelId || groups.has(name)) continue;
        const entry = hub.read({ id: modelId, tags: [] });
        groups.set(name, Object.assign(makeGroup(modelId, entry), { created: null, other: entry.other }));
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
    const known = group => hub.read({ id: `${group.maker}/x`, tags: [] }).knownMaker || (know.authors.get(key(group.maker)) || 0) >= 5000;

    // Names of models that others are made from. "Huihui-Qwen3.5-9B-abliterated" has "Qwen3.5-9B" in it.
    const names = new Map();
    for (const [id, entry] of tested) if (entry.scores.length) names.set(hub.bare(id.split('/')[1] || ''), id);
    for (const [id, group] of groups) if (known(group) && !names.has(hub.bare(group.name))) names.set(hub.bare(group.name), id);
    const parentInName = group => {
        const parts = group.name.split(/[-_]/);
        for (let length = parts.length - 1; length > 0; length--) {
            for (let from = 0; from + length <= parts.length; from++) {
                const part = hub.bare(parts.slice(from, from + length).join('-'));
                if (part.length >= 7 && /\d/.test(part) && names.has(part) && names.get(part) !== tidy(group.id)) return names.get(part);
            }
        }
        return '';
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
        const parent = page?.base && relation !== 'quantized' ? page.base.ids[0] : group.from;
        group.parent = parent && tidy(parent) !== tidy(group.id) ? tidy(parent) : '';
        const given = group.parent && (groups.get(group.parent) || tested.get(group.parent));
        // Known makers name their own models, a similar name there is no remix
        if (!given && !group.known) group.parent = parentInName(group) || group.parent;
        if (!group.billions && group.parent) {
            const size = groups.get(group.parent) || hub.sizeFromName(group.parent.split('/').pop());
            Object.assign(group, { billions: size.billions, atWork: size.atWork });
        }
        group.size = group.billions ? Math.log2(Math.max(0.1, hub.strength(group))) : null;
        const own = group.name, before = group.parent.split('/').pop();
        // "DeepSeek" in the name of a child of DeepSeek says nothing new
        group.kinds = Object.fromEntries(NAMES.map(name => [name, KINDS[name].test(name === 'code' || name === 'taught' ? own : text) && !(before && KINDS[name].test(before)) ? 1 : 0]));
        if (relation === 'merge') group.kinds.merge = 1;
        group.uncensored ||= KINDS.uncensored.test(`${own} ${group.parent}`);
        const entry = tested.get(tidy(group.id));
        group.entry = entry?.scores.length ? entry : null;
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
    if (group.other) return 'other purpose';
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
