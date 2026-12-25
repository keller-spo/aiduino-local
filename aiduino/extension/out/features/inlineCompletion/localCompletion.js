/*
 * AI.duino Local - Ghost text from a model on this computer
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Keeps the state between key strokes for localFim.js: which server is used,
 * the last suggestion, and the status bar item.
 */

"use strict";

const vscode = require('vscode');
const path = require('path');
const fim = require('./localFim');
const shared = require('../../shared');
const { LibraryContext, libraryFolders, coreHeaders } = require('./libraryContext');
const { ExampleFinder, findForeign } = require('./arduinoOnly');
const { SymbolIndex } = require('../smartSuggest/symbols');

const RETRY_MS = 15000;     // after a failed search, look for the server again
const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;

class LocalCompletion {
    constructor() {
        this.server = null;
        this.serverError = null;
        this.failedAt = 0;
        this.searching = null;
        this.last = null;   // {uri, prefix, suffix, text}
        this.nothing = null; // same without text: the model had no usable idea there
        this.steps = new Map(); // place -> the likely words there
        const places = () => ({ configFile: shared.findArduinoCliConfig(), fqbn: shared.detectArduinoBoard() });
        this.libraries = new LibraryContext(() => libraryFolders(places()));
        this.symbols = new SymbolIndex(this.libraries, () => {
            // Looking through the folders for every key stroke would be slow
            if (!this.core || Date.now() - this.core.time > 30000) this.core = { time: Date.now(), files: coreHeaders(places()) };
            return this.core.files;
        });
        this.examples = new ExampleFinder(() => {
            const cli = shared.findArduinoCli();
            return { examples: cli ? [path.join(path.dirname(cli), 'Examples')] : [], libraries: libraryFolders(places()) };
        });
        this.status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
        this.status.command = 'aiduino.localCompletionStatus';
        this.power = fim.onPower(() => { this.reset(); this.isReady(); });
    }

    config() {
        const config = vscode.workspace.getConfiguration('aiduino');
        return {
            engine: config.get('localCompletionEngine', 'auto'),
            url: (config.get('localCompletionUrl', '') || '').trim(),
            model: (config.get('localCompletionModel', fim.DEFAULT_MODEL) || '').trim(),
            maxLines: config.get('localCompletionMaxLines', 8),
            useLibraries: config.get('localCompletionUseLibraries', true),
            arduinoOnly: config.get('localCompletionArduinoOnly', true)
        };
    }

    /** Forget the server, e.g. after a settings change */
    reset() {
        this.server = null;
        this.serverError = null;
        this.failedAt = 0;
        this.last = null;
        this.nothing = null;
        this.steps.clear();
    }

    show(text, tooltip) {
        this.status.text = text;
        this.status.tooltip = tooltip;
        this.status.show();
    }

    hide() {
        this.status.hide();
    }

    /** Find the server once; parallel callers share the search */
    async getServer(force = false) {
        const off = fim.isPaused();
        if (off !== this.off) { this.off = off; this.reset(); }
        if (off && this.config().engine !== 'llamacpp') { this.show('$(circle-slash) Ghost text', 'Off, because the local AI is switched off'); return null; }
        if (this.server) return this.server;
        if (!force && Date.now() - this.failedAt < RETRY_MS) return null;
        if (!this.searching) {
            this.searching = fim.findServer(this.config())
                .then(server => {
                    this.server = server;
                    this.serverError = null;
                    this.show('$(sparkle) Ghost text', `${server.model}\n${server.url}`);
                    return server;
                })
                .catch(error => {
                    this.serverError = error.message;
                    this.failedAt = Date.now();
                    this.show('$(warning) Ghost text: no model', error.message);
                    return null;
                })
                .finally(() => { this.searching = null; });
        }
        return this.searching;
    }

    /** Other open files of the same sketch, so functions from other tabs are known */
    otherTabs(document) {
        const folder = path.dirname(document.uri.fsPath);
        return vscode.workspace.textDocuments
            .filter(other => other !== document
                && other.uri.scheme === 'file'
                && path.dirname(other.uri.fsPath) === folder
                && SKETCH_FILE.test(other.uri.fsPath))
            .map(other => ({ name: path.basename(other.uri.fsPath), text: other.getText() }));
    }

    /** Reading headers is a bonus: a problem there must not stop the suggestions */
    describeLibraries(source) {
        try {
            return this.libraries.describe(source);
        } catch (error) {
            console.error('[AI.duino] Reading libraries:', error);
            return [];
        }
    }

    hadNothing(uri, prefix, suffix) {
        const { nothing } = this;
        return Boolean(nothing) && nothing.uri === uri && nothing.prefix === prefix && nothing.suffix === suffix;
    }

    /** Library functions and a similar example: what the model should go by */
    knowledge(document, source) {
        const { useLibraries, arduinoOnly } = this.config();
        const files = useLibraries ? this.describeLibraries(source) : [];
        if (!arduinoOnly) return files;
        try {
            const example = this.examples.find(source, document.uri.fsPath);
            return example ? [example, ...files] : files;
        } catch (error) {
            console.error('[AI.duino] Reading examples:', error);
            return files;
        }
    }

    /** What the model finds likely at this place, null if it was not asked here yet */
    stepsAt(prefix, suffix) {
        return this.steps.get(`${prefix}\u0000${suffix}`) || null;
    }

    keepSteps(prefix, suffix, steps) {
        if (!steps.length) return;
        if (this.steps.size >= 40) this.steps.delete(this.steps.keys().next().value);
        this.steps.set(`${prefix}\u0000${suffix}`, steps);
    }

    /** Names for the suggestion list */
    symbolsAt(document, source, context) {
        return this.symbols.at(source, context, this.otherTabs(document).map(tab => tab.text));
    }

    /** Is a model available? Starts the search if nobody has looked yet. */
    isReady() {
        const config = vscode.workspace.getConfiguration('aiduino');
        if (!config.get('inlineCompletionEnabled', true) || config.get('inlineCompletionProvider', 'local') !== 'local') return false;
        if (!this.server || fim.isPaused()) this.getServer();
        return Boolean(this.server);
    }

    /**
     * Rest of the current line for the suggestion list
     * @returns {Promise<string|null>} Text, empty for no idea, null if cancelled or failed
     */
    async predictLine(document, { prefix, suffix, source, onCancel }) {
        const server = await this.getServer();
        if (!server) return null;
        // The ghost text may have asked the same already
        if (this.last?.uri === document.uri.toString() && this.last.prefix === prefix && this.last.suffix === suffix) {
            return this.last.text.split('\n', 1)[0].trim();
        }
        if (this.hadNothing(document.uri.toString(), prefix, suffix)) return '';
        try {
            const text = await fim.complete(server, {
                fileName: path.basename(document.uri.fsPath), prefix, suffix,
                libraries: this.knowledge(document, source), extra: this.otherTabs(document),
                maxLines: 1, maxTokens: 40, onCancel, onSteps: steps => this.keepSteps(prefix, suffix, steps)
            });
            const line = text.split('\n', 1)[0].replace(/\s+$/, '');
            return this.checkSuggestion(document, source, prefix.slice(prefix.lastIndexOf('\n') + 1), line).text;
        } catch {
            return null;
        }
    }

    /** Remove invented library functions and everything that is no Arduino code */
    checkSuggestion(document, source, line, text) {
        const { useLibraries, arduinoOnly } = this.config();
        try {
            let result = { text, blocked: null };
            if (useLibraries) result = this.libraries.check(source, line, text);
            if (!arduinoOnly || !result.text) return result;
            const known = this.symbols.names(source, this.otherTabs(document).map(tab => tab.text));
            const lines = result.text.split('\n');
            for (let i = 0; i < lines.length; i++) {
                const blocked = findForeign((i ? '' : line) + lines[i], i ? 0 : line.length, source, known);
                if (blocked) return { text: lines.slice(0, i).join('\n').replace(/\s+$/, ''), blocked };
            }
            return result;
        } catch (error) {
            console.error('[AI.duino] Checking suggestion:', error);
            return { text, blocked: null };
        }
    }

    /** The rest of the last suggestion, if the user is typing exactly what it says */
    continueLast(uri, prefix, suffix) {
        const last = this.last;
        if (!last || last.uri !== uri || last.suffix !== suffix || !prefix.startsWith(last.prefix)) return null;
        const typed = prefix.slice(last.prefix.length);
        if (!last.text.startsWith(typed)) return null;
        return last.text.slice(typed.length) || null;
    }

    /**
     * @param {vscode.TextDocument} document
     * @param {vscode.Position} position
     * @param {vscode.CancellationToken} token
     * @param {Function} pause - Waits for a typing break, resolves to false if cancelled
     * @returns {Promise<string|null>} Text to insert
     */
    async provide(document, position, token, pause) {
        const { prefix, suffix } = fim.splitAtCursor(document.getText(), document.offsetAt(position));
        if (!fim.isGoodPosition(prefix, suffix)) return null;

        const uri = document.uri.toString();
        const rest = this.continueLast(uri, prefix, suffix);
        if (rest) return rest;
        if (this.hadNothing(uri, prefix, suffix)) return null;

        if (!await pause()) return null;
        const server = await this.getServer();
        if (!server || token.isCancellationRequested) return null;

        const started = Date.now();
        const subscriptions = [];
        const { maxLines } = this.config();
        const source = document.getText();
        const known = this.knowledge(document, source);
        try {
            let text = await fim.complete(server, {
                fileName: path.basename(document.uri.fsPath),
                prefix,
                suffix,
                extra: this.otherTabs(document),
                libraries: known,
                maxLines,
                onSteps: steps => this.keepSteps(prefix, suffix, steps),
                onCancel: abort => subscriptions.push(token.onCancellationRequested(abort))
            });
            if (token.isCancellationRequested) return null;
            const time = Date.now() - started;
            let blocked = null;
            if (text) {
                const line = prefix.slice(prefix.lastIndexOf('\n') + 1);
                ({ text, blocked } = this.checkSuggestion(document, source, line, text));
            }
            this.show(`$(sparkle) Ghost text ${time} ms`, [
                server.model,
                server.url,
                known.length ? `Read for this sketch: ${known.map(file => file.name).join(', ')}` : 'No library or example fits this sketch',
                blocked ? `Removed: ${blocked} is unknown here` : text ? '' : 'No suggestion here'
            ].filter(Boolean).join('\n'));
            if (!text) {
                this.nothing = { uri, prefix, suffix };
                return null;
            }
            this.last = { uri, prefix, suffix, text };
            return text;
        } catch (error) {
            if (!token.isCancellationRequested) {
                // Server stopped or model removed: search again next time
                this.server = null;
                this.show('$(warning) Ghost text: error', error.message);
            }
            return null;
        } finally {
            subscriptions.forEach(subscription => subscription?.dispose?.());
        }
    }

    /** Status bar click: search again and say what is wrong */
    async showStatus() {
        this.reset();
        const server = await this.getServer(true);
        if (server) {
            vscode.window.showInformationMessage(`Ghost text uses ${server.model} at ${server.url}. Press Tab to accept a suggestion.`);
        } else {
            vscode.window.showWarningMessage(`Ghost text: ${this.serverError}`);
        }
    }

    dispose() {
        this.status.dispose();
    }
}

module.exports = { LocalCompletion };
