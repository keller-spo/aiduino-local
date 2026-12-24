/*
 * AI.duino Local - Saved chats, sorted by sketch
 *
 * Licensed under the Apache License, Version 2.0
 *
 * One file in the folder that the IDE gives to the extension. It never leaves the computer.
 */

"use strict";

const fs = require('fs');
const path = require('path');

const MAX_CHATS = 200;
const TITLE_LENGTH = 42;
const SAVE_DELAY = 500;     // ms

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** First words of the question */
function titleOf(text) {
    const line = text.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim();
    if (line.length <= TITLE_LENGTH) return line || 'New chat';
    return line.slice(0, TITLE_LENGTH).replace(/\s+\S*$/, '') + '…';
}

class ChatStore {
    constructor(file) {
        this.file = file;
        this.chats = [];
        this.timer = null;
        try {
            const data = JSON.parse(fs.readFileSync(file, 'utf8'));
            if (Array.isArray(data.chats)) this.chats = data.chats.filter(chat => chat?.id && Array.isArray(chat.messages));
        } catch (error) {
            // Keep a file that cannot be read, the chats may still be rescued from it
            if (error.code !== 'ENOENT') try { fs.renameSync(file, `${file}.broken`); } catch { /* nothing to keep */ }
        }
    }

    get(id) {
        return this.chats.find(chat => chat.id === id) || null;
    }

    create(sketch) {
        const chat = { id: newId(), title: 'New chat', sketch: sketch?.name || '', folder: sketch?.folder || '', updated: Date.now(), messages: [] };
        this.chats.unshift(chat);
        return chat;
    }

    add(chat, message) {
        if (message.role === 'user' && !chat.messages.length) chat.title = titleOf(message.title || message.content);
        chat.messages.push(message);
        this.touch(chat);
        return message;
    }

    touch(chat) {
        chat.updated = Date.now();
        this.chats = [chat, ...this.chats.filter(other => other !== chat)].slice(0, MAX_CHATS);
        this.save();
    }

    rename(id, title) {
        const chat = this.get(id);
        if (chat && title.trim()) { chat.title = title.trim().slice(0, 80); this.save(); }
    }

    remove(id) {
        this.chats = this.chats.filter(chat => chat.id !== id);
        this.save();
    }

    /** Newest chat of a sketch, so that it goes on where the user stopped */
    latest(folder) {
        return this.chats.find(chat => chat.folder === folder && chat.messages.length) || null;
    }

    /** For the list: groups by sketch, the open sketch first */
    groups(folder) {
        const groups = new Map();
        for (const chat of this.chats) {
            if (!chat.messages.length) continue;
            const key = chat.folder || '';
            if (!groups.has(key)) groups.set(key, { sketch: chat.sketch || 'Without a sketch', current: Boolean(key) && key === folder, chats: [] });
            groups.get(key).chats.push({ id: chat.id, title: chat.title });
        }
        return [...groups.values()].sort((a, b) => b.current - a.current);
    }

    save() {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.saveNow(), SAVE_DELAY);
    }

    saveNow() {
        clearTimeout(this.timer);
        try {
            fs.mkdirSync(path.dirname(this.file), { recursive: true });
            // Written to a second file first, so that a crash cannot leave half a file
            fs.writeFileSync(`${this.file}.new`, JSON.stringify({ version: 1, chats: this.chats.filter(chat => chat.messages.length) }));
            fs.renameSync(`${this.file}.new`, this.file);
        } catch (error) {
            console.error('[AI.duino] Saving chats:', error);
        }
    }
}

module.exports = { ChatStore, titleOf };
