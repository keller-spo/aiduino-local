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
const MAX_PICTURE = 6e6;    // characters
const KINDS = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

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
        this.folder = path.join(path.dirname(file), 'local-pictures');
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
        const all = [chat, ...this.chats.filter(other => other !== chat)];
        this.chats = all.slice(0, MAX_CHATS);
        all.slice(MAX_CHATS).forEach(old => this.dropPictures(old));
        this.save();
    }

    rename(id, title) {
        const chat = this.get(id);
        if (chat && title.trim()) { chat.title = title.trim().slice(0, 80); this.save(); }
    }

    remove(id) {
        this.dropPictures(this.get(id));
        this.chats = this.chats.filter(chat => chat.id !== id);
        this.save();
    }

    /** Pictures are files of their own, the chats only know their names. @returns {string|null} name */
    addPicture(url) {
        const match = String(url).slice(0, MAX_PICTURE + 1).match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/);
        if (!match || url.length > MAX_PICTURE) return null;
        const name = `${newId()}.${match[1] === 'jpeg' ? 'jpg' : match[1]}`;
        fs.mkdirSync(this.folder, { recursive: true });
        fs.writeFileSync(path.join(this.folder, name), Buffer.from(match[2], 'base64'));
        return name;
    }

    /** @returns {{kind: string, data: string}|null} data is base64 */
    picture(name) {
        const type = String(name).match(/^[a-z0-9]+\.(jpg|png|webp)$/)?.[1];
        if (!type) return null;
        try { return { kind: KINDS[type], data: fs.readFileSync(path.join(this.folder, name)).toString('base64') }; } catch { return null; }
    }

    dropPictures(chat) {
        for (const message of chat?.messages || []) {
            for (const name of message.pictures || []) if (this.picture(name)) fs.rmSync(path.join(this.folder, name), { force: true });
        }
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
