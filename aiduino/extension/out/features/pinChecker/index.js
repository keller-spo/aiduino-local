/*
 * AI.duino Local - Pin checker: marks mistakes with pins while you type
 *
 * Licensed under the Apache License, Version 2.0
 */

"use strict";

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { checkPins } = require('./checkPins');
const { findBoard } = require('./boards');
const arduinoState = require('../../utils/arduinoState');

const DELAY = 500;      // ms after the last key
const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;
const MAX_FILE = 300000;

let marks = null, timer = null;

/** All tabs of the sketch, with the text of the editor where a file is open */
function readTabs(folder) {
    const open = new Map(vscode.workspace.textDocuments.filter(document => document.uri.scheme === 'file').map(document => [document.uri.fsPath, document.getText()]));
    try {
        return fs.readdirSync(folder).filter(name => SKETCH_FILE.test(name)).map(name => {
            const file = path.join(folder, name);
            return { name, text: open.get(file) ?? (fs.statSync(file).size < MAX_FILE ? fs.readFileSync(file, 'utf8') : '') };
        });
    } catch {
        return [];
    }
}

function positions(text) {
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
    return at => {
        let low = 0, high = starts.length - 1;
        while (low < high) { const mid = (low + high + 1) >> 1; if (starts[mid] <= at) low = mid; else high = mid - 1; }
        return new vscode.Position(low, at - starts[low]);
    };
}

function check() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.uri.scheme !== 'file' || !SKETCH_FILE.test(editor.document.uri.fsPath)) return;
    marks.clear();
    if (!vscode.workspace.getConfiguration('aiduino').get('pinChecker', true)) return;
    const folder = path.dirname(editor.document.uri.fsPath);
    const tabs = readTabs(folder);
    if (!tabs.some(tab => /\.ino$/i.test(tab.name))) return;    // a library, not a sketch
    let found = [];
    try {
        found = checkPins(tabs, findBoard(arduinoState.fqbn()));
    } catch (error) {
        console.error('[AI.duino] Pin checker:', error);
    }
    for (const tab of tabs) {
        const own = found.filter(entry => entry.file === tab.name);
        if (!own.length) continue;
        const position = positions(tab.text);
        marks.set(vscode.Uri.file(path.join(folder, tab.name)), own.map(({ at, length, level, message, code }) => {
            const mark = new vscode.Diagnostic(new vscode.Range(position(at), position(at + length)), message,
                level === 'info' ? vscode.DiagnosticSeverity.Information : vscode.DiagnosticSeverity.Warning);
            mark.source = 'Pin checker';
            mark.code = code;
            return mark;
        }));
    }
}

function later() {
    clearTimeout(timer);
    timer = setTimeout(check, DELAY);
}

/** @param {vscode.ExtensionContext} context */
function register(context) {
    marks = vscode.languages.createDiagnosticCollection('aiduino-pins');
    context.subscriptions.push(marks,
        vscode.window.onDidChangeActiveTextEditor(later),
        vscode.workspace.onDidChangeTextDocument(event => { if (event.document.uri.scheme === 'file') later(); }),
        vscode.workspace.onDidChangeConfiguration(event => { if (event.affectsConfiguration('aiduino.pinChecker')) later(); }),
        arduinoState.onBoardChange(later),
        { dispose: () => clearTimeout(timer) });
    later();
}

module.exports = { register };
