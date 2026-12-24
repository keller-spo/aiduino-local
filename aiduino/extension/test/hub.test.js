const test = require('node:test');
const assert = require('node:assert');
const hub = require('../out/features/localAi/hub');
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
    if (tree === 'unsloth/Qwen3.5-4B-GGUF') return data.tree;
    if (tree === 'Qwen/Qwen2.5-Coder-7B-Instruct-GGUF') return data.treeInParts;
    if (tree) return Object.entries(BITS).map(([quant, bits]) => ({ type: 'file', path: `m-${quant}.gguf`, size: hub.sizeFromName(tree).billions * bits * 1e9 }));
    const one = pathname.match(/models\/([^/]+\/[^/]+)$/)?.[1];
    if (one) return data.models.find(model => model.id === one);
    const get = name => searchParams.get(name);
    return data.models.filter(model => (!get('author') || model.id.startsWith(`${get('author')}/`)) && (!get('search') || model.id.toLowerCase().includes(get('search').toLowerCase()))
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

test('a well-known model beats a remix with more downloads', () => {
    const points = id => hub.quality(hub.read(data.models.find(model => model.id === id)), now);
    assert.ok(points('unsloth/Qwen3.8-27B-GGUF') > points('DavidAU/Qwen3.8-27B-TURBO-Fable-Cold-Fusion-735-882-Heretic-Uncensored-NEO-CODER-MAX-MTP-GGUF'));
    assert.ok(points('unsloth/Qwen3.5-9B-GGUF') > points('turintech/Qwen3.5-9B-Artemis-GGUF'));
    assert.ok(points('unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF') > points('peculiar-ragdoll/Tiel-Coder-35B-A3B-GGUF-MTP'));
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

test('recommendations: known, fitting, and one that can write suggestions', async () => {
    for (const hardware of [pc(7.8), pc(15.7), pc(31.8), pc(15.8, 6), pc(15.8, 8), pc(31.8, 12), pc(31.8, 16), pc(63, 24), pc(16, 0, { unified: true })]) {
        const { picks } = await hub.recommend(hardware, getJson, { now });
        const label = `${hardware.ramGB}/${hardware.gpus[0]?.vramGB || 0}: ${picks.map(model => model.name)}`;
        assert.equal(picks.length, 3, label);
        assert.equal(new Set(picks.map(model => model.name)).size, 3, label);
        assert.ok(picks.every(model => model.mainstream && !model.uncensored && model.fits && ['green', 'orange'].includes(model.level)), label);
        assert.ok(picks.some(model => model.suggest), label);
        assert.ok(picks.some(model => model.level === 'green'), label);
        assert.ok(picks[0].best && !picks[1].best);
    }
    assert.equal((await hub.recommend(pc(3.9), getJson, { now })).picks.length, 0);
});

test('uncensored versions only show up when asked for', async () => {
    const names = async options => (await hub.search('qwen3.5-9b', pc(32, 16), getJson, { now, ...options })).models.map(model => model.repo);
    assert.ok((await names({})).every(name => !/uncensored|abliterated|heretic/i.test(name)));
    assert.ok((await names({ uncensored: true })).some(name => /uncensored/i.test(name)));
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
        assert.doesNotMatch(url, /ram|gpu|cpu|vram|memory/i);
    }
});

test('no connection is an error, one missing answer is not', async () => {
    await assert.rejects(hub.recommend(pc(16, 8), async () => { throw new Error('ENOTFOUND'); }, { now }), /ENOTFOUND/);
    let count = 0;
    const shaky = async url => { if (++count % 4 === 0) throw new Error('timeout'); return getJson(url); };
    assert.ok((await hub.recommend(pc(16, 8), shaky, { now })).picks.length > 0);
});
