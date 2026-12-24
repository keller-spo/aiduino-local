const test = require('node:test');
const assert = require('node:assert');
const hub = require('../out/features/localAi/hub');
const advisor = require('../out/features/localAi/advisor');
const { shortName } = require('../out/features/localAi/engines');
const data = require('./data/huggingface.json');

const now = Date.parse('2026-12-24');
const pc = (ramGB, vramGB, more) => ({ ramGB, cores: 6, diskGB: 300, ollama: true, gpus: vramGB ? [{ name: 'Card', vramGB, usable: true }] : [], ...more });
const BITS = { Q8_0: 1.07, Q6_K: 0.83, Q5_K_M: 0.71, Q4_K_M: 0.61, Q3_K_M: 0.49 };

/** Answers like Hugging Face: real search results, real files of two models, calculated sizes for the others */
const asked = [];
async function getJson(url) {
    asked.push(url);
    const { pathname, searchParams } = new URL(url);
    const tree = pathname.match(/models\/(.+)\/tree/)?.[1];
    if (pathname.startsWith('/api/datasets/')) return data.scores[pathname.match(/datasets\/(.+)\/leaderboard/)[1]];
    if (tree === 'unsloth/Qwen3.5-4B-GGUF') return data.tree;
    if (tree === 'Qwen/Qwen2.5-Coder-7B-Instruct-GGUF') return data.treeInParts;
    if (tree) return [...Object.entries(BITS).map(([quant, bits]) => ({ type: 'file', path: `m-${quant}.gguf`, size: hub.sizeFromName(tree).billions * bits * 1e9 })),
        ...(data.models.find(model => model.id === tree)?.pipeline_tag === 'image-text-to-text' ? [{ type: 'file', path: 'mmproj-F16.gguf', size: 0.85e9 }] : [])];
    const one = pathname.match(/models\/([^/]+\/[^/]+)$/)?.[1];
    if (one) return data.models.find(model => model.id === one);
    const get = name => searchParams.get(name);
    return data.models.filter(model => (get('search') || model.downloads > 40000) && (!get('author') || model.id.startsWith(`${get('author')}/`)) && (!get('search') || model.id.toLowerCase().includes(get('search').toLowerCase()))
        && (!get('pipeline_tag') || model.pipeline_tag === get('pipeline_tag')));
}

test('sizes from names', () => {
    assert.deepEqual(hub.sizeFromName('Qwen4-35B-A3B-GGUF'), { billions: 35, atWork: 3 });
    assert.deepEqual(hub.sizeFromName('Qwen3.5-0.8B-GGUF'), { billions: 0.8, atWork: 0.8 });
    assert.equal(hub.sizeFromName('gemma-4-E4B-it-GGUF').atWork, 4);
    assert.equal(hub.sizeFromName('SmolLM2-360M-Instruct').billions, 0.36);
    assert.equal(hub.sizeFromName('Phi-4-mini-instruct').billions, null);
});

test('knows who made a model, whoever has packed it', () => {
    const read = id => hub.read(data.models.find(model => model.id === id));
    assert.deepEqual([read('unsloth/Qwen3.5-9B-GGUF')].map(model => [model.maker, model.name, model.mainstream]), [['Qwen', 'Qwen3.5-9B', true]]);
    assert.equal(read('bartowski/LiquidAI_LFM2.5-1.2B-Instruct-GGUF').name, 'LFM2.5-1.2B-Instruct');
    assert.equal(read('turintech/Qwen3.5-9B-Artemis-GGUF').mainstream, false);
    assert.equal(read('mradermacher/Qwen3.5-9B-Kimi-k3-Distilled-GGUF').mainstream, false);
    for (const id of ['HauhauCS/Qwen3.5-9B-Uncensored-HauhauCS-Aggressive', 'mradermacher/Huihui-Qwen3.5-9B-abliterated-GGUF', 'bartowski/huihui-ai_Qwen3-Coder-Next-abliterated-GGUF']) assert.equal(read(id).uncensored, true, id);
    for (const id of ['unsloth/Qwen-Image-2.1-GGUF', 'unsloth/FLUX.2-klein-4B-GGUF', 'unsloth/medgemma-2-E4B-it-GGUF']) assert.equal(read(id).other, true, id);
});

const find = id => hub.read(data.models.find(model => model.id === id));

test('tests decide the order, whoever has made the model', async () => {
    const know = await hub.learn(getJson);
    const level = id => hub.brains(find(id), know, now).level;
    // Better in all tests, made by somebody hardly known
    assert.ok(level('mradermacher/OxCoder-9B-GGUF') > level('ornith-ai/Ornith-1.5-9B-GGUF'));
    assert.ok(level('ornith-ai/Ornith-1.5-9B-GGUF') > level('unsloth/Qwen3.5-9B-GGUF'));
    assert.ok(level('unsloth/Qwen3.8-27B-GGUF') > level('unsloth/Qwen3.5-9B-GGUF'));
    assert.ok(level('unsloth/Qwen3.5-4B-GGUF') > level('unsloth/Qwen3.5-2B-GGUF'));
    assert.match(hub.brains(find('ornith-ai/Ornith-1.5-9B-GGUF'), know, now).proof, /^Tests: fixing bugs 71%, science questions 86%$/);
});

test('claims that are too good to be true are held back', async () => {
    const know = await hub.learn(getJson), level = id => know.models.get(id.toLowerCase()).level;
    // Claims 85 in one test where the model it comes from has 76, but it is an unknown account and there is no second test
    assert.ok(level('FINAL-Bench/Darwin-4B-David') < level('Qwen/Qwen3.5-9B'));
    // 3B that says to be better at hard bugs than 27B
    assert.ok(level('Nanbeige/Nanbeige4.3-3B') < level('Qwen/Qwen3.6-27B'));
    // Voting over many tries is no score of the model
    assert.equal(know.models.has('final-bench/ourbox-35b-jgos'), false);
});

test('a remix without tests stays behind the model it was made from', async () => {
    const know = await hub.learn(getJson);
    for (const [remix, original] of [['turintech/Qwen3.5-9B-Artemis-GGUF', 'unsloth/Qwen3.5-9B-GGUF'], ['mradermacher/Huihui-Qwen3.5-9B-abliterated-GGUF', 'unsloth/Qwen3.5-9B-GGUF'],
        ['peculiar-ragdoll/Tiel-Coder-35B-A3B-GGUF-MTP', 'ornith-ai/Ornith-1.5-35B-A3B-GGUF']]) {
        const result = hub.brains(find(remix), know, now);
        assert.ok(result.level < hub.brains(find(original), know, now).level, remix);
        assert.doesNotMatch(result.proof, /^Tests/, remix);
    }
});

test('files in parts are left out, and the full file name is used', async () => {
    const files = hub.readFiles(data.treeInParts);
    assert.deepEqual(files.map(file => file.quant).sort(), ['Q3_K_M', 'Q4_0', 'Q4_K_M', 'Q5_K_M', 'Q6_K', 'Q8_0']);
    const { models: [model] } = await hub.search('Qwen/Qwen2.5-Coder-7B-Instruct-GGUF', pc(16, 8), getJson, { now });
    // "...:Q4_K_M" is refused by Hugging Face here, because the same file is there in parts too
    assert.equal(model.id, 'hf.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF:qwen2.5-coder-7b-instruct-q4_k_m.gguf');
    assert.equal(model.sizeGB.toFixed(2), '4.68');
    assert.equal(shortName(model.id), 'Qwen2.5-Coder-7B-Instruct Q4_K_M');
    assert.equal(shortName('hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M'), 'Ki-Complete-1.5B Q4_K_M');
    assert.equal(shortName('qwen2.5-coder:7b'), 'qwen2.5-coder:7b');
});

test('the part for pictures counts, because Ollama downloads it too', () => {
    const file = hub.readFiles(data.tree).find(entry => entry.quant === 'Q4_K_M');
    assert.equal(file.path, 'Qwen3.5-4B-Q4_K_M.gguf');
    assert.equal(Math.round(file.sizeGB * 1000), 2741 + 672);
});

const PCS = [pc(7.8), pc(15.7), pc(31.8), pc(15.8, 6), pc(15.8, 8), pc(31.8, 12), pc(31.8, 16), pc(63, 24), pc(16, 0, { unified: true })];

test('recommendations: the smartest, one of a known maker, a quick one, and always somebody who writes suggestions', async () => {
    for (const hardware of PCS) {
        const { picks, helper, why, tested } = await hub.recommend(hardware, getJson, { now });
        const label = `${hardware.ramGB}/${hardware.gpus[0]?.vramGB || 0}: ${picks.map(model => model.name)} + ${helper?.name}`;
        assert.ok(tested > 90);
        // Without a graphics card no good chat model of this list answers within 15 seconds
        if (!hardware.gpus.length && !hardware.unified) { assert.ok(!picks.length && helper && why === 'weak', label); continue; }
        assert.ok(!why);
        assert.equal(picks.length, 3, label);
        assert.equal(new Set(picks.map(model => model.name)).size, 3, label);
        assert.ok(picks.every(model => !model.uncensored && model.fits && model.seconds <= 15 && ['green', 'orange'].includes(model.level)), label);
        assert.ok(picks.some(model => model.mainstream), label);
        assert.equal(picks[0].role, 'smartest');
        const quick = picks.find(model => model.role === 'quick');
        if (quick) assert.ok(quick.seconds < picks[0].seconds / 1.5, label);
        assert.ok(helper || picks[0].suggest, label);
        assert.ok(picks[0].best && !picks[1].best);
    }
    const none = await hub.recommend(pc(3.9), getJson, { now });
    assert.ok(!none.picks.length && !none.helper);
    assert.ok((await hub.recommend(pc(31.8, 16), getJson, { now, known: true })).picks.every(model => model.mainstream));
});

test('two models: both have room at the same time', async () => {
    for (const hardware of PCS) {
        const { picks, helper } = await hub.recommend(hardware, getJson, { now });
        if (!helper) continue;
        assert.ok(helper.suggest && helper.sizeGB < 1.3);
        const small = advisor.memoryNeeded(helper), room = advisor.budget(hardware);
        for (const model of picks) {
            const used = { gpu: 0, cpu: model.spillGB || 0 };
            used[model.on] += model.needsGB - (model.spillGB || 0);
            used[model.helperOn] += small;
            assert.ok(used.gpu <= room.gpu && used.cpu <= room.cpu, `${hardware.ramGB}: ${model.name}`);
        }
    }
    const help = async (hardware, options) => (await hub.recommend(hardware, getJson, { now, ...options })).helper;
    assert.equal(await help(pc(31.8, 16), { helper: false }), null);    // not wanted
    assert.equal(await help({ ...pc(31.8, 16), gpus: [{ name: 'Radeon RX 7800 XT', vramGB: 16, usable: true }] }), null);   // Ollama keeps one there
});

test('filters: unknown makers and pictures', async () => {
    const hardware = pc(31.8, 16);
    const all = await hub.recommend(hardware, getJson, { now, known: false });
    // Not in the list of the most used ones, found because of its tests
    assert.ok(all.picks.some(model => model.name === 'OxCoder-9B'), all.picks.map(model => model.name).join());
    assert.ok((await hub.recommend(hardware, getJson, { now, pictures: true })).picks.every(model => model.looks));
    const found = await hub.search('9b', hardware, getJson, { now, known: true });
    assert.ok(found.hidden > 0 && found.models.every(model => model.mainstream));
    const open = await hub.search('9b', hardware, getJson, { now });
    assert.equal(open.hidden, 0);
    assert.equal(open.models[0].name, 'OxCoder-9B');
    assert.equal(open.models.filter(model => model.name === 'OxCoder-9B').length, 1);
});

test('works without the test scores', async () => {
    const without = async url => { if (url.includes('/datasets/')) throw new Error('timeout'); return getJson(url); };
    const { picks, tested } = await hub.recommend(pc(31.8, 16), without, { now });
    assert.equal(tested, 0);
    assert.equal(picks.length, 3);
    assert.match(picks[0].proof, /^No tests published/);
});

test('uncensored: none without the filter, and nothing else with it', async () => {
    const names = async options => (await hub.search('qwen3.5-9b', pc(32, 16), getJson, { now, ...options })).models.map(model => model.repo);
    assert.ok((await names({})).every(name => !/uncensored|abliterated|heretic/i.test(name)));
    for (const more of [{}, { known: true }]) {
        const found = await names({ uncensored: true, ...more });
        assert.ok(found.length && found.every(name => /uncensored|abliterated|heretic|obliterated/i.test(name)), found.join());
    }
    for (const hardware of PCS) {
        const { picks, helper } = await hub.recommend(hardware, getJson, { now, uncensored: true });
        assert.ok(picks.every(model => model.uncensored) && (!helper || helper.uncensored), `${hardware.ramGB}`);
    }
    assert.deepEqual(await names({ known: true }), ['unsloth/Qwen3.5-9B-GGUF']);
});

test('links and names of repositories', () => {
    for (const text of ['https://huggingface.co/Qwen/Qwen3-8B-GGUF', 'huggingface.co/Qwen/Qwen3-8B-GGUF/tree/main', 'hf.co/Qwen/Qwen3-8B-GGUF:Q4_K_M', ' Qwen/Qwen3-8B-GGUF ']) assert.equal(hub.repoFrom(text), 'Qwen/Qwen3-8B-GGUF', text);
    for (const text of ['gemma', 'qwen 3.5', 'https://evil.com/a/b', '']) assert.equal(hub.repoFrom(text), null, text);
});

test('asks only Hugging Face and tells nothing about the PC', () => {
    assert.ok(asked.length > 50);
    for (const url of asked) {
        assert.equal(new URL(url).origin, 'https://huggingface.co');
        assert.doesNotMatch(url.replace('leaderboard', ''), /ram(?!e)|gpu|cpu|memory/i);
    }
});

test('no connection is an error, one missing answer is not', async () => {
    await assert.rejects(hub.recommend(pc(16, 8), async () => { throw new Error('ENOTFOUND'); }, { now }), /ENOTFOUND/);
    let count = 0;
    const shaky = async url => { if (++count % 4 === 0) throw new Error('timeout'); return getJson(url); };
    assert.ok((await hub.recommend(pc(16, 8), shaky, { now })).picks.length > 0);
});
