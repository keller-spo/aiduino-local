const { test } = require('node:test');
const assert = require('node:assert/strict');
const ranking = require('../out/features/localAi/ranking');
const fim = require('../out/features/inlineCompletion/localFim');

const entry = (repo, sizeGB, value, more = {}) => ({ repo: `${repo}-GGUF`, name: repo.split('/')[1], original: repo, quant: 'Q4_K_M', file: { path: `${repo.split('/')[1]}-Q4_K_M.gguf`, bytes: sizeGB * 1e9, sha: 'ab' }, sizeGB, points: Math.round(value), value, active: 1, perToken: 100, answer: 300, ...more });
const LIST = {
    version: 1, date: '2026-12-25',
    chat: [entry('gem/Clever-9B', 5.6, 80), entry('Known/Solid-9B', 5.7, 74, { known: true }), entry('free/Open-9B', 5.6, 73, { uncensored: true }), entry('wordy/Talker-9B', 5.5, 90, { answer: 1200 }),
        entry('mix/Sparse-14B', 9, 70, { active: 0.12 }), entry('Known/Quick-4B', 2.5, 55, { known: true, picturesGB: 0.6 }), entry('Known/Coder-3B', 2.1, 42, { known: true }), entry('tiny/Lost-1B', 0.8, 12)],
    suggestions: [entry('Known/Coder-7B', 4.7, 79, { known: true, style: 'qwen' }), entry('Known/Coder-3B', 2.1, 76, { known: true, style: 'qwen' }), entry('gem/Fill-1.5B', 1, 73, { style: 'starcoder' }), entry('Known/Coder-1.5B', 1.1, 62, { known: true, style: 'qwen' }), entry('Known/Coder-0.5B', 0.5, 25, { known: true, style: 'qwen' })]
};
const pc = (ramGB, vramGB, name = 'GeForce RTX') => ({ ramGB, cores: 6, diskGB: 300, gpus: vramGB ? [{ name, vramGB, usable: true }] : [] });
const names = found => [found.picks.map(model => `${model.name}:${model.role}`), found.helper?.name];

test('ranking: most points that fit and are quick enough, with a small one beside it', () => {
    const found = ranking.match(LIST, pc(32, 12));
    assert.deepEqual(names(found), [['Clever-9B:smartest', 'Solid-9B:known', 'Sparse-14B:quick'], 'Coder-3B']);
    assert.ok(!found.picks.some(model => model.name === 'Talker-9B'), 'the one that writes for 37 seconds');
    assert.equal(found.picks[0].id, 'hf.co/gem/Clever-9B-GGUF:Clever-9B-Q4_K_M.gguf');
    // Even with much room: the best of all for suggestions would answer later for almost nothing
    assert.equal(ranking.match(LIST, pc(64, 24)).helper.name, 'Coder-3B');
    assert.equal(ranking.match(LIST, pc(32, 10)).helper.name, 'Fill-1.5B');
    // Less room: a smaller chat model
    assert.equal(ranking.match(LIST, pc(16, 6)).picks[0].name, 'Quick-4B');
});

test('ranking: filters', () => {
    assert.ok(ranking.match(LIST, pc(32, 12), { known: true }).picks.every(model => model.mainstream));
    assert.deepEqual(ranking.match(LIST, pc(32, 12), { uncensored: true }).picks.map(model => model.name), ['Open-9B']);
    assert.deepEqual(ranking.match(LIST, pc(32, 12), { pictures: true }).picks.map(model => model.name), ['Quick-4B']);
    assert.equal(ranking.match(LIST, pc(32, 12), { helper: false }).helper, null);
});

test('ranking: PCs without a card, too weak ones and Radeon cards', () => {
    // Only a part of a mixed model works at a time, so it is quick enough without a card
    assert.deepEqual(ranking.match(LIST, pc(32, 0)).picks.map(model => model.name), ['Sparse-14B']);
    const weak = ranking.match(LIST, pc(12, 0));
    assert.deepEqual([weak.picks.length, weak.helper.name, weak.why], [0, 'Fill-1.5B', 'weak']);
    assert.deepEqual(names(ranking.match(LIST, pc(4, 0))), [[], undefined]);
    // One model at a time: no second one
    assert.equal(ranking.match(LIST, pc(32, 12, 'Radeon RX 7800 XT')).helper, null);
});

test('ranking: a deleted file makes room for the next one, no connection is no problem', async () => {
    const tree = repo => { const one = [...LIST.chat, ...LIST.suggestions].find(model => model.repo === repo); return [{ type: 'file', path: one.file.path, size: one.file.bytes, lfs: { oid: 'cd' } }]; };
    const get = gone => async url => {
        if (url === ranking.ADDRESS) return LIST;
        const repo = url.match(/models\/(.+)\/tree/)?.[1];
        if (!repo) throw new Error('timeout');
        if (repo === gone) throw new Error('This model does not exist or is not public.');
        return tree(repo);
    };
    const all = await ranking.recommend(pc(32, 12), get());
    assert.equal(all.picks[0].name, 'Clever-9B');
    assert.equal(all.picks[0].parts[0].sha, 'cd');
    assert.deepEqual([all.exam.date, all.exam.tested, all.offline], ['2026-12-25', 12, null]);
    assert.equal((await ranking.recommend(pc(32, 12), get('gem/Clever-9B-GGUF'))).picks[0].name, 'Solid-9B');
    const off = await ranking.recommend(pc(32, 12), async () => { throw new Error('No connection'); }, {}, LIST);
    assert.deepEqual([off.picks[0].name, off.offline], ['Clever-9B', 'No connection']);
    // An old list on the web does not replace the newer one of this version
    assert.equal((await ranking.load(async () => ({ ...LIST, date: '2026-01-01' }), LIST)).date, '2026-12-25');
    assert.equal(await ranking.load(async () => ({ version: 7 }), { version: 1, date: '', chat: [], suggestions: [] }), null);
});

test('suggestions: every family gets the code in its own way', () => {
    const run = { fileName: 'a.ino', prefix: 'int x = ', suffix: ';\n', extra: [{ name: 'b.h', text: 'int y;' }] };
    const made = Object.fromEntries(fim.STYLES.map(style => [style.name, style.make(run)]));
    assert.match(made.qwen, /<\|fim_prefix\|>int x = <\|fim_suffix\|>;\n<\|fim_middle\|>$/);
    assert.equal(made.starcoder, '<fim_prefix>// b.h\nint y;\n\nint x = <fim_suffix>;\n<fim_middle>');
    assert.match(made['suffix first'], /^<fim_suffix>;\n<fim_prefix>/);
    assert.equal(fim.canComplete('gem/new'), false);
    fim.learnStyles([['Gem/New', 'starcoder'], ['x', 'unknown']]);
    assert.deepEqual([fim.canComplete('gem/new'), fim.canComplete('x')], [true, false]);
    for (const raw of ['5<fim_pad>', '5<file_sep>x', '5<｜fim▁end｜>', '5 <EOT>', '5</s>', '5[PREFIX]']) assert.equal(fim.cleanCompletion(raw, run), '5', raw);
    assert.equal(fim.cleanCompletion('a < b && c > d', { prefix: 'if (', suffix: ')' }), 'a < b && c > d');
});

test('models that were too big for the exam are estimated, marked and only shown to PCs that can run them', () => {
    const list = require('../out/features/localAi/ranking.json');
    assert.ok(list.big.length > 5); assert.ok(list.big.every(model => model.estimated && model.points <= 85 && model.sizeGB > 12.5));
    const card = vramGB => ({ ramGB: 32, cores: 8, diskGB: 300, gpus: [{ name: 'NVIDIA GeForce RTX 4090', vramGB, usable: true }] });
    const strong = ranking.match(list, card(24)).picks, weak = ranking.match(list, card(6)).picks;
    assert.ok(strong.some(model => model.estimated)); assert.ok(strong.filter(model => model.estimated).every(model => /estimated from public tests/.test(model.proof)));
    assert.ok(weak.length && weak.every(model => !model.estimated));
});
