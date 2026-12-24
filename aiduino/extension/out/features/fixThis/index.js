/*
 * AI.duino Local - "Fix this" after an error
 *
 * Licensed under the Apache License, Version 2.0
 *
 * When a sketch does not compile, the lines are marked and a button offers help. It sends the
 * error and the sketch to the tab the user works with: Local AI or Claude Code.
 */

"use strict";

const vscode = require('vscode');
const path = require('path');
const { parseErrors, shorten } = require('./parseErrors');
const localAi = require('../localAi');
const officialClaude = require('../officialClaude');

const OUTPUT = /^output:\/*Arduino$/i;
const SETTLE = 600;     // ms without new output
const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;

let marks = null, timer = null, last = null, told = '';

const sameFile = (a, b) => process.platform === 'win32' ? path.normalize(a).toLowerCase() === path.normalize(b).toLowerCase() : path.normalize(a) === path.normalize(b);

function read(output) {
    const result = parseErrors(output);
    marks.clear();
    last = null;
    if (!result.failed) { told = ''; return; }
    const first = result.errors.find(error => error.file && SKETCH_FILE.test(error.file)) || result.errors[0];
    last = { ...result, first };

    const files = new Map();
    for (const error of result.errors) {
        if (!error.file || !path.isAbsolute(error.file)) continue;
        if (!files.has(error.file)) files.set(error.file, []);
        const document = vscode.workspace.textDocuments.find(entry => entry.uri.scheme === 'file' && sameFile(entry.uri.fsPath, error.file));
        const row = Math.max(0, error.line - 1), text = document && row < document.lineCount ? document.lineAt(row).text : '';
        const from = Math.min(error.column - 1, text.length), word = text.slice(from).match(/^(\w+|\S)/)?.[0].length || 1;
        const mark = new vscode.Diagnostic(new vscode.Range(row, from, row, from + word), error.message, vscode.DiagnosticSeverity.Error);
        mark.source = 'Compiler';
        files.get(error.file).push(mark);
    }
    for (const [file, list] of files) {
        const document = vscode.workspace.textDocuments.find(entry => entry.uri.scheme === 'file' && sameFile(entry.uri.fsPath, file));
        marks.set(document?.uri || vscode.Uri.file(file), list);
    }
    if (!vscode.workspace.getConfiguration('aiduino').get('fixThis', true) || told === result.text) return;
    told = result.text;
    offer(result, first);
}

const CLAUDE = 'Claude Code', LOCAL = 'Local AI';

/** The one whose tab is open. If that is not clear, the user is asked. */
async function helpers() {
    if (localAi.isOpen() || !officialClaude.isInstalled()) return [LOCAL];
    return await localAi.isReady() ? [CLAUDE, LOCAL] : [CLAUDE];
}

async function offer({ errors }, first) {
    const names = await helpers();
    const place = !first.file ? 'this error' : errors.length > 1 ? `${errors.length} errors, the first one in line ${first.line}` : `the error in line ${first.line}`;
    if (names.length === 1) {
        if (await vscode.window.showInformationMessage(`${names[0]} can help with ${place}.`, 'Fix this')) await fixWith(names[0]);
        return;
    }
    const choice = await vscode.window.showInformationMessage(`Who should fix ${place}?`, ...names);
    if (choice) await fixWith(choice);
}

async function fix() {
    if (!last) {
        vscode.window.showInformationMessage('There is no error right now. Press Verify first.');
        return;
    }
    const names = await helpers();
    const name = names.length === 1 ? names[0] : await vscode.window.showInformationMessage('Who should fix it?', ...names);
    if (name) await fixWith(name);
}

async function fixWith(name) {
    if (!last) return;      // compiled again in the meantime
    const { first } = last;
    const editor = vscode.window.activeTextEditor || vscode.window.visibleTextEditors.find(entry => entry.document.uri.scheme === 'file');
    const folder = editor ? path.dirname(editor.document.uri.fsPath) : '';
    const errors = shorten(last.text, folder);
    if (name === CLAUDE) {
        // Claude Code reads the files, so what is typed must be in them
        await Promise.all(vscode.workspace.textDocuments.filter(document => document.isDirty && document.uri.scheme === 'file' && path.dirname(document.uri.fsPath) === folder).map(document => document.save()));
        const file = first.file ? path.basename(first.file) : 'the sketch';
        await officialClaude.ask(`My Arduino sketch does not compile. Tell me in simple words what is wrong in ${file}, then fix it.\n\nThe compiler says:\n${errors}`);
        return;
    }
    const message = first.message.length > 70 ? `${first.message.slice(0, 70)}…` : first.message;
    await localAi.ask(`My sketch does not compile. Say in one or two sentences what is wrong, then show the corrected code.\n\nThe compiler says:\n${errors}`,
        { title: `Fix: ${message}`, shown: `Fix this${first.file ? ` in line ${first.line}` : ''}: ${first.message}`, fresh: true, sketch: true });
}

/** Light bulb and line above the error */
const actions = {
    provideCodeActions(document, range, { diagnostics }) {
        if (!diagnostics.some(mark => mark.source === 'Compiler')) return [];
        const action = new vscode.CodeAction('Fix this', vscode.CodeActionKind.QuickFix);
        action.command = { command: 'aiduino.fixThis', title: 'Fix this' };
        action.diagnostics = [...diagnostics];
        return [action];
    }
};

/** @param {vscode.ExtensionContext} context */
function register(context) {
    marks = vscode.languages.createDiagnosticCollection('aiduino-compiler');
    const files = [{ pattern: '**/*.{ino,cpp,h,c,hpp}' }];
    context.subscriptions.push(marks,
        vscode.commands.registerCommand('aiduino.fixThis', fix),
        vscode.languages.registerCodeActionsProvider(files, actions, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
        vscode.workspace.onDidChangeTextDocument(event => {
            const { document } = event;
            if (OUTPUT.test(decodeURIComponent(document.uri.toString()))) {
                clearTimeout(timer);
                timer = setTimeout(() => read(document.getText()), SETTLE);
            } else if (document.uri.scheme === 'file' && event.contentChanges.length) {
                // A changed line may be fixed, so its mark goes away
                const own = marks.get(document.uri);
                if (!own?.length) return;
                const touched = mark => event.contentChanges.some(({ range }) => range.start.line <= mark.range.end.line && range.end.line >= mark.range.start.line);
                const shift = event.contentChanges.some(({ range, text }) => range.start.line !== range.end.line || text.includes('\n'));
                marks.set(document.uri, shift ? [] : own.filter(mark => !touched(mark)));
            }
        }),
        { dispose: () => clearTimeout(timer) });
}

module.exports = { register };
