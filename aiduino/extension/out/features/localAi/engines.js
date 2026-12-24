/*
 * AI.duino Local - Talk to Ollama and LM Studio
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Both run on this computer. Ollama has its own interface, LM Studio and llama.cpp
 * (llama-server) understand the one of OpenAI. Answers arrive word by word.
 */

"use strict";

const { canComplete } = require('../inlineCompletion/localFim');
const fs = require('fs');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { Readable } = require('stream');

const OLLAMA_URL = 'http://127.0.0.1:11434';
const OTHER_SERVERS = [
    { url: 'http://127.0.0.1:1234', name: 'LM Studio' },
    { url: 'http://127.0.0.1:8080', name: 'llama.cpp' }
];
const LOOK_TIMEOUT = 1500;      // ms to find out if a program is running
const KEEP_LOADED = '10m';       // power.js says every few minutes that it is still needed
const PROGRESS_MS = 200;

const HUB = 'https://huggingface.co';
// Its own download fails if a repository has a LICENSE file (0.40), and with models that are also there in parts
const USE_DIRECT = /location header|sharded|split gguf|unexpected status code/i;

class EngineError extends Error { }

/**
 * One request
 * @param {Object} options - {method, body, headers, timeout, signal, onLine, onBytes, source, length}
 * @returns {Promise<{status: number, text: string}>} text is empty if onLine is used
 */
function request(url, { method = 'GET', body = null, timeout = 0, signal, onLine, source = null, length = 0 } = {}) {
    return new Promise((resolve, reject) => {
        const target = new URL(url);
        const data = body === null ? null : Buffer.from(JSON.stringify(body));
        const headers = data ? { 'Content-Type': 'application/json', 'Content-Length': data.length }
            : source ? { 'Content-Type': 'application/octet-stream', 'Content-Length': length } : {};
        const call = (target.protocol === 'https:' ? https : http).request(target, { method, headers, signal }, response => {
            response.setEncoding('utf8');
            let text = '', rest = '';
            const streaming = onLine && response.statusCode < 400;
            response.on('data', chunk => {
                if (!streaming) { text += chunk; return; }
                const lines = (rest + chunk).split('\n');
                rest = lines.pop();
                for (const line of lines) if (line.trim()) onLine(line.trim());
            });
            response.on('error', reject);
            response.on('end', () => {
                if (streaming && rest.trim()) onLine(rest.trim());
                resolve({ status: response.statusCode, text });
            });
        });
        if (timeout) call.setTimeout(timeout, () => call.destroy(new Error('timeout')));
        call.on('error', reject);
        if (source) source.on('error', error => call.destroy(error)).pipe(call);
        else call.end(data);
    });
}

/** Opens a file on the web, also after it was moved. @returns {Promise<http.IncomingMessage>} */
function open(url, headers, signal, hops = 6) {
    return new Promise((resolve, reject) => {
        const target = new URL(url);
        const call = (target.protocol === 'https:' ? https : http).get(target, { headers, signal }, response => {
            const next = response.headers.location;
            if (response.statusCode >= 300 && response.statusCode < 400 && next) {
                response.resume();
                if (hops <= 0) { reject(new EngineError('Too many redirects')); return; }
                open(new URL(next, target).href, headers, signal, hops - 1).then(resolve, reject);
            } else resolve(response);
        });
        call.setTimeout(60000, () => call.destroy(new Error('timeout')));
        call.on('error', reject);
    });
}

/** Bytes of a file. If the connection breaks, it goes on where it stopped. */
async function* bytesOf(url, total, signal, onBytes) {
    let at = 0;
    for (let tries = 0; at < total;) {
        const before = at;
        try {
            const response = await open(url, at ? { Range: `bytes=${at}-` } : {}, signal);
            if (response.statusCode !== (at ? 206 : 200)) { response.destroy(); throw new EngineError(`Hugging Face answers with ${response.statusCode}`); }
            for await (const chunk of response) { at += chunk.length; onBytes(chunk.length); yield chunk; }
            if (at < total) throw new Error('ended too early');
        } catch (error) {
            if (signal?.aborted || error instanceof EngineError) throw error;
            tries = at > before ? 0 : tries + 1;
            if (tries > 5) throw new EngineError('The connection breaks again and again. Try it later.');
            await new Promise(resolve => setTimeout(resolve, 2000 * (tries + 1)));
        }
    }
}

function readJson(text) {
    try { return JSON.parse(text); } catch { return null; }
}

/** Message of a failed answer: {"error": "..."} or {"error": {"message": "..."}} */
function errorText({ status, text }) {
    const error = readJson(text)?.error;
    return (typeof error === 'string' ? error : error?.message) || text.slice(0, 200) || `Error ${status}`;
}

function check(result) {
    if (result.status >= 400) throw new EngineError(errorText(result));
    return result;
}

/** Collects words so that the window is not updated for each of them */
class Speed {
    constructor() { this.started = Date.now(); this.first = null; this.words = 0; }
    word() { this.first ??= Date.now(); this.words++; }
    result() {
        const time = Date.now() - (this.first ?? this.started);
        return { words: this.words, perSecond: this.words > 1 && time ? this.words * 1000 / time : null, waited: (this.first ?? Date.now()) - this.started };
    }
}

/** "hf.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF:qwen2.5-coder-7b-instruct-q4_k_m.gguf" is "Qwen2.5-Coder-7B-Instruct Q4_K_M" */
function shortName(name) {
    const hub = name.match(/^(?:hf\.co|huggingface\.co)\/[^/]+\/([^:]+):(.+)$/);
    if (!hub) return name.replace(/:latest$/, '');
    const quant = hub[2].match(/(?:^|[-_.])(I?Q\d\w*|BF16|F16|F32)(?:\.gguf)?$/i)?.[1].toUpperCase() || hub[2];
    return `${hub[1].replace(/[-_.]?gguf$/i, '')}${quant === 'LATEST' ? '' : ` ${quant}`}`;
}

class Ollama {
    constructor(url = OLLAMA_URL, hub = HUB) {
        this.url = url.replace(/\/+$/, '');
        this.hub = hub;
        this.name = 'Ollama';
        this.details = new Map();
    }

    /** Version text, or null if Ollama is not running */
    async version() {
        try {
            const { status, text } = await request(`${this.url}/api/version`, { timeout: LOOK_TIMEOUT });
            return status === 200 ? readJson(text)?.version || null : null;
        } catch { return null; }
    }

    /** Can it chat, can it complete code? */
    async describe(model) {
        const known = this.details.get(model.digest);
        if (known) return known;
        const { status, text } = await request(`${this.url}/api/show`, { method: 'POST', body: { model: model.name }, timeout: 10000 });
        const info = status === 200 ? readJson(text) || {} : {};
        const abilities = info.capabilities || [];
        const bare = /^\s*\{\{-?\s*\.Prompt\s*-?\}\}\s*$/.test(info.template || '');
        const details = {
            chat: !abilities.includes('embedding') && !bare && !/complet|[-_.:]base\b|[-_.:]fim\b|embed/i.test(model.name),
            suggest: abilities.includes('insert') || canComplete(model.name) || /complet|qwen2\.5-coder|[-_.:]fim\b/i.test(model.name),
            thinks: abilities.includes('thinking'),
            sees: abilities.includes('vision')
        };
        this.details.set(model.digest, details);
        return details;
    }

    async models() {
        const list = readJson(check(await request(`${this.url}/api/tags`, { timeout: 5000 })).text)?.models || [];
        return Promise.all(list.map(async model => ({
            id: model.name,
            engine: 'ollama',
            name: shortName(model.name),
            sizeGB: model.size / 1e9,
            size: model.details?.parameter_size || '',
            quant: model.details?.quantization_level || '',
            ...await this.describe(model).catch(() => ({ chat: true, suggest: false, thinks: false }))
        })));
    }

    /** Into the memory without a question. The options have to be the ones that the questions use, or it is loaded again. */
    async load(id, options, keep) {
        check(await request(`${this.url}/api/generate`, { method: 'POST', body: { model: id, keep_alive: keep, options }, timeout: 180000 }));
    }

    /** Models in memory: {name: where it runs} */
    async loaded() {
        try {
            const list = readJson((await request(`${this.url}/api/ps`, { timeout: LOOK_TIMEOUT })).text)?.models || [];
            return Object.fromEntries(list.map(model => [model.name, {
                sizeGB: model.size / 1e9,
                on: !model.size_vram ? 'processor' : model.size_vram >= model.size * 0.99 ? 'graphics card' : 'graphics card and processor'
            }]));
        } catch { return {}; }
    }

    /**
     * @param {Object} chat - {model, messages, temperature, context, think, signal, onText, onThinking}
     * @returns {Promise<Object>} {words, perSecond, waited, cut}
     */
    async chat({ model, messages, temperature, context, think, signal, onText, onThinking }) {
        const speed = new Speed();
        let last = null, problem = null;
        const body = { model: model.id, messages: messages.map(({ role, content, pictures }) => ({ role, content, ...(pictures?.length && { images: pictures.map(picture => picture.data) }) })), stream: true, keep_alive: KEEP_LOADED, options: { temperature, num_ctx: context } };
        if (model.thinks) body.think = Boolean(think);
        check(await request(`${this.url}/api/chat`, {
            method: 'POST', body, signal,
            onLine: line => {
                const part = readJson(line);
                if (!part) return;
                if (part.error) { problem = part.error; return; }
                if (part.message?.thinking) onThinking?.(part.message.thinking);
                if (part.message?.content) { speed.word(); onText(part.message.content); }
                if (part.done) last = part;
            }
        }));
        if (problem) throw new EngineError(problem);
        const result = speed.result();
        if (last?.eval_count && last.eval_duration) {
            result.words = last.eval_count;
            result.perSecond = last.eval_count / last.eval_duration * 1e9;
        }
        result.cut = last?.done_reason === 'length';
        return result;
    }

    /**
     * Download a model
     * @param {Function} onProgress - Gets {done, total} in bytes and a text
     */
    async download(id, options, model = null) {
        try {
            await this.pull(id, options);
        } catch (error) {
            if (options.signal?.aborted || !USE_DIRECT.test(error.message) || !model?.parts?.length || model.parts.some(part => !/^[0-9a-f]{64}$/.test(part.sha))) throw error;
            await this.fetchDirect(id, model, options);
        }
    }

    /** Straight from Hugging Face into Ollama, without a second copy on the disk */
    async fetchDirect(id, { repo, parts }, { signal, onProgress }) {
        const total = parts.reduce((sum, part) => sum + part.bytes, 0);
        const files = {};
        let done = 0, shown = 0;
        const count = bytes => {
            done += bytes;
            if (Date.now() - shown < PROGRESS_MS) return;
            shown = Date.now();
            onProgress({ done, total, text: 'Downloading' });
        };
        for (const part of parts) {
            const digest = `sha256:${part.sha}`;
            const there = await request(`${this.url}/api/blobs/${digest}`, { method: 'HEAD', signal });
            if (there.status === 200) count(part.bytes);
            else {
                const source = Readable.from(bytesOf(`${this.hub}/${repo}/resolve/main/${encodeURIComponent(part.path)}`, part.bytes, signal, count), { objectMode: false });
                // Ollama compares the checksum, so a damaged or exchanged file is refused
                check(await request(`${this.url}/api/blobs/${digest}`, { method: 'POST', source, length: part.bytes, signal }));
            }
            files[part.path] = digest;
        }
        onProgress({ done: total, total, text: 'Finishing' });
        let problem = null;
        check(await request(`${this.url}/api/create`, { method: 'POST', body: { model: id, files, stream: true }, signal, onLine: line => { problem = readJson(line)?.error || problem; } }));
        if (problem) throw new EngineError(problem);
    }

    async pull(id, { signal, onProgress }) {
        const layers = new Map();
        let finished = false, problem = null, shown = 0;
        check(await request(`${this.url}/api/pull`, {
            method: 'POST', body: { model: id, stream: true }, signal,
            onLine: line => {
                const part = readJson(line);
                if (!part) return;
                if (part.error) { problem = part.error; return; }
                if (part.digest && part.total) layers.set(part.digest, { done: part.completed || 0, total: part.total });
                finished = part.status === 'success';
                if (Date.now() - shown < PROGRESS_MS && !finished) return;
                shown = Date.now();
                const sum = key => [...layers.values()].reduce((all, layer) => all + layer[key], 0);
                onProgress({ done: sum('done'), total: sum('total'), text: /verif|writing/.test(part.status) ? 'Checking the download' : 'Downloading' });
            }
        }));
        if (problem) throw new EngineError(problem);
        if (!finished) throw new EngineError('The download stopped. Try again, it goes on where it stopped.');
    }

    /** Add a model from .gguf files on this computer. Ollama keeps its own copy. */
    async addFile(info, { signal, onProgress }) {
        const total = info.sizeGB * 1e9 * 2;    // read once for the checksum, once for the copy
        const files = {};
        let done = 0, shown = 0;
        const count = text => bytes => {
            done += bytes.length;
            if (Date.now() - shown < PROGRESS_MS) return;
            shown = Date.now();
            onProgress({ done, total, text });
        };
        for (const file of info.files) {
            const hash = crypto.createHash('sha256');
            const reading = fs.createReadStream(file, { highWaterMark: 1 << 20, signal });
            const progress = count('Reading the file');
            for await (const chunk of reading) { hash.update(chunk); progress(chunk); }
            const digest = `sha256:${hash.digest('hex')}`;
            const name = file.split(/[\\/]/).pop();
            const there = await request(`${this.url}/api/blobs/${digest}`, { method: 'HEAD', signal });
            if (there.status !== 200) {
                const source = fs.createReadStream(file, { highWaterMark: 1 << 20 });
                source.on('data', count('Copying it to Ollama'));
                check(await request(`${this.url}/api/blobs/${digest}`, { method: 'POST', source, length: fs.statSync(file).size, signal }));
            }
            files[name] = digest;
        }
        let problem = null;
        check(await request(`${this.url}/api/create`, {
            method: 'POST', body: { model: info.id, files, stream: true }, signal,
            onLine: line => {
                const part = readJson(line);
                if (part?.error) problem = part.error;
                onProgress({ done: total, total, text: 'Finishing' });
            }
        }));
        if (problem) throw new EngineError(problem);
        return `${info.id}:latest`;
    }

    async remove(id) {
        check(await request(`${this.url}/api/delete`, { method: 'DELETE', body: { model: id }, timeout: 20000 }));
    }
}

/** Pictures as LM Studio and llama.cpp want them */
const withPictures = ({ role, content, pictures }) => ({
    role, content: !pictures?.length ? content : [{ type: 'text', text: content }, ...pictures.map(({ kind, data }) => ({ type: 'image_url', image_url: { url: `data:${kind};base64,${data}` } }))]
});

class OpenAiServer {
    constructor(url, name = 'Local server') {
        this.url = url.replace(/\/+$/, '').replace(/\/v1$/, '');
        this.name = name;
    }

    async models() {
        const { status, text } = await request(`${this.url}/v1/models`, { timeout: LOOK_TIMEOUT });
        const list = status === 200 ? readJson(text)?.data : null;
        if (!Array.isArray(list)) return [];
        return list.filter(model => !/embed/i.test(model.id)).map(model => ({
            id: model.id, engine: this.url, name: model.id.split(/[\\/]/).pop().replace(/\.gguf$/i, ''),
            sizeGB: null, size: '', quant: '', chat: !/complet|[-_.]base\b/i.test(model.id), suggest: false, thinks: false
        }));
    }

    async loaded() { return {}; }

    async chat({ model, messages, temperature, signal, onText, onThinking }) {
        const speed = new Speed();
        let usage = null, reason = null, problem = null;
        check(await request(`${this.url}/v1/chat/completions`, {
            method: 'POST', signal,
            body: { model: model.id, messages: messages.map(withPictures), temperature, stream: true, stream_options: { include_usage: true } },
            onLine: line => {
                if (!line.startsWith('data:')) return;
                const part = readJson(line.slice(5).trim());    // null for [DONE]
                if (!part) return;
                if (part.error) { problem = part.error.message || String(part.error); return; }
                const choice = part.choices?.[0];
                if (choice?.delta?.reasoning_content) onThinking?.(choice.delta.reasoning_content);
                if (choice?.delta?.content) { speed.word(); onText(choice.delta.content); }
                reason = choice?.finish_reason || reason;
                usage = part.usage || usage;
            }
        }));
        if (problem) throw new EngineError(problem);
        const result = speed.result();
        if (usage?.completion_tokens && result.perSecond) {
            result.perSecond *= usage.completion_tokens / result.words;
            result.words = usage.completion_tokens;
        }
        result.cut = reason === 'length';
        return result;
    }
}

/** The programs that are running now */
async function findServers(extraUrl = '') {
    const candidates = OTHER_SERVERS.map(({ url, name }) => new OpenAiServer(url, name));
    if (extraUrl) candidates.unshift(new OpenAiServer(extraUrl, 'My server'));
    const found = await Promise.all(candidates.map(server => server.models().then(models => ({ server, models })).catch(() => null)));
    return found.filter(entry => entry?.models.length);
}

module.exports = { shortName, Ollama, OpenAiServer, findServers, request, EngineError, OLLAMA_URL };
