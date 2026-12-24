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
const { LibraryContext, libraryFolders } = require('./libraryContext');

const RETRY_MS = 15000;     // after a failed search, look for the server again
const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;

class LocalCompletion {
    constructor() {
        this.server = null;
        this.serverError = null;
        this.failedAt = 0;
        this.searching = null;
        this.last = null;   // {uri, prefix, suffix, text}
        this.libraries = new LibraryContext(() => libraryFolders({
            configFile: shared.findArduinoCliConfig(),
            fqbn: shared.detectArduinoBoard()
        }));
        this.status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
        this.status.command = 'aiduino.localCompletionStatus';
    }

    config() {
        const config = vscode.workspace.getConfiguration('aiduino');
        return {
            engine: config.get('localCompletionEngine', 'auto'),
            url: (config.get('localCompletionUrl', '') || '').trim(),
            model: (config.get('localCompletionModel', fim.DEFAULT_MODEL) || '').trim(),
            maxLines: config.get('localCompletionMaxLines', 8),
            useLibraries: config.get('localCompletionUseLibraries', true)
        };
    }

    /** Forget the server, e.g. after a settings change */
    reset() {
        this.server = null;
        this.serverError = null;
        this.failedAt = 0;
        this.last = null;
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

    checkSuggestion(source, line, text) {
        try {
            return this.libraries.check(source, line, text);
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

        if (!await pause()) return null;
        const server = await this.getServer();
        if (!server || token.isCancellationRequested) return null;

        const started = Date.now();
        const subscriptions = [];
        const { maxLines, useLibraries } = this.config();
        const source = document.getText();
        const known = useLibraries ? this.describeLibraries(source) : [];
        try {
            let text = await fim.complete(server, {
                fileName: path.basename(document.uri.fsPath),
                prefix,
                suffix,
                extra: this.otherTabs(document),
                libraries: known,
                maxLines,
                onCancel: abort => subscriptions.push(token.onCancellationRequested(abort))
            });
            if (token.isCancellationRequested) return null;
            const time = Date.now() - started;
            let blocked = null;
            if (text && useLibraries) {
                const line = prefix.slice(prefix.lastIndexOf('\n') + 1);
                ({ text, blocked } = this.checkSuggestion(source, line, text));
            }
            this.show(`$(sparkle) Ghost text ${time} ms`, [
                server.model,
                server.url,
                known.length ? `Libraries read: ${known.map(file => file.name).join(', ')}` : 'No library headers read',
                blocked ? `Removed: ${blocked} does not exist` : text ? '' : 'No suggestion here'
            ].filter(Boolean).join('\n'));
            if (!text) return null;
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
