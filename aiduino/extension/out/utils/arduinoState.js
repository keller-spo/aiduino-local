/*
 * AI.duino Local - Selected board and open sketch, as Arduino IDE knows them
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Arduino IDE comes with a small extension (dankeboy36.vscode-arduino-api) that tells others
 * the board, the folders and the sketch. Without it, AI.duino's own way is used.
 */

"use strict";

const vscode = require('vscode');
const shared = require('../shared');

let api = null;

async function init() {
    try {
        api = await vscode.extensions.getExtension('dankeboy36.vscode-arduino-api')?.activate() || null;
    } catch { /* older IDE */ }
}

/** "arduino:avr:uno" or '' */
function fqbn() {
    return api?.fqbn || shared.detectArduinoBoard() || '';
}

/** Name for people: "Arduino Uno" */
function boardName() {
    const id = fqbn();
    if (!id) return '';
    const name = shared.getBoardDisplayName(id);
    return name && name !== id ? name : id.split(':')[2] || id;
}

/** @param {Function} callback - Called when another board is selected */
function onBoardChange(callback) {
    try {
        return api?.onDidChange?.('fqbn')?.(callback) || { dispose() { } };
    } catch {
        return { dispose() { } };
    }
}

module.exports = { init, fqbn, boardName, onBoardChange };
