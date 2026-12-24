/*
 * AI.duino Local - What Claude Code sees of the open sketch
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Remembers the sketch in the editor while the chat has the focus. Every message gets its
 * current text, including changes that are not saved yet, the cursor and the selection.
 */

"use strict";

const vscode = require('vscode');
const path = require('path');

const SKETCH_FILE = /\.(ino|cpp|c|h|hpp)$/i;
const MAX_TEXT = 30000;     // characters; Claude Code can read the rest from the file

let lastEditor = null;

const isSketch = editor => editor?.document.uri.scheme === 'file' && SKETCH_FILE.test(editor.document.uri.fsPath);

/** The sketch editor the user works in. The active editor is empty while the chat has the focus. */
function currentEditor() {
    const { activeTextEditor, visibleTextEditors } = vscode.window;
    if (isSketch(activeTextEditor)) lastEditor = activeTextEditor;
    else if (!lastEditor || !visibleTextEditors.includes(lastEditor)) lastEditor = visibleTextEditors.find(isSketch) || lastEditor;
    return lastEditor && !lastEditor.document.isClosed ? lastEditor : null;
}

/** Short text for the chat: "ai_test.ino, line 10" */
function label() {
    const editor = currentEditor();
    if (!editor) return '';
    const { selection, document } = editor;
    const name = path.basename(document.uri.fsPath);
    return selection.isEmpty
        ? `${name}, line ${selection.active.line + 1}`
        : `${name}, lines ${selection.start.line + 1}-${selection.end.line + 1} selected`;
}

/** Part of the prompt */
function describe() {
    const editor = currentEditor();
    if (!editor) return '';
    const { document, selection } = editor;
    const text = document.getText();
    const shown = text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n// ... the file goes on, read it for the rest` : text;
    let result = `\n\nThe user has ${path.basename(document.uri.fsPath)} open, the cursor is in line ${selection.active.line + 1}.`
        + ` This is its current text${document.isDirty ? ', with changes that are not saved yet' : ''}:\n\`\`\`cpp\n${shown}\n\`\`\`\n`;
    if (!selection.isEmpty) {
        result += `Lines ${selection.start.line + 1} to ${selection.end.line + 1} are selected, the question is probably about them.\n`;
    }
    return result;
}

/**
 * Report every change of file, cursor or selection
 * @param {Function} callback - Gets the new label
 * @returns {Object} Disposable
 */
function onChange(callback) {
    let last = null;
    const check = () => {
        const text = label();
        if (text !== last) callback(last = text);
    };
    const listeners = [
        vscode.window.onDidChangeActiveTextEditor(check),
        vscode.window.onDidChangeTextEditorSelection(check)
    ];
    return { dispose: () => listeners.forEach(listener => listener.dispose()) };
}

module.exports = { currentEditor, label, describe, onChange };
