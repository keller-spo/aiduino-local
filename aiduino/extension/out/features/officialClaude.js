/*
 * AI.duino Local - Place for the official Claude Code extension
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Anthropic's own extension also runs in Arduino IDE, but the IDE puts its panel on the left.
 * package.json reserves a place in the right side bar for it: the IDE uses the first
 * registration of a view, and the extension fills it. The extension itself is neither
 * included nor changed. The user installs it.
 */

"use strict";

const vscode = require('vscode');

const EXTENSION = 'anthropic.claude-code';
const FOCUS = 'claudeVSCodeSidebar.focus';
const START_DELAY = 3000;   // ms

const isInstalled = () => Boolean(vscode.extensions.getExtension(EXTENSION));

async function open() {
    if (!isInstalled()) {
        vscode.window.showInformationMessage('The official Claude Code extension is not installed in Arduino IDE. The setup of AI.duino Local can add it.');
        return;
    }
    await vscode.commands.executeCommand(FOCUS);
}

/** Open the panel with a question in its box. The user looks at it and sends it. */
async function ask(prompt) {
    await vscode.extensions.getExtension(EXTENSION).activate();
    try {
        await vscode.commands.executeCommand('claude-vscode.sidebar.open', { prompt });
    } catch {
        await vscode.env.clipboard.writeText(prompt);
        await open();
        vscode.window.showInformationMessage('The error is copied. Paste it into Claude Code with Ctrl+V.');
    }
}

/** @param {vscode.ExtensionContext} context */
async function register(context) {
    context.subscriptions.push(vscode.commands.registerCommand('aiduino.openClaudeCode', open));
    const extension = vscode.extensions.getExtension(EXTENSION);
    if (!extension) return;
    // Shows the place on the right, see "views" in package.json
    await vscode.commands.executeCommand('setContext', 'aiduino.officialClaude', true);

    // Its icon above the sketch should open the panel too, not a tab over the sketch
    const claude = vscode.workspace.getConfiguration('claudeCode');
    if (claude.inspect('preferredLocation')?.globalValue === undefined) {
        await claude.update('preferredLocation', 'sidebar', vscode.ConfigurationTarget.Global);
    }
    // The design that VS Code has. Claude Code itself goes back to the older one if the IDE cannot show it.
    if (claude.inspect('newLook')?.globalValue === undefined) {
        await claude.update('newLook', true, vscode.ConfigurationTarget.Global);
    }

    if (!vscode.workspace.getConfiguration('aiduino').get('openClaudeCodeOnStart', true)) return;
    // The IDE arranges its side bars while it starts and closes what was opened before that
    await new Promise(resolve => setTimeout(resolve, START_DELAY));
    const editor = vscode.window.activeTextEditor;
    await extension.activate();
    await open();
    // Opening takes the focus, but the user wants to go on in the sketch
    if (editor) await vscode.window.showTextDocument(editor.document, { viewColumn: editor.viewColumn, preview: false });
}

module.exports = { register, open, ask, isInstalled };
