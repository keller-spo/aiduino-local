/*
 * AI.duino Local - Who goes on to the second round?
 *
 * Licensed under the Apache License, Version 2.0
 *
 *   node scan/exam/pick.mjs folder-with-results plan2.json
 *
 * Chat: the best ten of every size get the hard jobs. Suggestions: the best eight of every size are
 * tried with less compression too, to see whether the bigger file is worth its memory.
 */

import fs from 'node:fs';
import { read } from './collect.mjs';

const BEST = 10, BEST_FILL = 8;

export function pick(reports) {
    const next = [], uncensored = 2;
    const take = (list, count, points, change) => {
        for (const gb of new Set(list.map(report => report.class))) {
            const here = list.filter(report => report.class === gb).sort((a, b) => points(b) - points(a) || b.level - a.level);
            const chosen = here.slice(0, count);
            // The same points as the last one: it would be unfair to leave it out
            for (const report of here.slice(count, count + 4)) if (points(report) === points(chosen[chosen.length - 1])) chosen.push(report);
            // And the best uncensored ones, for people who want only those
            chosen.push(...here.filter(report => report.uncensored && !chosen.includes(report)).slice(0, Math.max(0, uncensored - chosen.filter(report => report.uncensored).length)));
            next.push(...chosen.map(({ repo, class: size, id, name, level, how, parent, billions, likes, downloads, known, uncensored: free, looks, why }) => ({ repo, class: size, id, name, level, how, parent, billions, likes, downloads, known, uncensored: free, looks, why, ...change })));
        }
    };
    take(reports.filter(report => report.jobs?.right >= 3), BEST, report => report.jobs.right, { quant: 'Q4_K_M', parts: ['hard', 'again'] });
    take(reports.filter(report => report.gaps?.can && report.gaps.right >= 15), BEST_FILL, report => report.gaps.right + 2 * report.gaps.hardRight, { quant: 'Q8_0', parts: ['gaps'], only: true });
    // The same file as in the first round
    for (const entry of next) if (entry.parts[0] === 'hard') { const before = reports.find(report => report.repo === entry.repo && report.jobs); entry.quant = before.quant; if (before.file) entry.file = before.file; }
    return next;
}

if (process.argv[1]?.endsWith('pick.mjs')) {
    const next = pick(read(process.argv[2]));
    fs.writeFileSync(process.argv[3], JSON.stringify(next, null, 1));
    console.log(`${next.length} models in the second round`);
}
