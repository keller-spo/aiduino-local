/** Is the exam fair? Right solutions have to pass, wrong ones must not. */
import test from 'node:test';
import assert from 'node:assert';
import { simulate, same } from './bench.mjs';
import { SKETCHES, questions } from './gaps.mjs';
import { HARD_SKETCHES } from './hardgaps.mjs';
import { JOBS } from './jobs.mjs';
import { HARD } from './hard.mjs';

test('jobs: my solution passes, the wrong one does not', async () => {
    for (const job of [...JOBS, ...HARD]) {
        const right = await simulate(job.mine, job.world);
        assert.equal(right.problem, '', job.name);
        assert.ok(job.check(right.events, job.mine), `${job.name}: a right solution is refused\n${right.events.filter(event => event.kind !== 'M').slice(0, 40).map(event => JSON.stringify(event)).join('\n')}`);
        const wrong = await simulate(job.wrong, job.world);
        assert.ok(!job.check(wrong.events, job.wrong), `${job.name}: a wrong solution passes`);
    }
});

test('gaps: every sketch runs, and every gap matters', async () => {
    const originals = new Map();
    for (const sketch of [...SKETCHES, ...HARD_SKETCHES]) {
        const result = await simulate(sketch.code.replace(/⟦|⟧/g, ''), sketch.world);
        assert.ok(result.built && !result.problem && result.events.length > 4, `${sketch.name} ${result.problem}`);
        originals.set(sketch.name, result.events);
    }
    for (const question of [...questions(), ...questions(HARD_SKETCHES)]) {
        const empty = await simulate(question.prefix + question.suffix, question.world);
        assert.ok(!(empty.built && !empty.problem && same(originals.get(question.sketch), empty.events)), `${question.sketch} ${question.number}`);
    }
});

test('gaps: the same in other words is right too', async () => {
    const all = questions(), find = (sketch, number) => all.find(entry => entry.sketch === sketch && entry.number === number);
    for (const [sketch, number, text, right] of [['door_counter.ino', 4, 'openings += 1;', true], ['door_counter.ino', 4, 'openings = openings + 1;', true], ['door_counter.ino', 4, 'openings--;', false],
        ['bits.ino', 3, '(value >> i) & 1);', true], ['bits.ino', 3, 'bitRead(value, 7 - i));', false], ['chaser.ino', 1, 'sizeof(byte);', true]]) {
        const question = find(sketch, number);
        const [original, other] = await Promise.all([simulate(question.whole, question.world), simulate(question.prefix + text + question.suffix, question.world)]);
        assert.equal(other.built && same(original.events, other.events), right, `${sketch}: ${text}`);
    }
});
