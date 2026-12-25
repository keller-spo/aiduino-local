/*
 * AI.duino Local - One model takes the exam
 *
 * Licensed under the Apache License, Version 2.0
 *
 *   node scan/exam/run.mjs '{"repo":"KvcHub/Ki-Complete-1.5B","quant":"Q4_K_M","parts":["gaps"]}' results
 *
 * Uses Ollama, and the prompts and the clean-up of the extension. So it finds out what people
 * really get, and also whether the model runs at all. The marks are given by running the code.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { simulate, same } from './bench.mjs';
import { questions } from './gaps.mjs';
import { HARD_SKETCHES } from './hardgaps.mjs';
import { JOBS } from './jobs.mjs';
import { HARD } from './hard.mjs';
import { memoryFromInfo } from '../header.mjs';

const require = createRequire(import.meta.url);
const EXTENSION = '../../aiduino/extension/out/features/';
const hub = require(`${EXTENSION}localAi/hub.js`);
const { build } = require(`${EXTENSION}localAi/prompt.js`);
const { place } = require(`${EXTENSION}localAi/placeCode.js`);
const fim = require(`${EXTENSION}inlineCompletion/localFim.js`);

const OLLAMA = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const SITE = process.env.HUB_URL || 'https://huggingface.co';
const LIMIT = Number(process.env.EXAM_MINUTES || 75) * 60000;
const PASS_ROUND = 1;       // right answers in the first round that let a model go on
const started = Date.now();
const late = () => Date.now() - started > LIMIT;
const say = text => console.log(`${((Date.now() - started) / 1000).toFixed(0).padStart(5)} s  ${text}`);

/** Not with fetch: that gives up after five minutes without an answer, and big models need longer on these machines */
function ollama(route, body, minutes = 10) {
    return new Promise((resolve, reject) => {
        // The file stays on the disk and is only looked into. Otherwise a model takes its size twice in the memory.
        const data = body && JSON.stringify(body.options ? { ...body, options: { use_mmap: true, ...body.options } } : body);
        const call = http.request(`${OLLAMA}${route}`, { method: data ? 'POST' : 'GET', headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, answer => {
            const parts = [];
            answer.on('data', part => parts.push(part)).on('error', fail).on('end', () => {
                clearTimeout(clock);
                let result = {};
                try { result = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* no text */ }
                if (answer.statusCode >= 400) reject(new Error(result.error || `Ollama ${answer.statusCode}`)); else resolve(result);
            });
        });
        const fail = error => { clearTimeout(clock); reject(error); };
        const clock = setTimeout(() => call.destroy(new Error(`no answer in ${minutes} minutes`)), minutes * 60000);
        call.on('error', fail);
        call.end(data);
    });
}

/** Takes the model before out of the memory and off the disk. Both are small on these machines. */
async function clear(id) {
    await ollama('/api/generate', { model: id, keep_alive: 0 }, 1).catch(() => {});
    for (let i = 0; i < 30 && (await ollama('/api/ps').catch(() => ({}))).models?.length; i++) await new Promise(resolve => setTimeout(resolve, 1000));
    await fetch(`${OLLAMA}/api/delete`, { method: 'DELETE', body: JSON.stringify({ model: id }) }).catch(() => {});
}

function leftMemory() {
    try {
        const read = name => Number(fs.readFileSync('/proc/meminfo', 'utf8').match(new RegExp(`${name}:\\s+(\\d+)`))[1]) / 1024;
        return `${read('MemAvailable').toFixed(0)} MB left, ${(read('SwapTotal') - read('SwapFree')).toFixed(0)} MB on the disk`;
    } catch { return 'unknown'; }
}

// ===== Getting the model =====

async function files(repo) {
    for (let attempt = 1; ; attempt++) {
        const answer = await fetch(`${SITE}/api/models/${repo}/tree/main`, { signal: AbortSignal.timeout(60000) }).catch(error => ({ ok: false, status: 0, error }));
        if (answer.ok) return answer.json();
        if (attempt >= 6 || [401, 404].includes(answer.status)) throw new Error(`Hugging Face ${answer.status}`);
        await new Promise(resolve => setTimeout(resolve, answer.status === 429 ? 60000 : 5000 * attempt));
    }
}

function choose(tree, quant) {
    const list = tree.filter(file => file.type === 'file' && /\.gguf$/i.test(file.path) && !file.path.includes('/') && !/mmproj|imatrix|-of-\d{5}/i.test(file.path));
    const extra = tree.filter(file => /mmproj.*\.gguf$/i.test(file.path)).map(file => file.size).sort((a, b) => a - b)[0] || 0;
    const wanted = [quant, 'Q4_K_M', 'Q4_K_S', 'Q5_K_M', 'Q8_0', 'Q4_0', 'Q6_K', 'Q3_K_M', 'F16'].filter(Boolean);
    for (const name of wanted) {
        const file = list.find(entry => new RegExp(`(^|[-_.])${name}\\.gguf$`, 'i').test(entry.path)) || list.find(entry => new RegExp(name, 'i').test(entry.path));
        if (file) return { path: file.path, quant: name, sizeGB: file.size / 1e9, picturesGB: extra / 1e9, sha: file.lfs?.oid || null, bytes: file.size };
    }
    return list[0] ? { path: list[0].path, quant: '?', sizeGB: list[0].size / 1e9, picturesGB: extra / 1e9, sha: list[0].lfs?.oid || null, bytes: list[0].size } : null;
}

/** Straight from Hugging Face into Ollama. Its own download fails with some repositories. */
async function fetchDirect(repo, file, name) {
    const digest = `sha256:${file.sha}`;
    const there = await fetch(`${OLLAMA}/api/blobs/${digest}`, { method: 'HEAD' });
    if (there.status !== 200) {
        const source = await fetch(`${SITE}/${repo}/resolve/main/${file.path.split('/').map(encodeURIComponent).join('/')}`, { signal: AbortSignal.timeout(40 * 60000) });
        if (!source.ok) throw new Error(`Hugging Face ${source.status}`);
        const saved = await fetch(`${OLLAMA}/api/blobs/${digest}`, { method: 'POST', body: source.body, duplex: 'half', headers: { 'Content-Length': String(file.bytes) }, signal: AbortSignal.timeout(40 * 60000) });
        if (!saved.ok) throw new Error(`Ollama does not take the file: ${(await saved.text()).slice(0, 200)}`);
    }
    await ollama('/api/create', { model: name, files: { [file.path.split('/').pop()]: digest }, stream: false }, 20);
}

// ===== Part 1: gaps =====

// How models want to be told what stands before and after the gap. The words have to be in their word list.
const STYLES = [
    { name: 'qwen', words: ['<|fim_prefix|>', '<|fim_suffix|>', '<|fim_middle|>'], make: null },
    { name: 'starcoder', words: ['<fim_prefix>', '<fim_suffix>', '<fim_middle>'], make: ({ prefix, suffix }) => `<fim_prefix>${prefix}<fim_suffix>${suffix}<fim_middle>`, stop: ['<|endoftext|>', '<file_sep>', '<fim_prefix>', '<fim_pad>'] },
    { name: 'suffix first', words: ['<fim_prefix>', '<fim_suffix>', '<fim_middle>'], make: ({ prefix, suffix }) => `<fim_suffix>${suffix}<fim_prefix>${prefix}<fim_middle>`, stop: ['<|endoftext|>', '<file_sep>', '<fim_prefix>', '<fim_pad>'] },
    { name: 'deepseek', words: ['<｜fim▁begin｜>', '<｜fim▁hole｜>', '<｜fim▁end｜>'], make: ({ prefix, suffix }) => `<｜fim▁begin｜>${prefix}<｜fim▁hole｜>${suffix}<｜fim▁end｜>`, stop: ['<｜end▁of▁sentence｜>', '<｜fim▁begin｜>'] },
    { name: 'codellama', words: ['▁<PRE>', '▁<SUF>', '▁<MID>'], make: ({ prefix, suffix }) => ` <PRE> ${prefix} <SUF>${suffix} <MID>`, stop: ['<EOT>', '</s>'] },
    { name: 'codestral', words: ['[PREFIX]', '[SUFFIX]'], make: ({ prefix, suffix }) => `[SUFFIX]${suffix}[PREFIX]${prefix}`, stop: ['</s>', '[PREFIX]', '[SUFFIX]'] }
];

async function fill(model, style, question) {
    const { prefix, suffix } = fim.splitAtCursor(question.prefix + question.suffix, question.prefix.length);
    const block = fim.wantsBlock(prefix, suffix);
    const qwen = ['<|endoftext|>', '<|fim_pad|>', '<|fim_prefix|>', '<|fim_suffix|>', '<|fim_middle|>', '<|file_sep|>', '<|repo_name|>', '<|im_end|>'];
    const answer = await ollama('/api/generate', {
        model, raw: true, stream: false, keep_alive: '30m', prompt: style.make ? style.make({ prefix, suffix }) : fim.buildFimPrompt({ fileName: question.sketch, prefix, suffix }),
        options: { temperature: 0, num_predict: block ? 96 : 48, num_ctx: 4096, seed: 1, stop: style.stop || qwen }
    });
    return { raw: answer.response, text: fim.cleanCompletion(answer.response, { prefix, suffix, maxLines: 8 }), tokens: answer.eval_count || 0, ms: Math.round((answer.total_duration - (answer.load_duration || 0)) / 1e6), perSecond: answer.eval_count / answer.eval_duration * 1e9 };
}

async function gaps(model, words, report, everything) {
    const styles = STYLES.filter(style => style.words.every(word => words.has(word)));
    if (!styles.length) { report.gaps = { can: false }; say('Cannot fill gaps, the words for it are missing'); return; }
    const easy = questions(), hard = questions(HARD_SKETCHES).map(question => ({ ...question, hard: true })), all = [...easy, ...hard], originals = new Map();
    for (const question of all) if (!originals.has(question.sketch)) originals.set(question.sketch, (await simulate(question.whole, question.world)).events);
    const mark = async (style, question) => {
        const result = await fill(model, style, question);
        const run = result.text.trim() ? await simulate(question.prefix + result.text + question.suffix, question.world) : { built: false, events: [], problem: 'empty' };
        const right = run.built && !run.problem && same(originals.get(question.sketch), run.events);
        return { sketch: question.sketch, number: question.number, ...(question.hard && { hard: true }), wanted: question.answer, got: result.text.slice(0, 300), right, problem: right ? '' : run.problem || 'does something else', ms: result.ms, tokens: result.tokens, perSecond: result.perSecond };
    };
    let style = styles[0];
    if (styles.length > 1) {
        const marks = [];
        for (const one of styles) { let right = 0; for (const question of easy.filter((_, i) => i % 7 === 0)) right += (await mark(one, question)).right; marks.push(right); }
        style = styles[marks.indexOf(Math.max(...marks))];
    }
    const answers = [];
    // Some of every sketch first. Who gets hardly any of them right can stop there.
    const first = easy.filter((_, i) => i % 4 === 1), order = [...first, ...easy.filter(question => !first.includes(question)), ...hard];
    for (const [i, question] of order.entries()) {
        if (late() || (!everything && i === first.length && answers.filter(answer => answer.right).length < 3)) break;
        answers.push(await mark(style, question));
    }
    const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1] || 0;
    report.gaps = { can: true, style: style.name, words: style.words, asked: answers.filter(answer => !answer.hard).length, right: answers.filter(answer => !answer.hard && answer.right).length, hardAsked: answers.filter(answer => answer.hard).length, hardRight: answers.filter(answer => answer.hard && answer.right).length, builds: answers.filter(answer => answer.right || answer.problem === 'does something else').length,
        ms: middle(answers.map(answer => answer.ms)), perSecond: middle(answers.map(answer => answer.perSecond).filter(Number.isFinite)), answers };
    say(`Gaps: ${report.gaps.right} of ${report.gaps.asked} right, hard ones: ${report.gaps.hardRight} of ${report.gaps.hardAsked}, answer after ${report.gaps.ms} ms`);
}

// ===== Part 2: jobs =====

const blocks = text => [...text.replace(/<think>[\s\S]*?<\/think>/g, '').matchAll(/```[\w+-]*[^\n]*\n([\s\S]*?)(?:```|$)/g)].map(match => match[1]).filter(code => /[;{}]/.test(code));
const whole = code => /\bvoid\s+setup\s*\(/.test(code) && /\bvoid\s+loop\s*\(/.test(code);

/** The sketch that a user has after the answer */
export function result(text, sketch) {
    const list = blocks(text);
    const complete = list.filter(whole).pop();
    if (complete && !sketch) return complete;
    if (!list.length) return whole(text) ? text : null;
    if (!sketch) return whole(list.join('\n')) ? list.join('\n') : null;
    let code = sketch;
    for (const block of list) {
        const change = place(code, block, { start: 0, end: 0 });
        if (change.problem) continue;
        for (const edit of [...change.edits].sort((a, b) => b.start - a.start)) code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
    }
    return code === sketch ? null : code;
}

async function job(model, thinks, task, again = false) {
    const sketch = task.sketch ? { name: 'sketch.ino', text: task.sketch, line: 0, tabs: [], libraries: [], problems: [], selection: '', board: 'Arduino Uno' } : null;
    const messages = build({ messages: [{ role: 'user', content: task.ask }], sketch, context: 8192, sees: false }).map(({ role, content }) => ({ role, content }));
    const answer = await ollama('/api/chat', { model, messages, stream: false, keep_alive: '30m', ...(thinks && { think: false }), options: { temperature: again ? 0.2 : 0, seed: again ? 2 : 1, num_ctx: 8192, num_predict: task.hard ? 3000 : 1500 } }, 25);
    // Only the corrected function is fine too, the extension puts it into the sketch
    const text = answer.message?.content || '', code = result(text, task.sketch || blocks(task.ask)[0]);
    const run = code ? await simulate(code, task.world) : { built: false, events: [], problem: 'no code in the answer' };
    let right = false;
    try { right = run.built && !run.problem && task.check(run.events, code); } catch { /* wrong */ }
    return { name: task.name, hard: Boolean(task.hard), ...(again && { again }), right: Boolean(right), problem: right ? '' : run.problem || 'does something else', seconds: Math.round((answer.total_duration || 0) / 1e9), tokens: answer.eval_count || 0,
        perSecond: answer.eval_count / answer.eval_duration * 1e9, answer: text.slice(0, 6000) };
}

async function jobs(model, thinks, report, everything, parts) {
    const rounds = [...(parts.includes('jobs') ? [JOBS.slice(0, 4), JOBS.slice(4)] : []), ...(parts.includes('hard') || everything ? [HARD] : []),
        // The same model can be lucky once. The best ones do the jobs a second time.
        ...(parts.includes('again') ? [JOBS.map(task => ({ task, again: true }))] : [])];
    const answers = [], count = test => answers.filter(test).length;
    // After every answer, so that nothing is lost if the machine stops
    const tally = () => {
        const speeds = answers.map(answer => answer.perSecond).filter(Number.isFinite).sort((a, b) => a - b);
        report.jobs = { asked: count(answer => !answer.hard), right: count(answer => !answer.hard && answer.right), hardAsked: count(answer => answer.hard), hardRight: count(answer => answer.hard && answer.right), perSecond: speeds[speeds.length >> 1] || 0, answers };
        report.save?.();
    };
    for (const [i, round] of rounds.entries()) {
        for (const entry of round) {
            if (late()) break;
            const { task, again } = entry.task ? entry : { task: entry };
            const mark = await job(model, thinks, task, again).catch(error => ({ name: task.name, hard: Boolean(task.hard), right: false, problem: String(error.message || error).slice(0, 200) }));
            say(`${mark.right ? 'right' : 'wrong'}  ${mark.name}${mark.right ? '' : `: ${mark.problem}`}`);
            if (/no code/.test(mark.problem)) say(`   it said: ${mark.answer.replace(/\s+/g, ' ').slice(0, 180)} ... ${mark.answer.replace(/\s+/g, ' ').slice(-120)}`);
            answers.push(mark);
            tally();
        }
        if (!everything && !parts.includes('hard') && i === 0 && answers.filter(answer => answer.right).length < PASS_ROUND) break;
    }
    tally();
}

// ===== All =====

export async function exam(model, folder) {
    const report = { ...model, date: new Date().toISOString().slice(0, 10) };
    Object.defineProperty(report, 'save', { enumerable: false, value: () => {
        report.minutes = Math.round((Date.now() - started) / 6000) / 10;
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(path.join(folder, `${model.repo.replace(/[^\w.-]+/g, '_')}-${report.quant || 'none'}-${model.parts.join('+')}.json`), JSON.stringify(report, null, 1));
    } });
    try {
        const known = model.file && { path: model.file.path, quant: model.quant, sizeGB: model.file.bytes / 1e9, picturesGB: model.file.picturesGB || 0, sha: model.file.sha, bytes: model.file.bytes };
        const file = known || choose(await files(model.repo), model.quant);
        if (!file) throw new Error('no file that Ollama can use');
        if (model.only && file.quant !== model.quant) throw new Error(`no ${model.quant} file`);
        Object.assign(report, file);
        const id = 'candidate';
        say(`${model.repo} ${file.path}, ${file.sizeGB.toFixed(2)} GB`);
        await clear(id);
        for (let attempt = 1; ; attempt++) {
            try { await fetchDirect(model.repo, file, id); break; } catch (error) {
                if (attempt >= 4) throw new Error(`download: ${error.message} ${error.cause?.message || ''}`);
                say(`Download again: ${error.message} ${error.cause?.message || ''}`);
                await new Promise(resolve => setTimeout(resolve, 20000));
            }
        }
        say('Downloaded');
        const facts = await ollama('/api/show', { model: id, verbose: true });
        const info = facts.model_info || {}, kind = info['general.architecture'];
        Object.assign(report, { arch: kind, parameters: info['general.parameter_count'] || null, thinks: (facts.capabilities || []).includes('thinking'), sees: (facts.capabilities || []).includes('vision'),
            chats: !/^\s*\{\{-?\s*\.Prompt\s*-?\}\}\s*$/.test(facts.template || '') });
        const memory = memoryFromInfo(info);
        if (memory.perToken > 0) report.perToken = memory.perToken;
        const words = new Set(info['tokenizer.ggml.tokens'] || []);
        // Does it load? With the same size of memory as the questions, or it would be loaded twice.
        await ollama('/api/generate', { model: id, prompt: '', keep_alive: '30m', options: { num_ctx: model.parts.includes('gaps') ? 4096 : 8192 } }, 15);
        say(`Loaded, memory: ${leftMemory()}`);
        if (model.parts.includes('gaps')) await gaps(id, words, report, model.everything);
        if (model.parts.includes('jobs') || model.parts.includes('hard')) await jobs(id, report.thinks, report, model.everything, model.parts);
        const loaded = (await ollama('/api/ps')).models?.[0];
        if (loaded) report.memoryGB = loaded.size / 1e9;
    } catch (error) {
        report.error = String(error.message || error).slice(0, 300);
        say(`Not possible: ${report.error}`);
    }
    report.save();
    return report;
}

if (process.argv[1]?.endsWith('run.mjs')) {
    const report = await exam(JSON.parse(process.argv[2]), process.argv[3] || 'results');
    say(`Memory: ${leftMemory()}`); say(`Done: ${JSON.stringify({ gaps: report.gaps?.can && `${report.gaps.right}/${report.gaps.asked}`, hardGaps: report.gaps?.can && `${report.gaps.hardRight}/${report.gaps.hardAsked}`, jobs: report.jobs && `${report.jobs.right}/${report.jobs.asked}`, hard: report.jobs && `${report.jobs.hardRight}/${report.jobs.hardAsked}`, error: report.error })}`);
}
