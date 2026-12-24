/** Do the downloads of the extension work with the real Hugging Face and the real Ollama? */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const hub = require('../../aiduino/extension/out/features/localAi/hub.js');
const { Ollama } = require('../../aiduino/extension/out/features/localAi/engines.js');

const json = async url => { const answer = await fetch(url); if (!answer.ok) throw new Error(`${answer.status} ${url}`); return answer.json(); };
const pc = { ramGB: 15.8, cores: 4, diskGB: 60, ollama: true, gpus: [] };
const ollama = new Ollama();
let bad = 0;
for (const repo of ['KvcHub/Ki-Complete-1.5B', 'Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF', 'unsloth/Qwen3.5-0.8B-GGUF', 'mradermacher/Wisp-2-0.8B-GGUF']) {
    try {
        const { models: [model] } = await hub.search(repo, pc, json);
        const started = Date.now();
        let way = 'by Ollama';
        const direct = ollama.fetchDirect.bind(ollama);
        ollama.fetchDirect = (...all) => { way = 'directly'; return direct(...all); };
        await ollama.download(model.id, { onProgress() {} }, model);
        const again = `${model.id}-direct`.slice(0, 200);
        await direct(again, model, { onProgress() {} });        // both ways have to give the same
        const there = await ollama.models(), one = there.find(entry => entry.id === model.id), two = there.find(entry => entry.id === again);
        let text = '';
        // Some never stop talking
        const stop = new AbortController();
        setTimeout(() => stop.abort(), 90000).unref();
        const chat = await ollama.chat({ model: two, messages: [{ role: 'user', content: 'Say hello.' }], temperature: 0, context: 2048, think: false, signal: stop.signal,
            onText: words => { text += words; if (text.length > 60) stop.abort(); } }).catch(error => ({ error: text ? '' : error.message }));
        console.log(`ok   ${model.id}\n     ${way}, ${Math.round((Date.now() - started) / 1000)} s, sees pictures ${one?.sees}/${two?.sees} (expected ${model.looks}), suggestions ${one?.suggest}/${two?.suggest}, says: ${chat.error || text.replace(/\s+/g, ' ').slice(0, 80)}`);
        for (const entry of [one, two]) if (entry) await ollama.remove(entry.id);
    } catch (error) { bad++; console.log(`BAD  ${repo}: ${error.message}`); }
}
process.exit(bad ? 1 : 0);
