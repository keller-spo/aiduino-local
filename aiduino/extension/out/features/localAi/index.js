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

let service = null, panel = null, windows = null;
const shown = new Set();    // pages that can be seen now

const read = name => fs.readFileSync(path.join(PAGE, name), 'utf8');

/** @param {'view'|'tab'|'window'} kind */
function html(kind) {
    const parts = {
        nonce: crypto.randomBytes(16).toString('hex'), kind, css: read('page.css'), js: read('page.js'), parts: read('parts.js'), icons: read('icons.json'),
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
        if (message?.type === 'shown') { shown[message.value ? 'add' : 'delete'](client); return; }
        service.handle(message, client).catch(error => console.error('[AI.duino] Local AI:', error));
    });
    webview.html = html(kind);
    return () => { shown.delete(client); connection.dispose(); listener.dispose(); };
}

const provider = {
    resolveWebviewView(view) {
        const release = attach(view.webview, 'view');
        view.onDidDispose(release);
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
}

const openSide = () => vscode.commands.executeCommand(`${VIEW}.focus`);

/** Is the chat open somewhere? */
const isOpen = () => shown.size > 0 || windows.open.size > 0;

/** Is there a model to chat with? */
async function isReady() {
    if (!service.models.length) await service.refresh();
    return service.models.some(model => model.chat);
}

/** Ask from outside of the page. Shows the chat if nothing shows it. */
async function ask(text, options) {
    if (!isOpen()) await openSide();
    await service.ask(text, options);
}

/** A click on "Local AI" at the bottom */
async function openMenu() {
    const on = service.power.state === 'on', { all, card } = service.memory();
    const picked = await vscode.window.showQuickPick([
        { label: '$(comment) Open the chat', id: 'open' },
        on ? { label: '$(debug-stop) Stop the local AI', description: all ? `frees ${all.toFixed(1)} GB of ${card ? 'graphics ' : ''}memory, Arduino IDE stays open` : 'Arduino IDE stays open', id: 'stop' } : { label: '$(play) Start the local AI', id: 'start' },
        { label: '$(gear) Choose a model', id: 'setup' },
        { label: `${service.option('localAiStartWithIde') ? '$(check)' : '$(blank)'} Start it with Arduino IDE`, id: 'toggleStartWithIde' }
    ], { placeHolder: 'Local AI' });
    if (picked) await vscode.commands.executeCommand(`aiduino.localAi.${picked.id}`);
}

/** Arduino IDE closes. Has to be quick, the rest is done by guard.js. */
function close() {
    service?.power.close();
}

/** @param {vscode.ExtensionContext} context */
function register(context) {
    service = new LocalAi(context);
    windows = new WindowServer({ service, html });
    const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 98);
    status.command = 'aiduino.localAi.menu';
    const sayState = state => {
        const { all, card } = service.memory(), use = all ? `, uses ${all.toFixed(1)} GB of ${card ? 'graphics ' : ''}memory` : '';
        [status.text, status.tooltip] = { on: ['$(hubot) Local AI', `On${use}`], starting: ['$(sync~spin) Local AI', 'Starting'], stopping: ['$(sync~spin) Local AI', 'Stopping'], off: ['$(circle-slash) Local AI', 'Off, the memory is free'] }[state];
        if (service.option('localAiEnabled')) status.show(); else status.hide();
        vscode.commands.executeCommand('setContext', 'aiduino.localAiOn', state === 'on' || state === 'starting');
    };
    service.onPower = sayState;
    sayState(service.power.state);
    context.subscriptions.push(
        windows, status,
        vscode.window.registerWebviewViewProvider(VIEW, provider, { webviewOptions: { retainContextWhenHidden: true } }),
        vscode.commands.registerCommand('aiduino.localAi.open', openSide),
        vscode.commands.registerCommand('aiduino.localAi.openTab', openTab),
        vscode.commands.registerCommand('aiduino.localAi.openWindow', openWindow),
        vscode.commands.registerCommand('aiduino.localAi.setup', async () => { await openSide(); await service.openSetup(); }),
        { dispose: close },
        vscode.commands.registerCommand('aiduino.localAi.menu', openMenu),
        vscode.commands.registerCommand('aiduino.localAi.start', () => service.switchOn()),
        vscode.commands.registerCommand('aiduino.localAi.stop', () => service.power.stop()),
        vscode.commands.registerCommand('aiduino.localAi.toggleStartWithIde', () => service.setOption('localAiStartWithIde', !service.option('localAiStartWithIde'))),
        vscode.commands.registerCommand('aiduino.localAi.toggleUse', () => service.setOption('localAiEnabled', !service.option('localAiEnabled'))),
        vscode.workspace.onDidChangeConfiguration(async event => {
            if (!event.affectsConfiguration('aiduino.localAiEnabled')) return;
            const use = service.option('localAiEnabled');
            await vscode.commands.executeCommand('setContext', 'aiduino.localAiHidden', !use);
            await (use ? service.switchOn() : service.power.stop());
            sayState(service.power.state);
        }),
        vscode.commands.registerCommand('aiduino.localAi.newChat', async () => { await openSide(); service.newChat(); })
    );
}

module.exports = { register, close, ask, isOpen, isReady, html };
