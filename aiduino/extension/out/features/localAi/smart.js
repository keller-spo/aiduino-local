/*
 * AI.duino Local - How smart is a model?
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Hugging Face collects test scores of open models. Nearly all of them are published by the
 * makers themselves and not checked by anybody, and every test has its own scale. So a score
 * is never used as it is:
 *
 *   1. All tests are put on one scale. Models that took part in several tests connect them,
 *      like players who have met in several tournaments.
 *   2. Each model starts at what its size (or the model it was made from) lets expect, and the
 *      scores move it from there. Several tests that agree move it far, a single claim less.
 *   3. A claim of an account that few people follow counts less, and tricks such as voting
 *      over many tries do not count at all.
 *
 * Plain functions without Node or VS Code, because the setup window loads this file too.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.smart = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // What counts for a sketch: finding and fixing mistakes in code most, then thinking and knowledge
    const TESTS = [
        { id: 'SWE-bench/SWE-bench_Verified', weight: 1, name: 'fixing bugs', code: true },
        { id: 'ScaleAI/SWE-bench_Pro', weight: 1, name: 'fixing hard bugs', code: true },
        { id: 'harborframework/terminal-bench-2.1', weight: 0.8, name: 'working on its own', code: true },
        { id: 'harborframework/terminal-bench-2.0', weight: 0.6, name: 'working on its own', code: true },
        { id: 'Idavidrein/gpqa', weight: 0.7, name: 'science questions' },
        { id: 'TIGER-Lab/MMLU-Pro', weight: 0.7, name: 'knowledge' }
    ];
    // Help that a model does not have on a normal PC
    const TRICKS = /majority|\bmaj@|\bvot(e|ing)|best[- ]of|ensemble|self-?consistency|test-time|with tools/i;
    const NOISE = 0.3;          // two people who run the same test do not get the same result
    const MAX_PULL = 2;         // the further a claim is from what the size lets expect, the less it counts
    const POINTS = 26;          // points of hub.js for one step on the common scale
    const MIDDLE = 58;
    const ROUNDS = 40;
    const FEWEST = 8;           // a test with fewer models says too little

    const AGE = { slope: -0.045, base: 0.45 };      // steps for a month of age, until it is learned from the data

    const key = id => String(id || '').toLowerCase();
    const logit = value => { const share = Math.min(0.985, Math.max(0.015, value / 100)); return Math.log(share / (1 - share)); };
    const median = list => { const sorted = [...list].sort((a, b) => a - b), half = sorted.length >> 1; return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2; };

    /** 1 for makers with a name to lose, less for accounts that nobody knows */
    function trust(author) {
        const followers = author?.followerCount || 0;
        return Math.min(1, Math.max(0.3, 0.3 + 0.7 * Math.log10(Math.max(1, followers / 100)) / 2));
    }

    /** Straight line through points {x, y, w}, pulled to a usual one while there are few */
    function line(points, usual, pull) {
        let w = 0, x = 0, y = 0;
        for (const point of points) { w += point.w; x += point.w * point.x; y += point.w * point.y; }
        if (!w) return usual;
        x /= w; y /= w;
        let xx = pull, xy = pull * usual.slope;
        for (const point of points) { xx += point.w * (point.x - x) ** 2; xy += point.w * (point.x - x) * (point.y - y); }
        const slope = xy / xx;
        return { slope, base: y - slope * x };
    }

    /**
     * @param {Object} answers - {id of the test: list from Hugging Face}
     * @param {Function} sizeOf - (modelId, parameters or null) => size in billions or null
     * @param {Object[]} all - Tests to use, see TESTS
     * @returns {Object|null} See the functions below, null if there is too little to go by
     */
    function learn(answers, sizeOf, all = TESTS) {
        const models = new Map(), tests = [];
        for (const test of all) {
            const list = Array.isArray(answers[test.id]) ? answers[test.id] : [];
            const own = new Map();
            for (const entry of list) {
                if (!entry?.modelId || !Number.isFinite(entry.value) || entry.lower_is_better || TRICKS.test(entry.notes || '')) continue;
                const id = key(entry.modelId);
                if (!own.has(id)) own.set(id, []);
                own.get(id).push(entry.value <= 1 && list.every(other => !(other.value > 1)) ? entry.value * 100 : entry.value);
                const model = models.get(id) || { id, name: entry.modelId, scores: [], trust: entry.verified ? 1 : trust(entry.author) };
                if (model.size == null) {
                    // Some files name a wrong number of parameters
                    const size = sizeOf(entry.modelId, entry.num_parameters > 5e7 ? entry.num_parameters / 1e9 : null);
                    model.size = size && size > 0.05 ? Math.log2(size) : null;
                }
                models.set(id, model);
            }
            if (own.size < FEWEST) continue;
            tests.push({ ...test, slope: 1, base: 0, spread: 0.5 });
            for (const [id, values] of own) models.get(id).scores.push({ test: test.id, value: median(values), y: logit(median(values)) });
        }
        if (!tests.length) return null;
        const list = [...models.values()].filter(model => model.scores.length);
        const byId = new Map(tests.map(test => [test.id, test]));

        let size = { slope: 0.35, base: -1.6 };
        const expect = model => model.size === null ? 0 : size.base + size.slope * model.size;
        for (const model of list) model.level = expect(model);
        for (let round = 0; round < ROUNDS; round++) {
            for (const test of tests) {
                const points = [];
                for (const model of list) {
                    const score = model.scores.find(entry => entry.test === test.id);
                    if (score) points.push({ x: model.level, y: score.y, w: model.trust, model });
                }
                const fit = line(points, { slope: 0.9, base: 0 }, 2);
                test.slope = Math.max(0.3, fit.slope);
                test.base = fit.base;
                const misses = points.map(point => Math.abs(point.y - test.base - test.slope * point.x));
                test.spread = Math.max(0.25, 1.48 * median(misses));
            }
            for (const model of list) {
                // What the size lets expect counts like one test that is not very exact
                const start = expect(model);
                let sum = start / 0.6, weight = 1 / 0.6;
                for (const score of model.scores) {
                    const test = byId.get(score.test);
                    const width = test.spread / test.slope;
                    const says = (score.y - test.base) / test.slope;
                    const share = test.weight * model.trust / (width * width + NOISE);
                    // A tiny model that beats the giants is more often trained for the test than a wonder
                    const surprise = Math.abs(says - start) / Math.sqrt(width * width + NOISE);
                    const part = share * Math.min(1, MAX_PULL / Math.max(surprise, 1e-6));
                    sum += part * says; weight += part;
                }
                model.level = sum / weight;
                model.sure = weight - 1 / 0.6;
            }
            // Keep the scale in place: middle 0, width 1
            const middle = list.reduce((all, model) => all + model.level, 0) / list.length;
            const width = Math.sqrt(list.reduce((all, model) => all + (model.level - middle) ** 2, 0) / list.length) || 1;
            for (const model of list) model.level = (model.level - middle) / width;
            size = line(list.filter(model => model.size !== null).map(model => ({ x: model.size, y: model.level, w: model.trust })), { slope: 0.35, base: -1.6 }, 4);
        }
        const authors = new Map();
        for (const test of tests) for (const entry of answers[test.id]) if (entry?.author?.name) authors.set(key(entry.author.name), entry.author.followerCount || 0);
        return { models, tests: byId, size, age: AGE, authors, count: list.length };
    }

    /** Newer models are smarter at the same size. How much, is learned from models with known age. */
    function learnAge(know, points) {
        const { slope, base } = line(points.map(({ size, months, level }) => ({ x: months, y: level - know.size.base - know.size.slope * size, w: 1 })), AGE, 300);
        know.age = { slope: Math.min(-0.01, slope), base: slope > -0.01 ? AGE.base : base };
    }

    /** For models without any score */
    const estimate = (know, size, months) => know.size.base + know.size.slope * size + know.age.base + know.age.slope * Math.min(40, months);

    /** Level on the common scale as points of hub.js */
    const points = level => MIDDLE + POINTS * level;

    /** Without any scores */
    const GUESS = { size: { slope: 0.34, base: -1.29 }, age: AGE };

    return { TESTS, GUESS, learn, learnAge, estimate, points, trust, key };
});
