/*
 * AI.duino Plus - Local AI: the part behind the chat page
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The tab on the right, the tab above the sketch and the separate window all show the same
 * page and talk to this one object. So a chat goes on in the window where it was in the tab.
 */

"use strict";

const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const advisor = require('./advisor');
const hardware = require('./hardware');
const gguf = require('./gguf');
const ollamaSetup = require('./ollamaSetup');
const hub = require('./hub');
const ranking = require('./ranking');
const { Ollama, findServers, request } = require('./engines');
const { ChatStore } = require('./chatStore');
const { build } = require('./prompt');
const { place } = require('./placeCode');
const { Power } = require('./power');
const { Memory } = require('./memory');
const liveSketch = require('../chat/liveSketch');
const arduinoState = require('../../utils/arduinoState');
const shared = require('../../shared');
const { LibraryContext, libraryFolders } = require('../inlineCompletion/libraryContext');
const fim = require('../inlineCompletion/localFim');

// Used when Hugging Face cannot be reached
const CATALOG = require('./models.json').models;
// The ranking of the last exam. The newest one is on GitHub, see ranking.js
const BUILT = require('./ranking.json');
const HUB_TIMEOUT = 15000;          // ms
const FILTERS = { known: false, pictures: false, uncensored: false };
const MAX_PICTURES = 3;     // in one question
const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;
const CHUNK_MS = 40;        // collect words for this long before the page is updated
const SETTINGS = { temperature: 0.3, context: 8192, think: false, sketch: true };
const LIMITS = { temperature: [0, 1.5], context: [2048, 65536] };

/** Say it in a way that helps */
function friendly(error) {
    const text = String(error?.message || error);
    if (/ECONNREFUSED|ECONNRESET|socket hang up/i.test(text)) return 'The program that runs the model stopped. Start Ollama (or LM Studio) and try again.';
    if (/no such host|dial tcp|ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(text)) return 'No connection for the download. Check the internet. Some school networks block Hugging Face and Ollama.';
    if (/sharded|split gguf/i.test(text)) return 'Ollama cannot use this model, because its file comes in several parts. Pick another one.';
    if (/unauthorized|\b401\b|\b403\b|gated/i.test(text)) return 'This model needs an account at Hugging Face. Pick another one.';
    if (/unknown model architecture|unsupported model/i.test(text)) return 'This model is too new for your Ollama. Update Ollama or pick another model.';
    if (/more system memory|out of memory|insufficient memory|cudaMalloc|unable to allocate/i.test(text)) return 'There is not enough free memory for this model right now. Close some programs or pick a smaller model.';
    if (/ENOSPC|no space left/i.test(text)) return 'The disk is full.';
    if (/not found/i.test(text) && /model/i.test(text)) return 'This model is not installed any more. Pick another one at the top.';
    if (/image input|does not support (images?|vision|multimodal)|mmproj|data required for image/i.test(text)) return 'This model cannot see pictures. Pick another one at the top.';
    if (/does not support chat/i.test(text)) return 'This model only completes code. Pick another one for the chat.';
    if (/newer version of ollama|requires a newer/i.test(text)) return 'This model needs a newer Ollama. Update it from ollama.com.';
    return text;
}

/** Public data of Hugging Face, no account */
async function askHub(url) {
    if (url !== ranking.ADDRESS && new URL(url).origin !== hub.SITE) throw new Error('Not Hugging Face');
    const { status, text } = await request(url, { timeout: HUB_TIMEOUT });
    if (status === 404 || status === 401) throw new Error('This model does not exist or is not public.');
    if ([403, 407, 451].includes(status)) throw new Error('This network blocks Hugging Face.');
    if (status === 429) throw new Error('Hugging Face got too many questions from this network. Try again in a few minutes.');
    if (status >= 400) throw new Error(`Hugging Face does not answer right now (${status}).`);
    return JSON.parse(text);
}

const NO_HUB = 'No connection to Hugging Face. Check the internet. Some school networks block it.';
const hubProblem = error => /ENOTFOUND|EAI_AGAIN|ECONN|timeout|socket|certificate|getaddrinfo|JSON/i.test(String(error?.message || error)) ? NO_HUB : String(error.message || error);

/** What the page gets to know about a model. helper: the small one that runs beside it. */
const tidy = (model, pc, helper) => {
    const result = advisor.rateBoth(model, helper, pc);
    return {
        id: model.id, name: model.name, about: model.about, proof: model.proof || '', sizeGB: model.sizeGB, license: model.license || '', quant: model.quant || '', url: model.url || '',
        mainstream: model.mainstream !== false, uncensored: Boolean(model.uncensored), chat: model.chat, looks: Boolean(model.looks), suggest: Boolean(model.suggest), best: Boolean(model.best), role: model.role || '',
        fits: result.fits, level: result.level, text: advisor.explain(result), usage: advisor.usage(result)
    };
};

class LocalAi {
    /** @param {vscode.ExtensionContext} context */
    constructor(context, { ollama = new Ollama(), getJson = askHub, home = os.homedir(), built = BUILT } = {}) {
        this.getJson = getJson;
        this.built = built;
        this.offered = new Map(CATALOG.map(model => [model.id, model]));    // only these can be installed
        this.context = context;
        this.known = new Memory(path.join(context.globalStorageUri.fsPath, 'local-ai.json'), context.globalState);
        this.ollama = ollama;
        this.clients = new Set();
        this.store = new ChatStore(path.join(context.globalStorageUri.fsPath, 'local-chats.json'));
        this.models = [];
        this.servers = new Map();       // address: OpenAiServer
        this.engine = 'unknown';        // running, installed, missing
        this.chat = null;
        this.running = null;            // {chat, message, stop}
        this.view = 'chat';
        this.setup = { hardware: null, picks: [], helper: null, why: null, looking: false, searched: 0, tested: 0, offline: null, job: null, error: null, file: null, note: null };
        this.found = { picks: [], helper: null };       // the same with all details
        fim.useProcessor(this.known.get('localAi.helperOnProcessor', false));
        fim.learnStyles([...(built?.suggestions || []).map(entry => [ranking.read(entry).id, entry.style]), ...Object.entries(this.known.get('localAi.styles', {}))]);
        this.libraries = new LibraryContext(() => libraryFolders({ configFile: shared.findArduinoCliConfig(), fqbn: arduinoState.fqbn() }));
        const folder = path.join(home, '.arduinoIDE');
        this.power = new Power({ ollama, folder: path.join(folder, 'aiduino-local-ai'), program: ollamaSetup.program, models: () => this.wantedModels(), onChange: () => this.powerChanged() });
        // Known from the last time, so that the page is not empty while the local AI is off
        this.models = this.known.get('localAi.lastModels', []);
        this.begun = this.readHandover(path.join(folder, 'aiduino-setup.json')).catch(error => console.error('[AI.duino] Setup note:', error)).then(() => this.begin());
        context.subscriptions.push(liveSketch.onChange(() => this.sendSketch()), { dispose: () => this.store.saveNow() });
    }

    // ===== ON AND OFF =====

    option(name) {
        return vscode.workspace.getConfiguration('aiduino').get(name, true);
    }

    async setOption(name, value) {
        await vscode.workspace.getConfiguration('aiduino').update(name, value, vscode.ConfigurationTarget.Global);
    }

    /** Arduino IDE has opened */
    async begin() {
        const enabled = this.option('localAiEnabled');
        fim.pause(!enabled);
        await vscode.commands.executeCommand('setContext', 'aiduino.localAiHidden', !enabled);
        // Somebody has to have picked a model once, else there is nothing to start
        const picked = this.known.get('localAi.model') || this.option('localCompletionModel') || this.models.length;
        await this.power.open(Boolean(enabled && picked && this.option('localAiStartWithIde')));
        this.powerChanged();
    }

    /** What should be in the memory: the two models that are in use, or only the one for suggestions if there is no room for both */
    async wantedModels() {
        await this.refresh();
        if (!this.setup.hardware) await this.checkPc();
        const own = this.models.filter(model => model.engine === 'ollama'), chat = own.find(model => model.id === this.currentModel()?.id), small = own.find(model => model.id === this.suggestModel());
        const list = small && small !== chat && this.together?.level === 'none' ? [small] : [chat, small].filter(Boolean);
        return [...new Set(list)].map(model => ({ id: model.id, options: model === small ? fim.loadOptions() : { num_ctx: this.settings().context } }));
    }

    async switchOn() {
        if (!this.option('localAiEnabled')) await this.setOption('localAiEnabled', true);
        fim.pause(false);
        if (!await this.power.start() && !ollamaSetup.find()) await this.openSetup();
    }

    /** Suggestions must not load the model again when somebody wants the memory for something else */
    async powerChanged() {
        const { state } = this.power;
        fim.pause(state === 'off' || state === 'stopping' || !this.option('localAiEnabled'));
        this.onPower?.(state);
        this.sendState();
        if (state !== 'on' && state !== 'off') return;
        await this.refresh();
        // Slow although the PC has a good card: mostly an old driver
        const loaded = this.models.find(model => model.loaded && model.id === this.currentModel()?.id)?.loaded, { card } = this.setup.hardware ? advisor.budget(this.setup.hardware) : {};
        this.warning = state === 'on' && card && loaded?.on === 'processor' && this.currentModel()?.fit?.level !== 'none' && !this.currentModel()?.fit?.processor
            ? `The model runs on the processor and not on your ${card.name}. Update the driver of the graphics card, then restart Arduino IDE.` : '';
        this.onPower?.(state);
        fim.powerChanged();
        this.sendState();
    }

    /** What stopping would free, in GB */
    memory() {
        const loaded = this.models.filter(model => model.loaded).map(model => model.loaded);
        return { all: loaded.reduce((sum, one) => sum + one.sizeGB, 0), card: loaded.some(one => /graphics/.test(one.on)) };
    }

    // ===== PAGES =====

    /** @param {{post: Function, kind: string}} client */
    connect(client) {
        this.clients.add(client);
        return { dispose: () => this.clients.delete(client) };
    }

    send(message) {
        for (const client of this.clients) client.post(message);
    }

    sendState() {
        this.send(this.state());
    }

    sendSketch() {
        if (!this.running && !this.chat?.messages.length) this.followSketch();
        this.send({ type: 'sketch', sketch: this.sketchLabel() });
    }

    sketchLabel() {
        const editor = liveSketch.currentEditor();
        return { label: liveSketch.label(), name: editor ? path.basename(editor.document.uri.fsPath) : '', board: arduinoState.boardName() };
    }

    state() {
        const model = this.currentModel();
        return {
            type: 'state',
            view: this.view,
            engine: this.engine, power: this.power.state, warning: this.warning || '',
            models: this.models.map(({ id, engine, name, sizeGB, size, quant, chat, suggest, thinks, sees, loaded, server, fit }) =>
                ({ id, engine, name, sizeGB, size, quant, chat, suggest, thinks, sees, loaded, server, fit })),
            model: model && { id: model.id, engine: model.engine },
            suggestModel: this.suggestModel(),
            together: this.together || null,
            filters: this.filters(), withHelper: this.withHelper(),
            groups: this.store.groups(this.sketchFolder()),
            chat: this.chat && { id: this.chat.id, title: this.chat.title, sketch: this.chat.sketch, messages: this.chat.messages },
            busy: Boolean(this.running),
            busyHere: Boolean(this.running && this.running.chat === this.chat),
            sketch: this.sketchLabel(),
            settings: this.settings(),
            setup: this.setup,
            windows: process.platform === 'win32'
        };
    }

    // ===== SETTINGS AND MODELS =====

    settings() {
        return { ...SETTINGS, ...this.known.get('localAi.settings', {}) };
    }

    async setSetting(name, value) {
        if (!(name in SETTINGS) || typeof value !== typeof SETTINGS[name]) return;
        if (LIMITS[name]) value = Math.min(LIMITS[name][1], Math.max(LIMITS[name][0], value));
        await this.known.update('localAi.settings', { ...this.settings(), [name]: value });
        this.rateModels();
        this.sendState();
    }

    currentModel() {
        const wanted = this.known.get('localAi.model');
        const usable = this.models.filter(model => model.chat);
        return usable.find(model => model.id === wanted?.id && model.engine === wanted?.engine)
            || usable.find(model => model.loaded)
            // The strongest one that runs well here
            || usable.slice().sort((a, b) => (b.fit?.fits - a.fit?.fits) || (b.sizeGB || 0) - (a.sizeGB || 0))[0] || null;
    }

    /** Installed model that writes the ghost text, chosen like localFim.js does it */
    suggestModel() {
        const wanted = vscode.workspace.getConfiguration('aiduino').get('localCompletionModel', '') || '';
        return fim.pickModel(this.models.filter(model => model.engine === 'ollama').map(model => model.id), wanted);
    }

    /** The small model beside the chat model: the one that is installed, or the recommended one */
    helper() {
        const own = this.models.find(model => model.engine === 'ollama' && model.id === this.suggestModel());
        if (own && own.sizeGB <= advisor.HELPER_GB * 1.4) return { ...own, perToken: this.offered.get(own.id)?.perToken || 40, suggest: true, installed: true };
        return this.withHelper() ? this.found.helper : null;
    }

    withHelper() {
        return this.known.get('localAi.withHelper', true);
    }

    filters() {
        return { ...FILTERS, ...this.known.get('localAi.filters', {}) };
    }

    async setFilter(name, value) {
        if (name === 'helper') await this.known.update('localAi.withHelper', Boolean(value));
        else if (name in FILTERS) await this.known.update('localAi.filters', { ...this.filters(), [name]: Boolean(value) });
        else return;
        this.sendState();
        await this.findPicks();
    }

    async setSuggestModel(id) {
        await vscode.workspace.getConfiguration('aiduino').update('localCompletionModel', id, vscode.ConfigurationTarget.Global);
        this.rateModels();
    }

    async selectModel(id, engine) {
        await this.known.update('localAi.model', { id, engine });
        this.rateModels();
        this.sendState();
    }

    /** Look which programs are running and what they offer */
    async refresh() {
        const extra = vscode.workspace.getConfiguration('aiduino').get('localChatUrl', '').trim();
        const [version, others, loaded] = await Promise.all([this.ollama.version(), findServers(extra), this.ollama.loaded()]);
        this.engine = version ? 'running' : ollamaSetup.find() ? 'installed' : 'missing';
        // Switched off: the models are still on the disk
        const before = this.engine === 'missing' ? [] : this.known.get('localAi.lastModels', []);
        const own = version ? await this.ollama.models().catch(() => before) : before;
        if (version) await this.known.update('localAi.lastModels', own);
        this.servers = new Map(others.map(({ server }) => [server.url, server]));
        this.models = [
            ...own.map(model => ({ ...model, server: 'Ollama', loaded: loaded[model.id] || null })),
            ...others.flatMap(({ server, models }) => models.map(model => ({ ...model, server: server.name, loaded: null })))
        ];
        if (this.setup.hardware) this.rateModels();
        this.sendState();
    }

    /** Does each model fit here, and do the two that are in use fit together? */
    rateModels() {
        const { hardware: pc } = this.setup;
        if (!pc) return;
        const details = model => ({ perToken: this.offered.get(model.id)?.perToken, active: this.offered.get(model.id)?.active, sizeGB: model.sizeGB, id: model.id, installed: true });
        const helper = this.models.find(model => model.engine === 'ollama' && model.id === this.suggestModel());
        for (const model of this.models) {
            if (!model.sizeGB) continue;
            const result = advisor.rate(details(model), pc);
            model.fit = { fits: result.fits, level: result.level, text: advisor.explain(result), processor: result.on === 'cpu' };
        }
        const chat = this.currentModel();
        this.together = null;
        let processor = false;
        if (chat?.engine === 'ollama' && helper && chat.id !== helper.id) {
            const result = advisor.canHoldTwo(pc) ? advisor.rateBoth(details(chat), details(helper), pc) : { fits: false, level: 'none', why: 'both' };
            processor = result.level !== 'none' && result.on === 'gpu' && result.helperOn === 'cpu';
            this.together = { level: result.level, usage: advisor.usage(result), text: result.level === 'none' ? 'Not enough memory for both at once. They take turns, and each change takes seconds.' : 'Both stay in memory and work at the same time' };
        }
        fim.useProcessor(processor);
        fim.useContext(chat && helper && chat.id === helper.id ? this.settings().context : 0);
        this.known.update('localAi.helperOnProcessor', processor);
    }

    // ===== SETUP =====

    async checkPc() {
        const pc = await hardware.detect();
        pc.ollama = this.engine === 'running' || this.engine === 'installed';
        this.setup.hardware = pc;
        this.rateModels();
        const { picks, helper, why } = advisor.recommend(pc, CATALOG, { helper: this.wantedHelper() });
        Object.assign(this.setup, { parts: advisor.describeHardware(pc), why, oldDriver: pc.gpus.some(gpu => gpu.note === 'driver') });
        // Until Hugging Face has answered, and if it does not
        if (!this.setup.searched) this.showPicks(picks, helper);
        this.rateModels();
        this.sendState();
    }

    async openSetup() {
        this.view = 'setup';
        this.setup.error = this.setup.note = null;
        this.sendState();
        await this.refresh();
        await this.checkPc();
        await this.findPicks();
    }

    /** For recommend(): the installed one, false for none, undefined for "choose one" */
    wantedHelper() {
        const helper = this.helper();
        return helper?.installed ? helper : this.withHelper() ? undefined : false;
    }

    showPicks(picks, helper) {
        const { setup } = this, own = this.helper()?.installed;
        this.found = { picks, helper: own ? null : helper };
        this.offer([...picks, ...(helper && !own ? [helper] : [])]);
        setup.picks = picks.map(model => tidy(model, setup.hardware, helper));
        // The offer stays on the page when somebody has switched it off
        if (own || helper || this.withHelper()) setup.helper = this.found.helper && { id: helper.id, name: helper.name, sizeGB: helper.sizeGB, about: helper.about };
    }

    /** The best models of Hugging Face for this PC, with the filters of the page */
    async findPicks() {
        const { setup } = this, mine = this.asking = (this.asking || 0) + 1;
        if (!setup.hardware) return;
        setup.looking = true;
        this.sendState();
        try {
            const { picks, helper, why, searched, tested, exam, offline = null } = await ranking.recommend(setup.hardware, this.getJson, { ...this.filters(), helper: this.wantedHelper() }, this.built);
            if (mine !== this.asking) return;       // a filter was clicked in the meantime
            this.showPicks(picks, helper);
            Object.assign(setup, { searched: searched || exam?.tested, tested, exam, offline, why });
        } catch (error) {
            if (mine !== this.asking) return;
            setup.offline = hubProblem(error);
        }
        setup.looking = false;
        this.sendState();
    }

    offer(models) {
        for (const model of models) this.offered.set(model.id, model);
        // How a model wants to be asked for suggestions, for the next start too
        const styles = models.filter(model => model.style).map(model => [model.id, model.style]);
        if (!styles.length) return;
        fim.learnStyles(styles);
        this.known.update('localAi.styles', { ...this.known.get('localAi.styles', {}), ...Object.fromEntries(styles) });
    }

    /** Question of the search box. The answer goes only to the page that has asked. */
    async searchModels({ ask, text, from }, client) {
        const answer = { type: 'found', ask };
        try {
            if (!this.setup.hardware) await this.checkPc();
            const helper = this.helper();
            const found = await hub.search(String(text || '').slice(0, 200), this.setup.hardware, this.getJson, { ...this.filters(), helper, from: Number(from) || 0 });
            this.offer(found.models);
            Object.assign(answer, { models: found.models.map(model => tidy(model, this.setup.hardware, helper)), more: found.more, hidden: found.hidden });
        } catch (error) {
            answer.error = hubProblem(error);
        }
        client.post(answer);
    }

    /** One thing at a time, with progress and a way to stop it */
    async job(title, work) {
        if (this.setup.job) return false;
        const stop = new AbortController();
        const job = this.setup.job = { title, text: 'Starting', done: 0, total: 0 };
        this.stopJob = () => stop.abort();
        this.setup.error = this.setup.note = null;
        this.sendState();
        const started = { time: 0, done: 0, text: '' };
        try {
            await work({
                signal: stop.signal,
                onProgress: ({ done, total, text }) => {
                    if (text !== started.text) Object.assign(started, { time: Date.now(), done, text });
                    const perSecond = (done - started.done) / Math.max(1, (Date.now() - started.time) / 1000);
                    const left = total > done && perSecond > 0 && Date.now() - started.time > 3000 ? (total - done) / perSecond : null;
                    Object.assign(job, { done, total, text, left, rate: total > done && Date.now() - started.time > 2000 ? perSecond : 0 });
                    this.send({ type: 'job', job });
                }
            });
            return true;
        } catch (error) {
            this.setup.error = stop.signal.aborted ? null : friendly(error);
            this.setup.note = stop.signal.aborted ? 'Stopped.' : null;
            return false;
        } finally {
            this.setup.job = null;
            this.stopJob = null;
            await this.refresh();
        }
    }

    /** Get Ollama running, install it if it is missing. @returns {Promise<boolean>} */
    async ensureOllama(options) {
        if (await this.power.server(options.signal)) return true;
        if (options.signal.aborted) return false;
        if (ollamaSetup.find()) throw new Error('Ollama is installed but does not start. Restart the PC, then try again.');
        if (process.platform !== 'win32') {
            await vscode.env.openExternal(vscode.Uri.parse(ollamaSetup.PAGE_URL));
            options.onProgress({ done: 0, total: 0, text: 'Install Ollama from the page that opened. This goes on by itself afterwards.' });
            if (await ollamaSetup.waitUntilRunning(this.ollama, 15 * 60 * 1000, options.signal)) return true;
            throw new Error('Ollama did not start. Install it from ollama.com, then try again.');
        }
        if (await ollamaSetup.install(this.ollama, options) && await this.power.server(options.signal)) return true;
        throw new Error('Ollama was installed but does not answer. Restart the PC, then try again.');
    }

    /** The model for the chat, and the small one for suggestions if it is ticked and not there yet */
    async install(id) {
        const model = this.offered.get(id);
        if (!model) return;
        const helper = this.withHelper() && !this.helper()?.installed && this.found.helper?.id !== id ? this.found.helper : null;
        const all = [model, helper].filter(Boolean);
        let ready = 0;
        await this.job(`Installing ${model.name}`, async options => {
            await this.ensureOllama(options);
            for (const one of all) {
                options.signal.throwIfAborted();
                this.setup.job.title = `Installing ${one.name}${all.length > 1 ? ` (${ready + 1} of 2)` : ''}`;
                await this.ollama.download(one.id, options, one);
                ready++;
            }
        });
        if (!ready) return;
        // Also if only the first one is done: it can be used
        const { error } = this.setup;
        if (ready > 1) await this.setSuggestModel(helper.id);
        await this.useNewModel(id, model.name, { chat: model.chat, suggest: !helper && model.suggest && this.quickEnough(model), helper: ready > 1 ? helper.name : '' });
        if (error) { this.setup.error = error; this.sendState(); }
    }

    /** Only the small one, for people who have a chat model already */
    async installHelper() {
        const { helper } = this.found;
        if (!helper) return;
        const done = await this.job(`Installing ${helper.name}`, async options => {
            await this.ensureOllama(options);
            options.signal.throwIfAborted();
            await this.ollama.download(helper.id, options, helper);
        });
        if (!done) return;
        await this.setSuggestModel(helper.id);
        this.setup.note = `${helper.name} is ready and writes the suggestions while you type.`;
        await this.findPicks();
    }

    /** The setup window leaves a note about the model that it has installed */
    async readHandover(file) {
        let note;
        try {
            note = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
            fs.unlinkSync(file);
        } catch { return; }
        if (typeof note.model === 'string') {
            if (note.chat) await this.selectModel(note.model, 'ollama');
            if (note.suggest) await this.setSuggestModel(note.model);
        }
        if (typeof note.suggestModel === 'string') await this.setSuggestModel(note.suggestModel);
        if (typeof note.start === 'boolean') await this.setOption('localAiStartWithIde', note.start);
        if (typeof note.enabled === 'boolean') await this.setOption('localAiEnabled', note.enabled);
    }

    quickEnough(model) {
        return !this.setup.hardware || advisor.canSuggest({ ...model, suggest: true, ...advisor.rate({ ...model, installed: true }, this.setup.hardware) });
    }

    /** After a download: use it for the chat, and for suggestions if nothing does that yet */
    async useNewModel(id, name, { chat, suggest, force = false, helper = '' }) {
        const uses = [];
        if (chat) { await this.selectModel(id, 'ollama'); uses.push('the chat'); }
        if (suggest && (force || !this.suggestModel() || this.suggestModel() === id)) { await this.setSuggestModel(id); uses.push('suggestions while you type'); }
        this.setup.note = `${name} is ready${uses.length ? ` and used for ${uses.join(' and ')}` : ''}.${helper ? ` ${helper} writes the suggestions while you type.` : ''}`;
        if (chat) this.view = 'chat';
        this.sendState();
    }

    /** Step 1 of an own model: pick the file and show what it is */
    async pickFile() {
        const [uri] = await vscode.window.showOpenDialog({
            title: 'Pick a model file (.gguf)', openLabel: 'Use this model', canSelectMany: false, filters: { 'Model files': ['gguf'] }
        }) || [];
        if (uri) await this.readFile(uri.fsPath);
    }

    async readFile(file) {
        this.setup.error = this.setup.note = this.setup.file = null;
        try {
            const info = await gguf.read(file);
            if (!this.setup.hardware) await this.checkPc();
            const result = advisor.rate({ ...info, installed: false }, this.setup.hardware);
            this.fileInfo = info;
            this.setup.file = {
                name: info.name, sizeGB: info.sizeGB, quant: info.quant, size: info.size,
                // A file that says nothing about itself is offered for the chat
                chat: info.chat || !info.suggest, suggest: info.suggest, canSuggest: info.suggest, plain: !info.chat && !info.suggest,
                fits: result.fits, level: result.level, text: advisor.explain(result), usage: advisor.usage(result), blocked: !result.fits && result.why === 'disk'
            };
        } catch (error) {
            this.setup.error = friendly(error);
        }
        this.sendState();
    }

    /** Step 2: give it to Ollama */
    async addFile({ chat, suggest }) {
        const info = this.fileInfo;
        if (!info) return;
        let id = null;
        const done = await this.job(`Adding ${info.name}`, async options => {
            await this.ensureOllama(options);
            options.signal.throwIfAborted();
            id = await this.ollama.addFile(info, options);
        });
        if (!done) return;
        this.fileInfo = this.setup.file = null;
        await this.useNewModel(id, info.name, { chat: Boolean(chat), suggest: Boolean(suggest), force: true });
    }

    async removeModel(id) {
        try {
            await this.ollama.remove(id);
        } catch (error) {
            this.setup.error = friendly(error);
        }
        await this.refresh();
    }

    // ===== CHAT =====

    sketchFolder() {
        const editor = liveSketch.currentEditor();
        return editor ? path.dirname(editor.document.uri.fsPath) : '';
    }

    sketchInfo() {
        const folder = this.sketchFolder();
        return { folder, name: folder ? path.basename(folder) : '' };
    }

    /** Show the last chat of the sketch that is open */
    followSketch() {
        const latest = this.store.latest(this.sketchFolder());
        if (latest && latest !== this.chat) { this.chat = latest; this.sendState(); }
    }

    /** Everything the model should know about the sketch */
    readSketch() {
        const editor = liveSketch.currentEditor();
        if (!editor) return null;
        const { document, selection } = editor;
        const folder = path.dirname(document.uri.fsPath);
        const text = document.getText();
        const tabs = vscode.workspace.textDocuments
            .filter(other => other !== document && other.uri.scheme === 'file' && path.dirname(other.uri.fsPath) === folder && SKETCH_FILE.test(other.uri.fsPath))
            .map(other => ({ name: path.basename(other.uri.fsPath), text: other.getText() }));
        let libraries = [];
        try { libraries = this.libraries.describe(text, 2000); } catch (error) { console.error('[AI.duino] Reading libraries:', error); }
        // Small models miss what the pin checker is sure about
        const problems = vscode.languages.getDiagnostics(document.uri).filter(mark => mark.source === 'Pin checker')
            .slice(0, 5).map(mark => `Line ${mark.range.start.line + 1}: ${mark.message}`);
        return {
            name: path.basename(document.uri.fsPath), text, line: selection.active.line, tabs, libraries, problems,
            selection: selection.isEmpty ? '' : document.getText(selection), board: arduinoState.boardName()
        };
    }

    newChat() {
        if (this.chat && !this.chat.messages.length) return;
        this.chat = null;
        this.view = 'chat';
        this.sendState();
    }

    openChat(id) {
        this.chat = this.store.get(id) || this.chat;
        this.view = 'chat';
        this.sendState();
    }

    deleteChat(id) {
        if (this.running?.chat.id === id) this.running.stop();
        this.store.remove(id);
        if (this.chat?.id === id) this.chat = null;
        this.sendState();
    }

    /**
     * Ask the model
     * @param {string} text - Question
     * @param {Object} options - {title: name of the chat, fresh: start a new chat, shown: short text for the page, sketch: always send the sketch}
     */
    async ask(text, { title = '', fresh = false, shown = '', sketch = false, pictures = [] } = {}) {
        pictures = (Array.isArray(pictures) ? pictures : []).slice(0, MAX_PICTURES);
        text = String(text || '').trim() || (pictures.length ? 'What is in this picture?' : '');
        if (!text || this.running) return;
        this.view = 'chat';
        if (!this.currentModel()) await this.refresh();
        const model = this.currentModel();
        if (!model) { await this.openSetup(); return; }
        // A question is a good reason to start it
        if (model.engine === 'ollama' && this.power.state !== 'on') { this.toast('Starting the local AI'); await this.switchOn(); }
        if (pictures.length && model.sees === false) { this.toast(`${model.name} cannot see pictures. Pick another model at the top.`, true); return; }
        // Stay with this one, also when another model is in memory
        await this.known.update('localAi.model', { id: model.id, engine: model.engine });
        if (fresh || !this.chat) {
            this.chat = this.store.create(this.sketchInfo());
        }
        const names = pictures.map(picture => this.store.addPicture(picture)).filter(Boolean);
        this.store.add(this.chat, { role: 'user', content: text, ...(title && { title }), ...(shown && { shown }), ...(names.length && { pictures: names }) });
        await this.answer(model, sketch);
    }

    async answer(model, sketch = false) {
        const { chat } = this;
        const settings = this.settings();
        const messages = build({ messages: chat.messages, sketch: settings.sketch || sketch ? this.readSketch() : null, context: settings.context, sees: model.sees !== false })
            .map(message => message.pictures ? { ...message, pictures: message.pictures.map(name => this.store.picture(name)).filter(Boolean) } : message);
        const message = this.store.add(chat, { role: 'assistant', content: '', model: model.name });
        const stop = new AbortController();
        this.running = { chat, message, stop: () => stop.abort() };
        this.sendState();

        let timer = null;
        const flush = () => {
            timer = null;
            this.send({ type: 'words', chat: chat.id, content: message.content, thinking: message.thinking || '' });
        };
        const later = () => { timer ??= setTimeout(flush, CHUNK_MS); };
        const engine = model.engine === 'ollama' ? this.ollama : this.servers.get(model.engine);
        try {
            if (!engine) throw new Error('ECONNREFUSED');
            const result = await engine.chat({
                model, messages, temperature: settings.temperature, context: settings.context, think: settings.think, signal: stop.signal,
                onText: words => { message.content += words; later(); },
                onThinking: words => { message.thinking = (message.thinking || '') + words; later(); }
            });
            message.perSecond = result.perSecond;
            message.words = result.words;
            message.waited = result.waited;
            if (result.cut) message.cut = true;
            if (!message.content.trim()) message.error = 'The model gave no answer. Ask again or try another model.';
        } catch (error) {
            if (stop.signal.aborted) message.stopped = true;
            else message.error = friendly(error);
        } finally {
            clearTimeout(timer);
            this.running = null;
            this.store.touch(chat);
            this.sendState();
            // Shows that the model is in memory now
            if (model.engine === 'ollama') {
                const loaded = await this.ollama.loaded();
                for (const entry of this.models) if (entry.engine === 'ollama') entry.loaded = loaded[entry.id] || null;
                this.sendState();
            }
        }
    }

    /** Ask the last question again */
    async retry() {
        const messages = this.chat?.messages;
        if (!messages?.length || this.running) return;
        if (messages[messages.length - 1].role === 'assistant') messages.pop();
        const model = this.currentModel();
        if (model && messages[messages.length - 1]?.role === 'user') await this.answer(model);
        else this.sendState();
    }

    /** @returns {Promise<string>} what happened, for the page */
    async insert(code) {
        const editor = liveSketch.currentEditor();
        if (!editor) return this.toast('Open a sketch first.', true);
        const { document } = editor;
        const eol = document.eol === vscode.EndOfLine.CRLF;
        const source = document.getText();
        // place() counts with single line ends, Windows files have two characters there
        const plain = eol ? source.replace(/\r\n/g, '\n') : source;
        const offset = position => document.offsetAt(position) - (eol ? position.line : 0);
        const result = place(plain, String(code), { start: offset(editor.selection.start), end: offset(editor.selection.end) });
        if (result.problem) {
            await vscode.env.clipboard.writeText(String(code));
            return this.toast(`${result.problem} It is copied instead.`, true);
        }
        const lines = [0];
        for (let i = 0; i < plain.length; i++) if (plain[i] === '\n') lines.push(i + 1);
        const position = at => {
            let low = 0, high = lines.length - 1;
            while (low < high) { const mid = (low + high + 1) >> 1; if (lines[mid] <= at) low = mid; else high = mid - 1; }
            return new vscode.Position(low, at - lines[low]);
        };
        const edit = new vscode.WorkspaceEdit();
        edit.set(document.uri, result.edits.map(({ start, end, text }) => new vscode.TextEdit(new vscode.Range(position(start), position(end)), text)));
        if (!await vscode.workspace.applyEdit(edit)) return this.toast('Arduino IDE did not accept the change.', true);
        const shown = position(result.edits[0].start);
        editor.revealRange(new vscode.Range(shown, shown), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
        return this.toast(`${result.done} in ${path.basename(document.uri.fsPath)}. Ctrl+Z in the sketch undoes it.`);
    }

    toast(text, bad = false) {
        this.send({ type: 'toast', text, bad });
        return text;
    }

    // ===== MESSAGES FROM THE PAGE =====

    async handle(message, client) {
        switch (message?.type) {
            case 'ready':
                client.post(this.state());
                if (this.theme && client.kind === 'window') client.post({ type: 'theme', ...this.theme });
                await this.refresh();
                if (!this.chat) this.followSketch();
                // Nothing to chat with: show the setup right away
                if (!this.models.some(model => model.chat) && this.view === 'chat' && !this.chat) await this.openSetup();
                else if (!this.setup.hardware) await this.checkPc();
                break;
            case 'theme':
                this.theme = { variables: message.variables, kind: message.kind };
                for (const other of this.clients) if (other.kind === 'window') other.post({ type: 'theme', ...this.theme });
                break;
            case 'ask': await this.ask(message.text, { pictures: message.pictures }); break;
            case 'picture': {
                const picture = this.store.picture(message.name);
                client.post({ type: 'picture', name: message.name, url: picture ? `data:${picture.kind};base64,${picture.data}` : '' });
                break;
            }
            case 'filter': await this.setFilter(message.name, message.value); break;
            case 'stop': this.running?.stop(); break;
            case 'retry': await this.retry(); break;
            case 'newChat': this.newChat(); break;
            case 'openChat': this.openChat(message.id); break;
            case 'deleteChat': this.deleteChat(message.id); break;
            case 'renameChat': this.store.rename(message.id, String(message.title || '')); this.sendState(); break;
            case 'selectModel': await this.selectModel(message.id, message.engine); break;
            case 'setting': await this.setSetting(message.name, message.value); break;
            case 'insert': await this.insert(message.code); break;
            case 'copy': await vscode.env.clipboard.writeText(String(message.text || '')); break;
            case 'openSetup':
                if (message.pictures) await this.known.update('localAi.filters', { ...this.filters(), pictures: true });
                await this.openSetup();
                break;
            case 'installHelper': await this.installHelper(); break;
            case 'closeSetup': this.view = 'chat'; this.setup.note = this.setup.error = null; this.sendState(); break;
            case 'install': await this.install(message.id); break;
            case 'power': await (message.on ? this.switchOn() : this.power.stop()); break;
            case 'startOllama': await this.switchOn(); break;
            case 'noThanks': await this.setOption('localAiEnabled', false); break;
            case 'searchModels': await this.searchModels(message, client); break;
            case 'stopJob': this.stopJob?.(); break;
            case 'pickFile': await this.pickFile(); break;
            case 'dropFile': this.fileInfo = this.setup.file = null; this.sendState(); break;
            case 'addFile': await this.addFile(message); break;
            case 'removeModel': await this.removeModel(message.id); break;
            case 'useForSuggestions': await this.setSuggestModel(message.id); this.sendState(); break;
            case 'openWindow': await vscode.commands.executeCommand('aiduino.localAi.openWindow'); break;
            case 'openLink':
                if (/^https:\/\//.test(message.url)) await vscode.env.openExternal(vscode.Uri.parse(message.url));
                break;
        }
    }
}

module.exports = { LocalAi, friendly };
