/*
 * AI.duino Local - Local fill-in-the-middle client
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Talks to a code model on this computer through Ollama or llama.cpp.
 * Code models such as Ki Complete / Qwen2.5-Coder are not chat models: they get
 * the code before and after the cursor and return only what belongs in between.
 * No dependency on the vscode module, so everything here can be tested with node.
 */

"use strict";

const http = require('http');
const https = require('https');

const OLLAMA_URL = 'http://127.0.0.1:11434';
const LLAMACPP_URL = 'http://127.0.0.1:8012';
const DEFAULT_MODEL = 'qwen2.5-coder:1.5b';      // only named in the help, nothing is installed by itself
// Used in this order if the configured model is not installed
const KNOWN_FIM_MODELS = [/(?:^|[^a-z])fim(?:[^a-z]|$)|fill-?in|(?<!in)complet(?:e|ion)|auto-?comp/i, /qwen2\.5-coder.*base/i, /qwen2\.5-coder/i];

const MAX_PREFIX = 6000;    // characters before the cursor
const MAX_SUFFIX = 1500;    // characters after the cursor
const MAX_EXTRA = 3000;     // characters from other tabs of the sketch
const SPECIAL_TOKEN = /<\|[a-z_]+\|>|<(?:fim_[a-z]+|file_sep|EOT|PRE|SUF|MID|\/s)>|<｜[^｜\n]{1,30}｜>|\[(?:PREFIX|SUFFIX)\]/;
const STOP_TOKENS = [
    '<|endoftext|>', '<|fim_pad|>', '<|fim_prefix|>', '<|fim_suffix|>',
    '<|fim_middle|>', '<|file_sep|>', '<|repo_name|>', '<|im_end|>'
];

// Families of models want the code before and after the cursor in different ways
const others = extra => extra.map(file => `// ${file.name}\n${file.text}\n\n`).join('');
const STYLES = [
    { name: 'qwen', words: ['<|fim_prefix|>', '<|fim_suffix|>', '<|fim_middle|>'], make: run => buildFimPrompt(run), stop: STOP_TOKENS },
    { name: 'starcoder', words: ['<fim_prefix>', '<fim_suffix>', '<fim_middle>'], make: ({ prefix, suffix, extra }) => `<fim_prefix>${others(extra)}${prefix}<fim_suffix>${suffix}<fim_middle>`, stop: ['<|endoftext|>', '<file_sep>', '<fim_prefix>', '<fim_pad>'] },
    { name: 'suffix first', words: ['<fim_prefix>', '<fim_suffix>', '<fim_middle>'], make: ({ prefix, suffix, extra }) => `<fim_suffix>${suffix}<fim_prefix>${others(extra)}${prefix}<fim_middle>`, stop: ['<|endoftext|>', '<file_sep>', '<fim_prefix>', '<fim_pad>'] },
    { name: 'deepseek', words: ['<｜fim▁begin｜>', '<｜fim▁hole｜>', '<｜fim▁end｜>'], make: ({ prefix, suffix, extra }) => `<｜fim▁begin｜>${others(extra)}${prefix}<｜fim▁hole｜>${suffix}<｜fim▁end｜>`, stop: ['<｜end▁of▁sentence｜>', '<｜fim▁begin｜>'] },
    { name: 'codellama', words: ['▁<PRE>', '▁<SUF>', '▁<MID>'], make: ({ prefix, suffix, extra }) => ` <PRE> ${others(extra)}${prefix} <SUF>${suffix} <MID>`, stop: ['<EOT>', '</s>'] },
    { name: 'codestral', words: ['[PREFIX]', '[SUFFIX]'], make: ({ prefix, suffix, extra }) => `[SUFFIX]${suffix}[PREFIX]${others(extra)}${prefix}`, stop: ['</s>', '[PREFIX]', '[SUFFIX]'] }
];
/** Name of a model for Ollama: how it wants to be asked. The exam has found that out for the models in the ranking. */
const styles = new Map();
const completes = new Set();
function learnStyles(entries) {
    for (const [model, name] of entries) {
        if (!STYLES.some(style => style.name === name)) continue;
        styles.set(model.toLowerCase(), name);
        completes.add(model.toLowerCase());
    }
}
/** Has this model completed code in the exam? */
const canComplete = model => completes.has(model.toLowerCase());

/** The style of a model, read from the special words that it knows */
async function styleOf({ url, model }) {
    const key = model.toLowerCase();
    if (!styles.has(key)) {
        let name = 'qwen';
        if (!/qwen/i.test(model)) {
            try {
                const { model_info: info = {} } = await requestJson('POST', url, '/api/show', { model, verbose: true }, { timeout: 20000 });
                const words = new Set(info['tokenizer.ggml.tokens'] || []);
                name = STYLES.find(style => style.words.every(word => words.has(word)))?.name || name;
            } catch { /* the most common one */ }
        }
        styles.set(key, name);
    }
    return STYLES.find(style => style.name === styles.get(key));
}

let onProcessor = false;
/** The chat model fills the graphics card: leave it there, and let the small one run on the processor */
function useProcessor(value) { onProcessor = Boolean(value); }

let paused = false;
/** The local AI is switched off: do not ask, that would load the model again. Does not count for llama.cpp. */
function pause(value) { paused = Boolean(value); }
const isPaused = () => paused;
/** Called when the local AI has started or stopped */
const listeners = new Set();
const onPower = listener => { listeners.add(listener); return { dispose: () => listeners.delete(listener) }; };
const powerChanged = () => listeners.forEach(listener => listener());

let context = 8192;
/** If one model does the chat too, both have to ask for the same size, or Ollama loads it again each time */
function useContext(tokens) { context = tokens || 8192; }

/**
 * JSON request that can be cancelled. Closing the connection makes Ollama and
 * llama.cpp stop generating, so an outdated request does not block the next one.
 * @param {string} method - GET or POST
 * @param {string} baseUrl - Server URL
 * @param {string} route - Path on the server
 * @param {Object|null} body - JSON body
 * @param {Object} options - {timeout, onCancel}: onCancel(fn) registers the abort function
 * @returns {Promise<Object>} Parsed answer
 */
function requestJson(method, baseUrl, route, body, { timeout = 15000, onCancel } = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(baseUrl.replace(/\/+$/, '') + route);
        const payload = body ? JSON.stringify(body) : null;
        const transport = url.protocol === 'https:' ? https : http;
        const req = transport.request(url, {
            method,
            timeout,
            headers: payload
                ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
                : {}
        }, (res) => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('error', reject);
            res.on('end', () => {
                const text = Buffer.concat(chunks).toString('utf8');
                let data;
                try {
                    data = JSON.parse(text);
                } catch {
                    reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 120)}`));
                    return;
                }
                if (res.statusCode !== 200) {
                    const message = data.error?.message || data.error || `HTTP ${res.statusCode}`;
                    reject(new Error(String(message)));
                    return;
                }
                resolve(data);
            });
        });
        req.on('error', reject);
        req.on('timeout', () => req.destroy(new Error('Timeout')));
        onCancel?.(() => req.destroy(new Error('Cancelled')));
        if (payload) req.write(payload);
        req.end();
    });
}

/**
 * Pick the model: the configured one if installed, otherwise a known FIM model
 * @param {string[]} installed - Model names from the server
 * @param {string} wanted - Configured name
 * @returns {string|null} Installed model name, null if there is none that fits
 */
function pickModel(installed, wanted) {
    const lower = (wanted || '').toLowerCase();
    if (lower) {
        const exact = installed.find(name => name.toLowerCase() === lower || name.toLowerCase() === `${lower}:latest`);
        if (exact) return exact;
        // "Ki-Complete-1.5B:Q4_K_M" also finds "hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M"
        const tail = installed.find(name => name.toLowerCase().endsWith('/' + lower.split('/').pop()));
        if (tail) return tail;
    }
    for (const pattern of KNOWN_FIM_MODELS) {
        const known = installed.find(name => pattern.test(name));
        if (known) return known;
    }
    return null;
}

/** The same options for loading and for asking, or Ollama loads the model twice */
const loadOptions = () => ({ num_ctx: context, ...(onProcessor && { num_gpu: 0 }) });

/**
 * Find the local server
 * @param {Object} config - {engine: 'auto'|'ollama'|'llamacpp', url, model}
 * @returns {Promise<Object>} {engine, url, model}
 */
async function findServer({ engine = 'auto', url = '', model = '' }) {
    const problems = [];

    if (paused && engine !== 'llamacpp') problems.push('The local AI is switched off');
    else if (engine === 'auto' || engine === 'ollama') {
        const base = url || OLLAMA_URL;
        try {
            const tags = await requestJson('GET', base, '/api/tags', null, { timeout: 2000 });
            const installed = (tags.models || []).map(entry => entry.name || entry.model).filter(Boolean);
            const found = pickModel(installed, model);
            if (found) return { engine: 'ollama', url: base, model: found };
            problems.push(`Ollama is running, but no code completion model is installed. Run: ollama pull ${model || DEFAULT_MODEL}`);
        } catch (error) {
            problems.push(`Ollama not reachable at ${base}`);
        }
    }
    if (engine === 'auto' || engine === 'llamacpp') {
        const base = url || LLAMACPP_URL;
        try {
            await requestJson('GET', base, '/health', null, { timeout: 2000 });
            return { engine: 'llamacpp', url: base, model: 'llama.cpp' };
        } catch (error) {
            problems.push(`llama.cpp not reachable at ${base}`);
        }
    }
    throw new Error(problems.join('\n'));
}

/**
 * Cut the code around the cursor to a size a small model answers quickly
 * @param {string} text - Whole document
 * @param {number} offset - Cursor offset
 * @returns {Object} {prefix, suffix}
 */
function splitAtCursor(text, offset) {
    let prefix = text.slice(0, offset);
    let suffix = text.slice(offset);
    if (prefix.length > MAX_PREFIX) {
        prefix = prefix.slice(-MAX_PREFIX);
        prefix = prefix.slice(prefix.indexOf('\n') + 1);
    }
    if (suffix.length > MAX_SUFFIX) {
        suffix = suffix.slice(0, MAX_SUFFIX);
        const end = suffix.lastIndexOf('\n');
        if (end > 0) suffix = suffix.slice(0, end);
    }
    // Windows line endings cost tokens and are not what the model was trained on
    return { prefix: prefix.replace(/\r\n/g, '\n'), suffix: suffix.replace(/\r\n/g, '\n') };
}

/**
 * Limit the other sketch files to the character budget
 * @param {Array} files - [{name, text}]
 * @returns {Array} Shortened list
 */
function limitExtra(files) {
    const result = [];
    let left = MAX_EXTRA;
    for (const { name, text } of files || []) {
        if (left < 200) break;
        const part = text.replace(/\r\n/g, '\n').slice(0, left);
        result.push({ name, text: part });
        left -= part.length;
    }
    return result;
}

/**
 * Fill-in-the-middle prompt of the Qwen2.5-Coder family
 * @param {Object} run - {fileName, prefix, suffix, extra}
 * @returns {string} Prompt
 */
function buildFimPrompt({ fileName, prefix, suffix, extra = [] }) {
    let prompt = '<|repo_name|>arduino-sketch\n';
    for (const file of extra) prompt += `<|file_sep|>${file.name}\n${file.text}\n`;
    return `${prompt}<|file_sep|>${fileName}\n<|fim_prefix|>${prefix}<|fim_suffix|>${suffix}<|fim_middle|>`;
}

/**
 * May the answer have more than one line here?
 * Only on an empty line or after an opening curly bracket; otherwise finish the line and stop.
 */
function wantsBlock(prefix, suffix) {
    const before = prefix.slice(prefix.lastIndexOf('\n') + 1);
    const after = suffix.split('\n', 1)[0];
    return after.trim() === '' && (before.trim() === '' || /{\s*$/.test(before));
}

/**
 * Should the model be asked at this position?
 * Not in the middle of existing code; closing brackets the editor added are fine.
 */
function isGoodPosition(prefix, suffix) {
    if (!prefix.trim()) return false;
    return /^[\s)\]};,"'>]*$/.test(suffix.split('\n', 1)[0]);
}

/**
 * Turn the raw model answer into text that fits at the cursor
 * @returns {string} Text to insert, empty string for no suggestion
 */
function cleanCompletion(raw, { prefix, suffix, maxLines = 8 }) {
    let text = (raw || '').replace(/\r\n/g, '\n');
    const special = text.search(SPECIAL_TOKEN);
    if (special >= 0) text = text.slice(0, special);

    if (!wantsBlock(prefix, suffix)) {
        text = text.split('\n', 1)[0];
        // Do not repeat the brackets that already stand behind the cursor
        const after = suffix.split('\n', 1)[0].trim();
        if (after && text.endsWith(after)) text = text.slice(0, -after.length);
    } else {
        // Do not write code that already follows
        const next = suffix.split('\n').map(line => line.trim()).find(Boolean);
        const lines = [];
        let depth = 0;
        for (const line of text.split('\n')) {
            const code = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g, '');
            const opened = (code.match(/{/g) || []).length;
            const closed = (code.match(/}/g) || []).length;
            const leavesBlock = depth + opened - closed < 0;
            if (next && line.trim() === next && (next !== '}' || leavesBlock)) break;
            depth += opened - closed;
            lines.push(line);
            if (leavesBlock || lines.length >= maxLines) break;
        }
        text = lines.join('\n');
    }

    text = text.replace(/\s+$/, '');
    if (!text.trim()) return '';
    // A repetition of the line above is the typical failure of small models
    const above = prefix.split('\n').map(line => line.trim()).filter(Boolean).pop();
    if (wantsBlock(prefix, suffix) && above && !/^[{}]/.test(above) && text.trim() === above) return '';
    return text;
}

/**
 * Ask the local model
 * @param {Object} server - Result of findServer
 * @param {Object} run - {fileName, prefix, suffix, libraries, extra, maxLines, maxTokens, onCancel}
 * @returns {Promise<string>} Cleaned text, empty string for no suggestion
 */
async function complete(server, run) {
    const { fileName, prefix, suffix, maxTokens = 96, onCancel } = run;
    // Libraries first: they rarely change, so the server can reuse its work on them
    const extra = [...(run.libraries || []), ...limitExtra(run.extra)];
    const limit = wantsBlock(prefix, suffix) ? maxTokens : Math.min(maxTokens, 48);
    let raw;

    if (server.engine === 'ollama') {
        if (paused) return '';
        const style = await styleOf(server);
        const answer = await requestJson('POST', server.url, '/api/generate', {
            model: server.model,
            prompt: style.make({ fileName, prefix, suffix, extra }),
            raw: true,          // no chat template around the prompt
            stream: false,
            keep_alive: '10m',  // power.js says every few minutes that it is still needed
            // The most likely words at every step sort the suggestion list, see smartSuggest/rank.js
            ...(run.onSteps && { logprobs: true, top_logprobs: 20 }),
            options: { temperature: 0, num_predict: limit, stop: style.stop, ...loadOptions() }
        }, { timeout: 60000, onCancel });
        raw = answer.response;
        run.onSteps?.((answer.logprobs || []).slice(0, 8).map(({ token, logprob, top_logprobs: top = [] }) => ({ token, logprob, top })));
    } else {
        // llama.cpp builds the prompt from the tokens in the model file
        const answer = await requestJson('POST', server.url, '/infill', {
            input_prefix: prefix,
            input_suffix: suffix,
            input_extra: extra.map(file => ({ filename: file.name, text: file.text })),
            prompt: '',
            n_predict: limit,
            temperature: 0,
            cache_prompt: true,
            stop: STOP_TOKENS
        }, { timeout: 60000, onCancel });
        raw = answer.content;
    }
    return cleanCompletion(raw, run);
}

module.exports = {
    DEFAULT_MODEL,
    STYLES,
    learnStyles,
    canComplete,
    findServer,
    pause,
    isPaused,
    onPower,
    powerChanged,
    loadOptions,
    useProcessor,
    useContext,
    pickModel,
    splitAtCursor,
    buildFimPrompt,
    wantsBlock,
    isGoodPosition,
    cleanCompletion,
    complete
};
