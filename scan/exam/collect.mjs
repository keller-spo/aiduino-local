/*
 * AI.duino Local - Put the results of all machines together
 *
 * Licensed under the Apache License, Version 2.0
 *
 *   node scan/exam/collect.mjs folder-with-results output-folder
 */

import fs from 'node:fs';
import path from 'node:path';
import { JOBS } from './jobs.mjs';
import { HARD } from './hard.mjs';
import { STEPS, FILL_STEPS, BITS, LIMIT, ANSWER, stepOf, seconds } from './steps.mjs';

const find = folder => fs.existsSync(folder) ? fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? find(path.join(folder, entry.name)) : entry.name.endsWith('.json') ? [path.join(folder, entry.name)] : []) : [];

/** All results. The two rounds of a model become one entry. */
export function read(folder) {
    const all = new Map();
    for (const file of find(folder)) {
        let report;
        try { report = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
        if (!report?.repo || !report.date) continue;
        const key = `${report.repo} ${report.quant}`, before = all.get(key);
        if (!before) { all.set(key, report); continue; }
        const jobs = before.jobs && report.jobs ? join(before.jobs, report.jobs) : report.jobs || before.jobs;
        all.set(key, { ...before, ...report, error: before.error && report.error, minutes: (before.minutes || 0) + (report.minutes || 0), ...(jobs && { jobs }), ...((report.gaps || before.gaps) && { gaps: report.gaps || before.gaps }) });
    }
    return [...all.values()].map(report => ({ ...report, ...(!report.error && { error: undefined }) }));
}

function join(a, b) {
    const answers = [...a.answers, ...b.answers.filter(answer => !a.answers.some(other => other.name === answer.name && Boolean(other.again) === Boolean(answer.again)))], count = test => answers.filter(test).length;
    return { asked: count(one => !one.hard), right: count(one => !one.hard && one.right), hardAsked: count(one => one.hard), hardRight: count(one => one.hard && one.right), perSecond: a.perSecond || b.perSecond, answers };
}

const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1] || 0;
/** The hard ones count double */
export const points = {
    chat: ({ jobs }) => jobs ? Math.round((jobs.right / Math.max(jobs.asked, JOBS.length) * JOBS.length + 2 * jobs.hardRight) / (JOBS.length + 2 * HARD.length) * 100) : null,
    fill: ({ gaps }) => gaps?.can ? Math.round((gaps.right + 2 * gaps.hardRight) / (50 + 2 * 33) * 100) : null
};

const name = report => `${report.repo.split('/').pop().replace(/[-_.]?(i1[-_.])?gguf$/i, '')} ${report.quant || ''}`.trim();
const what = report => [report.known ? '' : 'unknown maker', report.uncensored ? 'uncensored' : '', report.likes === undefined ? '' : `${report.likes} likes`].filter(Boolean).join(', ');
const cell = text => String(text).replace(/\|/g, '/');
const fullSize = report => (report.sizeGB || 0) + (report.picturesGB || 0);

/** Seconds until a normal answer is finished. How much a model writes is measured, the speed of a card is calculated. */
export function waiting(report) {
    const words = middle((report.jobs?.answers || []).filter(answer => !answer.hard && answer.tokens > 20).map(answer => answer.tokens)) || ANSWER;
    return { words, ...seconds((report.sizeGB || 0) * (report.active || 1), words) };
}

/**
 * The order. The exam decides. If two models are so close that it can be luck, public tests may turn it
 * around, at most by four points. A model without public tests loses nothing.
 */
export function order(list, part) {
    const values = worth(list, part);
    return [...list].sort((a, b) => values.get(b) - values.get(a) || fullSize(a) - fullSize(b));
}

/** Points of the exam, moved a little by public tests */
function worth(list, part) {
    const own = new Map(list.map(entry => [entry, points[part](entry)]));
    const value = entry => {
        if (entry.public === undefined || entry.public === null) return own.get(entry);
        const near = list.filter(other => other.public !== undefined && other.public !== null && Math.abs(own.get(other) - own.get(entry)) <= 8).map(other => other.public);
        const usual = near.reduce((sum, one) => sum + one, 0) / near.length;
        return own.get(entry) + 4 * Math.tanh((entry.public - usual) / 0.5);
    };
    return new Map(list.map(entry => [entry, value(entry)]));
}

/** Of two models of the same size: how often did the estimate before the exam pick the better one? */
function guessed(list, score) {
    let right = 0, all = 0;
    for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
        const a = list[i], b = list[j];
        if (a.class !== b.class || a.level === undefined || b.level === undefined || a.level === b.level || Math.abs(score(a) - score(b)) < 8) continue;
        all++;
        if ((a.level - b.level) * (score(a) - score(b)) > 0) right++;
    }
    return all > 20 ? `Before the exam, the estimate picked the better one of two in ${Math.round(right / all * 100)}% of ${all} pairs (chance: 50%).` : '';
}

const isFill = report => report.parts?.includes('gaps') || Boolean(report.gaps);

export function report(reports) {
    const chat = order(reports.filter(entry => points.chat(entry) !== null), 'chat'), fill = order(reports.filter(entry => points.fill(entry) !== null), 'fill');
    const failed = reports.filter(entry => entry.error && !/^no Q\d/.test(entry.error) || entry.gaps?.can === false);
    const time = entry => { const { card, processor } = waiting(entry); return `${Math.max(1, Math.round(card))} s, ${Math.round(processor)} s`; };
    const chatRow = entry => `| ${points.chat(entry)} | ${cell(name(entry))} | ${fullSize(entry).toFixed(2)} GB | ${entry.jobs.right} of ${Math.max(entry.jobs.asked, JOBS.length)} | ${entry.jobs.hardAsked ? `${entry.jobs.hardRight} of ${HARD.length}` : '-'} | ${time(entry)} | ${what(entry)} |`;
    const chatHead = ['', '| Points | Model | Size | Jobs | Hard | Answer with and without a graphics card | About it |', '| --- | --- | --- | --- | --- | --- | --- |'];
    const text = [`# Exam, ${new Date().toISOString().slice(0, 10)}`, '', `${reports.length} models took part. The code of every answer was run on a simulated Arduino. Hard questions count double. Less than about 8 points between two models can be luck.`, ''];
    text.push('## Suggestions while you type', '', guessed(fill, points.fill), '');
    for (const step of FILL_STEPS) {
        const here = fill.filter(entry => stepOf(fullSize(entry), FILL_STEPS) === step);
        if (here.length) text.push(`### Files up to ${step} GB (${here.length} tested)`, '', '| Points | Model | Size | Easy | Hard | About it |', '| --- | --- | --- | --- | --- | --- |', ...here.slice(0, 20).map(entry => `| ${points.fill(entry)} | ${cell(name(entry))} | ${fullSize(entry).toFixed(2)} GB | ${entry.gaps.right} of 50 | ${entry.gaps.hardRight} of 33 | ${what(entry)} |`), '');
    }
    text.push('## Chat', '', guessed(chat, points.chat), '');
    for (const step of STEPS) {
        const here = chat.filter(entry => stepOf(fullSize(entry)) === step);
        if (here.length) text.push(`### Files up to ${step} GB (${here.length} tested)`, ...chatHead, ...here.slice(0, 15).map(chatRow), '');
    }
    const quick = chat.filter(entry => waiting(entry).processor <= LIMIT);
    if (quick.length) text.push('### Quick enough without a graphics card', ...chatHead, ...quick.slice(0, 15).map(chatRow), '');
    const levels = new Map();
    for (const entry of [...chat, ...fill]) { const key = `${entry.repo} ${isFill(entry) ? 'fill' : 'chat'}`; if (!levels.has(key)) levels.set(key, []); levels.get(key).push(entry); }
    const names = Object.keys(BITS), several = [...levels.values()].filter(list => list.length > 1);
    if (several.length) text.push('## What compression costs', '', 'Points of the same model, from strong to light compression.', '', `| Model | ${names.join(' | ')} |`, `| --- | ${names.map(() => '---').join(' | ')} |`,
        ...several.map(list => `| ${cell(name({ ...list[0], quant: '' }))} | ${names.map(quant => { const one = list.find(entry => entry.quant === quant); return one ? points[isFill(one) ? 'fill' : 'chat'](one) : ''; }).join(' | ')} |`), '');
    if (failed.length) text.push('## Did not work', '', ...failed.map(entry => `- ${name(entry)}: ${entry.error || 'cannot fill gaps'}`), '');
    text.push(`${Math.round(reports.reduce((sum, entry) => sum + (entry.minutes || 0), 0) / 60)} hours of work for all machines together, without a graphics card. A normal PC with one is a lot faster.`, '');
    return text.join('\n');
}

/** What Setup and the extension need to find the best model for a PC. Best first, chat and suggestions separately. */
export function ranking(reports) {
    const entries = part => {
        const list = reports.filter(entry => points[part](entry) !== null && !entry.error), values = worth(list, part);
        return order(list, part).map(entry => row(entry, part, values.get(entry)));
    };
    const row = (entry, part, value) => {
        const { words } = waiting(entry);
        return {
            repo: entry.repo, name: entry.name, original: entry.id, quant: entry.quant, file: { path: entry.path, bytes: entry.bytes, sha: entry.sha }, sizeGB: Number((entry.sizeGB || 0).toFixed(3)), ...(entry.picturesGB && { picturesGB: Number(entry.picturesGB.toFixed(3)) }),
            points: points[part](entry), value: Number(value.toFixed(1)), ...(part === 'chat' && { answer: words, hard: entry.jobs.hardAsked ? entry.jobs.hardRight : undefined }), ...(part === 'fill' && { style: entry.gaps.style }),
            active: entry.active, perToken: entry.perToken, public: entry.public, billions: entry.billions, arch: entry.arch, known: entry.known, uncensored: entry.uncensored, looks: entry.looks || (entry.picturesGB ? 1 : undefined), thinks: entry.thinks || undefined, likes: entry.likes, parent: entry.parent || undefined
        };
    };
    return { version: 1, date: new Date().toISOString().slice(0, 10), limit: LIMIT, chat: entries('chat'), suggestions: entries('fill') };
}

if (process.argv[1]?.endsWith('collect.mjs')) {
    const [from, to] = process.argv.slice(2);
    const reports = read(from), text = report(reports);
    fs.mkdirSync(to, { recursive: true });
    fs.writeFileSync(path.join(to, 'exam.md'), text);
    fs.writeFileSync(path.join(to, 'exam.json'), JSON.stringify(reports));
    fs.writeFileSync(path.join(to, 'ranking.json'), JSON.stringify(ranking(reports)));
    console.log(text);
}
