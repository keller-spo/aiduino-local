/*
 * AI.duino Local - Who goes on to the second round?
 *
 * Licensed under the Apache License, Version 2.0
 *
 *   node scan/exam/pick.mjs folder-with-results plan2.json plan.json
 *
 * 1. The best chat models of every size get the hard jobs, and do the others a second time, because
 *    one good result can be luck.
 * 2. Is a bigger model with more compression smarter than a smaller one with less? The very best ones
 *    of every size take the exam with other compressions too. All of them compete in the same list.
 * 3. The best suggestion models try it with less compression.
 * 4. Who is missing, because a machine stopped or the download did not work, gets another chance.
 */

import fs from 'node:fs';
import { read, points } from './collect.mjs';
import { STEPS, BITS, LIMIT, seconds } from './steps.mjs';

const BEST = 10, BEST_FILL = 10, SQUEEZED = 3, UNCENSORED = 2;
const SMALL = 7;        // billions. Smaller ones lose too much below four bits, one of each size shows how much.
const KEEP = ['repo', 'id', 'name', 'class', 'level', 'public', 'how', 'parent', 'billions', 'active', 'likes', 'downloads', 'known', 'uncensored', 'looks', 'why', 'guess'];
const entry = (report, more) => ({ ...Object.fromEntries(KEEP.filter(name => report[name] !== undefined).map(name => [name, report[name]])), ...more });

/** The best of every group, all with the same points as the last one, and enough uncensored ones */
function best(list, group, count, score) {
    const chosen = [];
    for (const value of new Set(list.map(group))) {
        const here = list.filter(report => group(report) === value).sort((a, b) => score(b) - score(a) || (b.level ?? 0) - (a.level ?? 0)), part = here.slice(0, count);
        for (const report of here.slice(count, count + 4)) if (score(report) === score(part[part.length - 1])) part.push(report);
        part.push(...here.filter(report => report.uncensored && !part.includes(report)).slice(0, Math.max(0, UNCENSORED - part.filter(report => report.uncensored).length)));
        chosen.push(...part);
    }
    return [...new Set(chosen)];
}

export function pick(reports) {
    const next = [];
    const chat = reports.filter(report => report.jobs?.right >= 3), right = report => report.jobs.right;
    const without = report => /without a graphics card/.test(report.why || '') || report.guess?.processor <= LIMIT * 1.2 && report.billions >= 2.8;
    const finalists = [...new Set([...best(chat, report => report.class, BEST, right), ...best(chat.filter(without), () => 'processor', BEST, right)])];
    for (const report of finalists) next.push(entry(report, { quant: report.quant, file: report.file, parts: ['hard', 'again'] }));

    for (const step of STEPS) {
        const here = finalists.filter(report => report.class === step).sort((a, b) => right(b) - right(a) || (b.level ?? 0) - (a.level ?? 0)).slice(0, SQUEEZED);
        for (const [place, report] of here.entries()) for (const [quant, bits] of Object.entries(BITS)) {
            if (quant === report.quant || quant === 'Q4_K_M') continue;
            const size = report.billions * bits, whole = place === 0;       // the best one with every compression
            if (size > STEPS[STEPS.length - 1] || seconds(size * (report.active || 1)).card > LIMIT * 1.2) continue;
            if (!whole && (quant === 'Q5_K_M' || (quant === 'Q3_K_M' && report.billions < SMALL) || (quant === 'Q8_0' && report.billions > SMALL))) continue;
            next.push(entry(report, { quant, parts: ['jobs', 'hard'], only: true, why: `compression, ${report.why}` }));
        }
    }
    const fill = reports.filter(report => report.gaps?.can && report.gaps.right >= 15 && report.quant !== 'Q8_0');
    for (const report of best(fill, report => report.class, BEST_FILL, points.fill)) next.push(entry(report, { quant: 'Q8_0', parts: ['gaps'], only: true, why: `compression, ${report.why}` }));
    return next;
}

if (process.argv[1]?.endsWith('pick.mjs')) {
    const reports = read(process.argv[2]), next = pick(reports);
    if (process.argv[4]) {
        const key = one => `${one.repo} ${one.quant}`, there = new Map(reports.map(report => [key(report), report]));
        const lost = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')).filter(model => { const report = there.get(key(model)); return !report || report.error && /download|fetch|timeout|terminated|socket/i.test(report.error); });
        for (const model of lost) next.push({ ...model, parts: model.parts.includes('gaps') ? ['gaps'] : ['jobs', 'hard'] });
        console.log(`${lost.length} are missing and get another chance`);
    }
    fs.writeFileSync(process.argv[3], JSON.stringify(next, null, 1));
    console.log(`${next.length} in the second round: ${next.filter(one => one.parts.includes('again')).length} chat models, ${next.filter(one => one.parts.includes('jobs')).length} times another compression, ${next.filter(one => one.parts.includes('gaps')).length} suggestion models`);
}
