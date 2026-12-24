/*
 * AI.duino Local - Smarter suggestion list ("Editor Quick Suggestions")
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Adds three things to the list of the IDE:
 *   - corrections: names that were meant when a letter is wrong
 *   - one line from the local model at the top (★), always built on a real name
 *   - all names when the language server is silent (no board selected, sketch has errors)
 * The model is never waited for. Its line appears as soon as it is ready.
 */

"use strict";

const vscode = require('vscode');
const path = require('path');
const shared = require('../../shared');
const fuzzy = require('./fuzzy');
const fim = require('../inlineCompletion/localFim');
const { contextAt } = require('./symbols');

const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;
const TYPING_BREAK = 120;       // ms without a key before the model is asked
const PROBE_WAIT = 600;         // ms until a language server without answer counts as busy
// Check again whether the language server answers. While it is silent this shows words twice once, so rarely.
const PROBE_AGE = { answers: 60000, silent: 300000 };
const LOOK_AGAIN = 40;          // ms after a key: did the editor ask by itself?
const REFRESH_LIMIT = 2500;     // ms after the last key in which the list may be refreshed
const MAX_CACHE = 60;
const KINDS = {
    function: vscode.CompletionItemKind.Function,
    method: vscode.CompletionItemKind.Method,
    variable: vscode.CompletionItemKind.Variable,
    object: vscode.CompletionItemKind.Variable,
    constant: vscode.CompletionItemKind.Constant,
    keyword: vscode.CompletionItemKind.Keyword,
    class: vscode.CompletionItemKind.Class,
    file: vscode.CompletionItemKind.File
};

class SmartSuggest {
    /** @param {LocalCompletion} local - Shares the model, the libraries and the checks */
    constructor(local) {
        this.local = local;
        this.server = { state: 'unknown', time: 0, probe: 0 };  // state of the language server: unknown, answers, silent
        this.lines = new Map();     // code before the word -> line of the model
        this.pending = null;        // {key, abort}
        this.shown = null;          // {uri, version, offset}: last request of the editor
        this.lookTimer = null;
        this.typedAt = 0;
        this.disposables = [];
    }

    isEnabled() {
        return vscode.workspace.getConfiguration('aiduino').get('smartSuggest', true);
    }

    register() {
        // Asked together with the language server
        this.disposables.push(vscode.languages.registerCompletionItemProvider(
            [{ scheme: 'file', pattern: '**/*.{ino,cpp,c,h,hpp}' }],
            { provideCompletionItems: (document, position, token, context) => this.provide(document, position, token, context, false) },
            '.', '>', '<'
        ));
        // Asked only if nobody else has an answer
        this.disposables.push(vscode.languages.registerCompletionItemProvider(
            '*',
            { provideCompletionItems: (document, position, token, context) => this.provide(document, position, token, context, true) },
            '.', '>', '<'
        ));
        this.disposables.push(vscode.workspace.onDidSaveTextDocument(() => {
            if (this.server.state === 'answers') this.server.time = 0;
        }));
        this.disposables.push(vscode.workspace.onDidChangeTextDocument(event => this.onTyping(event)));
        // A new board starts the language server again
        const watcher = shared.onBoardChange?.(() => { this.server.state = 'unknown'; });
        if (watcher?.dispose) this.disposables.push(watcher);
    }

    async provide(document, position, token, trigger, isFallback) {
        if (!this.isEnabled() || document.uri.scheme !== 'file' || !SKETCH_FILE.test(document.uri.fsPath)) return undefined;
        try {
            return this.build(document, position, token, trigger, isFallback);
        } catch (error) {
            console.error('[AI.duino] Suggestions:', error);
            return undefined;
        }
    }

    /**
     * While the language server answers, the editor filters its list by itself and does not
     * ask again. So look after every typed letter whether there is something to add.
     */
    onTyping({ document, contentChanges }) {
        clearTimeout(this.lookTimer);
        this.typedAt = Date.now();
        const editor = vscode.window.activeTextEditor;
        if (!this.isEnabled() || editor?.document !== document || !SKETCH_FILE.test(document.uri.fsPath)) return;
        // One typed letter; no pasted code, no accepted suggestion
        if (contentChanges.length !== 1 || !/^\w$/.test(contentChanges[0].text) || contentChanges[0].rangeLength) return;
        const offset = contentChanges[0].rangeOffset + 1;
        const { version } = document;
        this.lookTimer = setTimeout(() => {
            const quick = vscode.workspace.getConfiguration('editor').get('quickSuggestions');
            if (!(quick === true || quick?.other === true || quick?.other === 'on')) return;
            if (document.version !== version || this.shown?.version === version) return;
            try {
                const found = this.analyse(document, offset);
                if (!found || !found.context.word) return;
                this.shown = { uri: document.uri.toString(), version, offset };
                if (this.additions(document, found).length) this.refresh(document);
            } catch (error) {
                console.error('[AI.duino] Suggestions:', error);
            }
        }, LOOK_AGAIN);
    }

    /** Word at the cursor and the names that fit */
    analyse(document, offset) {
        const text = document.getText();
        const context = contextAt(text.slice(0, offset));
        if (!context) return null;
        const { word } = context;
        const start = offset - word.length;
        // The word under the cursor may be a typo, so it must not become a suggestion itself
        const source = text.slice(0, start) + text.slice(offset);
        const symbols = this.local.symbolsAt(document, source, context);
        const natural = word ? fuzzy.matches(word, symbols) : [...symbols].sort((a, b) => (b.weight || 0) - (a.weight || 0));
        const hasPrefix = word ? fuzzy.hasPrefixMatch(word, symbols) : symbols.length > 0;
        const fixes = hasPrefix ? [] : fuzzy.corrections(word, symbols).map(fix => fix.symbol);
        return { context, word, start, offset, source, natural, hasPrefix, fixes, nextChar: text[offset] || '' };
    }

    /** What the language server cannot offer: the line of the model and corrections */
    additions(document, { context, word, start, offset, source, natural, fixes, nextChar }) {
        const range = new vscode.Range(document.positionAt(start), document.positionAt(offset));
        const line = context.kind === 'include' ? null
            : this.modelLine(document, source, start, word, fixes[0] || natural[0], offset);
        return [
            ...(line ? [this.lineItem(line, word, range)] : []),
            ...fixes.map((symbol, index) => this.symbolItem(symbol, range, nextChar, `1${index}`, word))
        ];
    }

    build(document, position, token, trigger, isFallback) {
        const offset = document.offsetAt(position);
        const found = this.analyse(document, offset);
        if (!found) return undefined;
        const { context, word, start, natural, hasPrefix, fixes, nextChar } = found;
        if (!word && trigger?.triggerCharacter && context.kind === 'name') return undefined;

        // Nothing for a mistyped word is normal, nothing for the start of a known name is not
        if (isFallback && hasPrefix) this.server = { state: 'silent', time: Date.now(), probe: 0 };
        else if (!isFallback && hasPrefix && this.needsProbe(token)) return undefined;

        const items = this.additions(document, found);
        if (isFallback || this.server.state === 'silent') {
            const range = new vscode.Range(document.positionAt(start), position);
            const known = new Set(fixes);
            natural.filter(symbol => !known.has(symbol)).slice(0, 80)
                .forEach((symbol, index) => items.push(this.symbolItem(symbol, range, nextChar, `2${String(index).padStart(3, '0')}`)));
        }
        this.shown = { uri: document.uri.toString(), version: document.version, offset };
        // Incomplete: ask again with every letter, because corrections depend on all of them
        return items.length ? new vscode.CompletionList(items, true) : undefined;
    }

    /**
     * The editor asks all providers of a kind at once and the fallback only if they have nothing.
     * So staying quiet once shows whether the language server answers.
     * @returns {boolean} true to stay quiet this time
     */
    needsProbe(token) {
        const now = Date.now();
        if (this.server.state !== 'unknown' && now - this.server.time < PROBE_AGE[this.server.state]) return false;
        const probe = this.server.probe = now;
        setTimeout(() => {
            if (this.server.probe !== probe || token.isCancellationRequested) return;
            this.server = { state: 'answers', time: Date.now(), probe: 0 };
        }, PROBE_WAIT);
        return true;
    }

    symbolItem(symbol, range, nextChar, sortText, typed = null) {
        const item = new vscode.CompletionItem(symbol.name, KINDS[symbol.kind] ?? vscode.CompletionItemKind.Text);
        item.range = range;
        item.sortText = sortText;
        item.detail = typed ? `Did you mean ${symbol.detail || symbol.name}?` : symbol.detail || undefined;
        if (symbol.doc) item.documentation = new vscode.MarkdownString(symbol.doc);
        // The editor filters by letters in order. With the typed word as filter the correction passes.
        if (typed) item.filterText = typed;
        if ((symbol.kind === 'function' || symbol.kind === 'method') && nextChar !== '(') {
            const names = parameterNames(symbol.parameters || '');
            item.insertText = new vscode.SnippetString(`${symbol.name}(${names.map((name, index) => `\${${index + 1}:${name}}`).join(', ')})$0`);
        }
        return item;
    }

    lineItem(line, word, range) {
        const item = new vscode.CompletionItem(`★ ${line}`, vscode.CompletionItemKind.Event);
        item.insertText = line;
        item.filterText = word || line;
        item.sortText = '0';
        item.range = range;
        item.preselect = true;
        item.detail = 'Local AI model';
        return item;
    }

    /**
     * Line of the model for this position, null if it is not ready yet.
     * The model is asked from the start of the word, without the typed letters. So a typo
     * cannot confuse it, and one answer is enough for the whole word.
     */
    modelLine(document, source, start, word, best, offset) {
        const { prefix, suffix } = fim.splitAtCursor(source, start);
        if (!this.local.isReady() || !fim.isGoodPosition(`${prefix}x`, suffix)) return null;
        const before = prefix.slice(prefix.lastIndexOf('\n') + 1);
        const fits = line => {
            const name = line.match(/^[A-Za-z_]\w*/)?.[0];
            if (!word) return Boolean(name);
            return Boolean(name) && (name.toLowerCase().startsWith(word.toLowerCase())
                || (word.length > 2 && fuzzy.typoDistance(word, name) < Infinity));
        };

        const free = this.lines.get(this.key(prefix, suffix));
        if (free && fits(free)) return free === word ? null : free;
        if (free === undefined) {
            // On an empty line the ghost text already does this
            if (word || before.trim()) this.ask(document, { prefix, suffix, source, offset, name: '' });
            return null;
        }
        // The model had another idea. Give it the name that was meant and let it finish the line.
        if (word.length < 3 || !best) return null;
        const built = this.lines.get(this.key(prefix + best.name, suffix));
        if (built === undefined) {
            this.ask(document, { prefix, suffix, source, offset, name: best.name });
            return null;
        }
        return built && built !== best.name ? built : null;
    }

    key(prefix, suffix) {
        return `${prefix.slice(-600)}\u0000${suffix.slice(0, 200)}`;
    }

    /** Ask the model in the background and refresh the list when the answer fits */
    ask(document, { prefix, suffix, source, offset, name }) {
        const key = this.key(prefix + name, suffix);
        if (this.pending?.key === key) return;
        this.pending?.abort();
        let cancel = null;
        const pending = this.pending = {
            key,
            aborted: false,
            abort() {
                this.aborted = true;
                clearTimeout(timer);
                cancel?.();
            }
        };
        const timer = setTimeout(async () => {
            const answer = await this.local.predictLine(document, {
                prefix: prefix + name, suffix, source, onCancel: abort => { cancel = abort; }
            });
            if (this.pending === pending) this.pending = null;
            if (pending.aborted || answer === null) return;
            if (this.lines.size >= MAX_CACHE) this.lines.delete(this.lines.keys().next().value);
            this.lines.set(key, name ? (answer ? name + answer : '') : answer);
            this.refresh(document);
        }, TYPING_BREAK);
    }

    /** Show the list again, but only if the cursor has not moved since */
    refresh(document) {
        const editor = vscode.window.activeTextEditor;
        const { shown } = this;
        if (!shown || editor?.document !== document || shown.uri !== document.uri.toString() || shown.version !== document.version) return;
        if (document.offsetAt(editor.selection.active) !== shown.offset) return;
        // Late answers wait for the next letter: the user may be choosing from the list by now
        if (Date.now() - this.typedAt > REFRESH_LIMIT) return;
        // The editor ignores the second command while the list is open
        Promise.resolve(vscode.commands.executeCommand('hideSuggestWidget'))
            .catch(() => {})
            .then(() => vscode.commands.executeCommand('editor.action.triggerSuggest'));
    }

    dispose() {
        clearTimeout(this.lookTimer);
        this.pending?.abort();
        this.disposables.forEach(disposable => disposable.dispose());
    }
}

/** Names for the fields that Tab jumps through; parameters with a default value are left out */
function parameterNames(parameters) {
    if (!parameters.trim() || parameters.trim() === 'void') return [];
    return parameters.split(',')
        .filter(parameter => !parameter.includes('='))
        .map(parameter => parameter.replace(/\[.*?\]|[()*&]/g, ' ').trim().split(/\s+/).pop() || 'value')
        .map(name => name.replace(/\W/g, '') || 'value');
}

/** The list is switched off in a new Arduino IDE. Ask once whether to switch it on. */
async function offerQuickSuggestions(globalState) {
    const editor = vscode.workspace.getConfiguration('editor');
    const current = editor.get('quickSuggestions');
    const isOn = current === true || current?.other === true || current?.other === 'on';
    if (isOn || globalState?.get('aiduino.quickSuggestionsAnswered')) return;
    const choice = await vscode.window.showInformationMessage(
        'The suggestion list is off in Arduino IDE. Show it while you type?', 'Not now', 'Turn on');
    // A notification that just disappeared is no answer
    if (!choice) return;
    await globalState?.update('aiduino.quickSuggestionsAnswered', true);
    if (choice === 'Turn on') {
        await editor.update('quickSuggestions', { other: true, comments: false, strings: false }, vscode.ConfigurationTarget.Global);
    }
}

module.exports = { SmartSuggest, offerQuickSuggestions, parameterNames };
