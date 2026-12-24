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

export function report(reports) {
    const list = part => reports.filter(entry => points[part](entry) !== null).sort((a, b) => points[part](b) - points[part](a) || a.sizeGB - b.sizeGB);
    const classes = entries => [...new Set(entries.map(entry => entry.class || 0))].sort((a, b) => a - b);
    const title = gb => gb ? `### ${gb} GB` : '### All';
    const chat = list('chat'), fill = list('fill');
    const failed = reports.filter(entry => entry.error || entry.gaps?.can === false);
    const text = [`# Exam, ${new Date().toISOString().slice(0, 10)}`, '', `${reports.length} models took part. The code of every answer was run on a simulated Arduino. Hard questions count double.`, ''];
    text.push('## Suggestions while you type', '', guessed(fill, points.fill), '');
    for (const gb of classes(fill)) text.push(title(gb), '', '| Points | Model | Size | Easy | Hard | Answer after | About it |', '| --- | --- | --- | --- | --- | --- | --- |',
        ...fill.filter(entry => (entry.class || 0) === gb).slice(0, 15).map(entry => `| ${points.fill(entry)} | ${cell(name(entry))} | ${entry.sizeGB.toFixed(2)} GB | ${entry.gaps.right} of 50 | ${entry.gaps.hardRight} of 33 | ${(entry.gaps.ms / 1000).toFixed(1)} s | ${what(entry)} |`), '');
    text.push('## Chat', '', guessed(chat, points.chat), '');
    for (const gb of classes(chat)) text.push(title(gb), '', '| Points | Model | Size | Jobs | Hard | One answer | About it |', '| --- | --- | --- | --- | --- | --- | --- |',
        ...chat.filter(entry => (entry.class || 0) === gb).slice(0, 15).map(entry => `| ${points.chat(entry)} | ${cell(name(entry))} | ${entry.sizeGB.toFixed(2)} GB | ${entry.jobs.right} of ${Math.max(entry.jobs.asked, JOBS.length)} | ${entry.jobs.hardAsked ? `${entry.jobs.hardRight} of ${HARD.length}` : '-'} | ${middle(entry.jobs.answers.map(answer => answer.seconds || 0))} s | ${what(entry)} |`), '');
    if (failed.length) text.push('## Did not work', '', ...failed.map(entry => `- ${name(entry)}: ${entry.error || 'cannot fill gaps'}`), '');
    const time = reports.reduce((sum, entry) => sum + (entry.minutes || 0), 0);
    text.push(`${Math.round(time / 60)} hours of work for all machines together, without a graphics card. A normal PC with one is a lot faster.`, '');
    return text.join('\n');
}

if (process.argv[1]?.endsWith('collect.mjs')) {
    const [from, to] = process.argv.slice(2);
    const reports = read(from), text = report(reports);
    fs.mkdirSync(to, { recursive: true });
    fs.writeFileSync(path.join(to, 'exam.md'), text);
    fs.writeFileSync(path.join(to, 'exam.json'), JSON.stringify(reports));
    // Small: only what the ranking needs
    fs.writeFileSync(path.join(to, 'marks.json'), JSON.stringify(reports.map(entry => ({
        repo: entry.repo, id: entry.id, quant: entry.quant, path: entry.path, sizeGB: Number((entry.sizeGB || 0).toFixed(3)), picturesGB: entry.picturesGB || undefined, class: entry.class, known: entry.known, uncensored: entry.uncensored, looks: entry.looks, arch: entry.arch, thinks: entry.thinks || undefined, error: entry.error,
        chat: points.chat(entry) ?? undefined, fill: points.fill(entry) ?? undefined, style: entry.gaps?.style, level: entry.level,
        tokens: entry.jobs ? middle(entry.jobs.answers.map(answer => answer.tokens || 0)) : undefined, perSecond: Number((entry.jobs?.perSecond || entry.gaps?.perSecond || 0).toFixed(1)), ms: entry.gaps?.ms
    })), null, 0));
    console.log(text);
}
