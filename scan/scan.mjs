/*
 * AI.duino Local - Look at every .gguf model on Hugging Face
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Runs once a week on GitHub (.github/workflows/scan.yml), so that no PC has to do it. Only
 * public data, no account needed. A free token in HF_TOKEN doubles the speed.
 *
 *   node scan/scan.mjs [--out folder] [--site address] [--originals 1500] [--files 600] [--plan 50]
 *
 * 1. all models with .gguf files, 1000 in each answer: name, downloads, likes, age, what it was made from
 * 2. the scores of public tests
 * 3. packed versions of the same model are put together, and each gets a level (rank.mjs)
 * 4. a closer look at the models that lead: the original page, files, memory, what people write
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { gather, addTested, isTested, rank, choose, plan, examFile, withoutSize, report } from './rank.mjs';
import { memoryFromHeader } from './header.mjs';
import { TESTS } from './tests.mjs';
import { activePart } from './exam/steps.mjs';

const option = (name, usual) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : usual; };
const SITE = option('site', 'https://huggingface.co');
const OUT = option('out', 'scan-result');
const ORIGINALS = Number(option('originals', 1500)), FILES = Number(option('files', 600));
const TOKEN = process.env.HF_TOKEN || '';
const WINDOW = 5 * 60 * 1000 + 5000;
const PER_WINDOW = Number(option('per-window', TOKEN ? 950 : 470));   // the limit is 1000 and 500
const AT_ONCE = 6, TRIES = 8, PATIENCE = 40;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const say = text => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`);

// ===== Asking, never faster than allowed =====

let sent = [], pause = 0;
async function turn() {
    for (;;) {
        const now = Date.now();
        sent = sent.filter(time => now - time < WINDOW);
        if (now >= pause && sent.length < PER_WINDOW) { sent.push(now); return; }
        await wait(Math.max(250, Math.min(5000, now < pause ? pause - now : WINDOW - (now - sent[0]))));
    }
}

async function ask(url, options = {}) {
    for (let attempt = 1, slow = 0; ; attempt++) {
        await turn();
        let answer;
        try {
            answer = await fetch(url, { ...options, headers: { 'User-Agent': 'aiduino-local-scan', ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }), ...options.headers }, signal: AbortSignal.timeout(90000) });
        } catch (error) {
            if (attempt >= TRIES) throw error;
            await wait(2000 * attempt);
            continue;
        }
        if (answer.ok) return answer;
        if (answer.status === 429) {
            const seconds = Number(answer.headers.get('retry-after')) || Number(answer.headers.get('ratelimit')?.match(/t=(\d+)/)?.[1]) || 300;
            pause = Math.max(pause, Date.now() + Math.min(seconds, 310) * 1000);
            if (++slow === 1) say(`Asked too often, waiting ${seconds} s`);
            if (slow > PATIENCE) throw new Error(`429 ${url}`);
            attempt--;
            continue;
        } else if (answer.status < 500) throw Object.assign(new Error(`${answer.status} ${url}`), { status: answer.status });
        else await wait(3000 * attempt);
        if (attempt >= TRIES) throw new Error(`${answer.status} ${url}`);
    }
}
const json = async url => (await ask(url)).json();

async function each(items, work, name) {
    let next = 0, done = 0, failed = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while (next < items.length) {
            const item = items[next++];
            try { await work(item); } catch { failed++; }
            if (++done % 250 === 0) say(`${name}: ${done} of ${items.length}`);
        }
    }));
    say(`${name}: ${done - failed} of ${items.length}`);
}

// ===== 1. All models =====

const FIELDS = ['downloads', 'downloadsAllTime', 'likes', 'createdAt', 'lastModified', 'pipeline_tag', 'gated', 'tags', 'baseModels'];
const NOISE = /^(gguf|region:|endpoints_compatible|transformers|text-generation-inference|autotrain_compatible|conversational|imatrix|dataset:|arxiv:|doi:|[a-z]{2,3})$|^(region|dataset|arxiv|doi):/;

function keep(entry) {
    return {
        id: entry.id, downloads: entry.downloads || 0, all: entry.downloadsAllTime || 0, likes: entry.likes || 0, createdAt: entry.createdAt, changed: entry.lastModified,
        says: (entry.tags || []).filter(tag => /^(dataset|arxiv|doi):/.test(tag)).length, ...(entry.safetensors?.total > 5e7 && { counted: entry.safetensors.total / 1e9 }),
        pipeline_tag: entry.pipeline_tag, ...(entry.gated && { gated: true }), tags: (entry.tags || []).filter(tag => !NOISE.test(tag)).slice(0, 40),
        ...(entry.baseModels?.models?.length && { base: { relation: entry.baseModels.relation, ids: entry.baseModels.models.map(model => model.id).slice(0, 6) } })
    };
}

const SAMPLE = Number(option('sample', 0));      // for a trial: only about so many models

async function everything(sort = 'createdAt', most = Infinity, models = new Map()) {
    const query = new URLSearchParams({ filter: 'gguf', sort, direction: '-1', limit: '1000' });
    for (const field of FIELDS) query.append('expand[]', field);
    let url = `${SITE}/api/models?${query}`, pages = 0;
    while (url && pages * 1000 < most) {
        const answer = await ask(url);
        for (const entry of await answer.json()) if (entry?.id) models.set(entry.id, keep(entry));
        url = answer.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1] || null;
        if (++pages % 20 === 0) say(`All models: ${models.size}`);
    }
    say(`All models: ${models.size} in ${pages} answers`);
    return models;
}

// ===== All together =====

const save = (name, data) => fs.writeFileSync(path.join(OUT, name), data);
fs.mkdirSync(OUT, { recursive: true });
const started = Date.now();

let found;
if (SAMPLE) { found = new Map(); for (const sort of ['downloads', 'createdAt', 'lastModified']) await everything(sort, SAMPLE / 3, found); } else found = await everything();
const models = [...found.values()];
save('all.ndjson.gz', zlib.gzipSync(models.map(model => JSON.stringify(model)).join('\n'), { level: 9 }));

const scores = {};
await each(TESTS, async test => {
    scores[test.id] = (await json(`${SITE}/api/datasets/${test.id}/leaderboard?base_model=false`)).map(({ modelId, value, verified, author, notes, lower_is_better, num_parameters }) =>
        ({ modelId, value, verified, author: { name: author?.name, followerCount: author?.followerCount || 0 }, ...(notes && { notes: notes.slice(0, 300) }), lower_is_better, num_parameters }));
}, 'Tests');
save('scores.json', JSON.stringify(scores));

const groups = gather(models);
say(`${groups.size} different models`);
say(`${addTested(groups, scores)} more tested ones to learn from`);

const page = async (group, more = []) => {
    const query = ['downloadsAllTime', 'likes', 'createdAt', 'pipeline_tag', 'tags', 'baseModels', 'gated', 'safetensors', ...more].map(field => `expand[]=${field}`).join('&');
    const answer = await json(`${SITE}/api/models/${group.id}?${query}`);
    group.page = keep(answer);
    return answer;
};
const wasTested = isTested(scores);
await each([...groups.values()].filter(wasTested), group => page(group), 'Pages of tested models');
await each(withoutSize(groups, 300), async group => {
    const answer = await json(`${SITE}/api/models/${group.packs[0].id}?expand[]=gguf`);
    if (answer.gguf?.total > 5e7) group.measured = answer.gguf.total / 1e9;
}, 'Missing sizes');
rank(groups, scores);

// The page of the original says more than the packed versions: its likes, and what it really was made from
await each(choose(groups, ORIGINALS).filter(group => !group.page), group => page(group), 'Originals');
let learned = rank(groups, scores);

const takeFiles = async group => {
    // Known packers first, then the one that most people use
    for (const pack of group.packs.slice(0, 3)) {
        const tree = await json(`${SITE}/api/models/${pack.id}/tree/main`).catch(() => null);
        if (tree && group.takeFiles(pack, tree)) break;
    }
};

// Who takes the exam? Looked at twice as many as there are places, because some have the wrong files.
const PLACES = Number(option('plan', 0));
if (PLACES) {
    const candidates = share => [...new Set(plan(groups, Math.ceil(PLACES * share)).map(entry => entry.group))];
    await each(candidates(1.7).filter(group => !group.page), group => page(group), 'Pages for the exam');
    learned = rank(groups, scores);
    await each(candidates(1.4), takeFiles, 'Files for the exam');
    const list = plan(groups, PLACES, { withFiles: true }).map(({ group, class: gb, part, quant, why, seconds }) => ({
        repo: group.repo, quant, file: { ...examFile(group).parts[0], picturesGB: examFile(group).picturesGB || 0 }, parts: [part], class: gb, id: group.id, name: group.name, level: Number(group.level.toFixed(2)), how: group.how, parent: group.parent, billions: Number(group.billions.toFixed(2)), active: Number(activePart(group).toFixed(3)), public: group.public === null ? undefined : Number(group.public.toFixed(2)),
        likes: group.likes + (group.page?.likes || 0), downloads: group.all, ...(group.known && { known: 1 }), ...(group.uncensored && { uncensored: 1 }), ...(group.looks && { looks: 1 }), why, guess: { card: Math.round(seconds.card), processor: Math.round(seconds.processor) }
    }));
    save('plan.json', JSON.stringify(list, null, 1));
    say(`${list.length} models for the exam: ${[...new Set(list.map(entry => entry.why))].map(why => `${why} ${list.filter(entry => entry.why === why).length}`).join(', ')}`);
}

const leaders = choose(groups, FILES);
await each(leaders.filter(group => !group.files), takeFiles, 'Files');
await each(leaders.filter(group => group.files?.length), async group => {
    const file = group.files.find(entry => entry.quant === 'Q4_K_M') || group.files[0];
    const answer = await ask(`${SITE}/${group.repo}/resolve/main/${encodeURIComponent(file.path)}`, { headers: { Range: 'bytes=0-262143' } });
    Object.assign(group, memoryFromHeader(Buffer.from(await answer.arrayBuffer())));
}, 'Memory');
await each(leaders.slice(0, Math.round(FILES / 2)), async group => {
    const { discussions = [], count = 0 } = await json(`${SITE}/api/models/${group.id}/discussions?limit=50`);
    group.talk = { count, titles: discussions.filter(entry => !entry.isPullRequest).map(entry => entry.title).slice(0, 15) };
}, 'Discussions');

const { list, text, table, thrown } = report(groups, leaders, learned, { scanned: models.length, date: new Date().toISOString().slice(0, 10) });
save('models.json', JSON.stringify(list));
save('report.md', text);
save('review.tsv', table);
save('thrown-out.tsv', thrown);
say(`Done in ${Math.round((Date.now() - started) / 60000)} min: ${list.models.length} models in models.json`);
