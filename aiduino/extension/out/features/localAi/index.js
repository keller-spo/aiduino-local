/*
 * AI.duino Local - Local AI: tab on the right, tab above the sketch, own window
 *
 * Licensed under the Apache License, Version 2.0
 */

"use strict";

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { LocalAi } = require('./service');
const { WindowServer } = require('./windowServer');

const VIEW = 'aiduino.localAiView';
const PAGE = path.join(__dirname, 'page');

let service = null, view = null, panel = null, windows = null;
let lastUsed = 'claude';

const read = name => fs.readFileSync(path.join(PAGE, name), 'utf8');

/** @param {'view'|'tab'|'window'} kind */
function html(kind) {
    const parts = {
        nonce: crypto.randomBytes(16).toString('hex'), kind, css: read('page.css'), js: read('page.js'), icons: read('icons.json'),
        connect: kind === 'window' ? "'self'" : "'none'"
    };
    // A function as replacement, because "$&" in the code must stay as it is
    return read('page.html').replace(/\{\{(\w+)\}\}/g, (all, name) => parts[name]);
}

function attach(webview, kind) {
    webview.options = { enableScripts: true, localResourceRoots: [] };
    const client = { kind, post: message => webview.postMessage(message) };
    const connection = service.connect(client);
    const listener = webview.onDidReceiveMessage(message => {
        service.handle(message, client).catch(error => console.error('[AI.duino] Local AI:', error));
    });
    webview.html = html(kind);
    return () => { connection.dispose(); listener.dispose(); };
}

const provider = {
    resolveWebviewView(created) {
        view = created;
        const release = attach(created.webview, 'view');
        created.onDidDispose(() => { release(); view = null; });
        const seen = () => { if (created.visible) lastUsed = 'local'; };
        created.onDidChangeVisibility(seen);
        seen();
    }
};

function openTab() {
    if (panel) { panel.reveal(); return; }
    panel = vscode.window.createWebviewPanel('aiduinoLocalAi', 'Local AI', vscode.ViewColumn.One, { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] });
    const release = attach(panel.webview, 'tab');
    panel.onDidDispose(() => { release(); panel = null; });
}

async function openWindow() {
    if (!await windows.show().catch(() => false)) openTab();
    lastUsed = 'local';
}

const focus = () => vscode.commands.executeCommand(`${VIEW}.focus`);

async function openSide() {
    lastUsed = 'local';
    await focus();
}

/** Which tab does the user work with? For "Fix this". */
function inUse() {
    if (view?.visible || panel?.visible || windows?.open.size) return 'local';
    return lastUsed;
}

/** Ask from outside of the page. Shows the chat if nothing shows it. */
async function ask(text, options) {
    if (!view?.visible && !panel?.visible && !windows.open.size) await openSide();
    await service.ask(text, options);
}

/** @param {vscode.ExtensionContext} context */
function register(context) {
    service = new LocalAi(context);
    windows = new WindowServer({ service, html });
    const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 98);
    status.text = '$(hubot) Local AI';
    status.tooltip = 'Chat with a model on this PC';
    status.command = 'aiduino.localAi.open';
    status.show();
    context.subscriptions.push(
        windows, status,
        vscode.window.registerWebviewViewProvider(VIEW, provider, { webviewOptions: { retainContextWhenHidden: true } }),
        vscode.commands.registerCommand('aiduino.localAi.open', openSide),
        vscode.commands.registerCommand('aiduino.localAi.openTab', openTab),
        vscode.commands.registerCommand('aiduino.localAi.openWindow', openWindow),
        vscode.commands.registerCommand('aiduino.localAi.setup', async () => { await openSide(); await service.openSetup(); }),
        vscode.commands.registerCommand('aiduino.localAi.newChat', async () => { await openSide(); service.newChat(); })
    );
    return { ask, inUse, service };
}

module.exports = { register, ask, inUse, openSide, html };
