/*
 * AI.duino Local - One machine examines its share of the models
 *
 * Licensed under the Apache License, Version 2.0
 *
 *   node scan/exam/shard.mjs plan.json 3 100 results small      machine 3 of 100, the small models of its share
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// About so many minutes for one model on a machine without a graphics card
const MINUTES = {
    jobs: { 0.7: 4, 1.4: 4, 2.4: 5, 3.2: 8, 4.2: 9, 5: 10, 6: 12, 7: 14, 8.5: 17, 10: 15, 12.5: 14 }, hard: { 0.7: 3, 1.4: 6, 2.4: 5, 3.2: 8, 4.2: 9, 5: 10, 6: 12, 7: 14, 8.5: 18, 10: 15, 12.5: 14 },
    gaps: { 0.7: 3, 1.45: 4, 2.5: 6 }
};
export const minutes = model => model.parts.reduce((sum, part) => sum + (MINUTES[part === 'again' ? 'jobs' : part]?.[model.class] || 12), 0);

/** The longest ones first, always to the machine that has the least to do */
export function deal(plan, count) {
    const shares = Array.from({ length: count }, () => ({ time: 0, models: [] }));
    for (const model of [...plan].sort((a, b) => minutes(b) - minutes(a))) {
        const share = shares.reduce((least, one) => one.time < least.time ? one : least);
        share.models.push(model);
        share.time += minutes(model) + 1;
    }
    return shares;
}

if (process.argv[1]?.endsWith('shard.mjs')) {
    const [file, number, count, out, which] = process.argv.slice(2);
    // The big ones come last and in a step of their own: if one is too much for the machine, the others are safe
    const size = model => (model.file?.bytes || (model.billions || 1) * 0.6e9) / 1e9, big = model => size(model) > 6.8;
    const models = deal(JSON.parse(fs.readFileSync(file, 'utf8')), Number(count))[Number(number)].models.filter(model => !which || big(model) === (which === 'big')).sort((a, b) => size(a) - size(b));
    const time = models.reduce((sum, model) => sum + minutes(model) + 1, 0);
    const watch = spawn('bash', ['-c', `while sleep 15; do free -m | awk 'NR==2{a=$7} NR==3{s=$3} END{if (a < 1500) print "      memory: " a " MB left, " s " MB on the disk"}'; done`], { stdio: 'inherit' });
    const started = Date.now(), run = path.join(path.dirname(fileURLToPath(import.meta.url)), 'run.mjs');
    console.log(`${models.length} models, about ${time} minutes`);
    fs.mkdirSync(out, { recursive: true });
    for (const model of models) {
        if (Date.now() - started > 300 * 60000) { console.log(`No time left for ${model.repo}`); continue; }
        console.log(`\n===== ${model.repo} ${model.quant} ${model.why}`);
        const alive = await fetch('http://127.0.0.1:11434/api/version', { signal: AbortSignal.timeout(10000) }).then(answer => answer.ok, () => false);
        if (!alive) try { execSync('sudo systemctl restart ollama; sleep 6', { stdio: 'inherit' }); } catch { /* the model says that it was not possible */ }
        spawnSync(process.execPath, [run, JSON.stringify(model), out], { stdio: 'inherit', env: { ...process.env, EXAM_MINUTES: String(Math.min(60, minutes(model) * 2 + 4)) }, timeout: (minutes(model) * 2 + 40) * 60000 });
    }
    watch.kill();
}
