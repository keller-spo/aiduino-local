/*
 * AI.duino Local - Local AI in its own window
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Extensions cannot open a window of Arduino IDE. So the page is served on this computer only
 * (127.0.0.1) and shown by Edge or Chrome as an app window, without address bar and tabs.
 * The chat itself still runs in Arduino IDE, the window only shows it.
 *
 * Other programs and web pages must not get in: the address works once, after that a cookie
 * is needed, and requests with a foreign host or origin are refused.
 */

"use strict";

const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const MAX_BODY = 20e6;      // a question with three pictures
const COOKIE = 'aiduino';
const TICKET_MS = 60000;
const SIZE = '1080,760';

/** Browsers that can show a page as an app window */
function browsers(platform = process.platform, env = process.env) {
    if (platform === 'win32') {
        const bases = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);
        return ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe']
            .flatMap(file => bases.map(base => path.win32.join(base, file)));
    }
    if (platform === 'darwin') {
        return ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].map(name => `/Applications/${name}.app/Contents/MacOS/${name}`);
    }
    return ['google-chrome', 'google-chrome-stable', 'microsoft-edge', 'chromium', 'chromium-browser', 'brave-browser']
        .flatMap(name => [`/usr/bin/${name}`, `/snap/bin/${name}`]);
}

const findBrowser = (platform, env) => browsers(platform, env).find(file => fs.existsSync(file)) || null;

const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

class WindowServer {
    /** @param {{service: Object, html: Function}} options - html(kind) makes the page */
    constructor({ service, html }) {
        this.service = service;
        this.html = html;
        this.server = null;
        this.tickets = new Map();
        this.key = crypto.randomBytes(24).toString('hex');
        this.open = new Set();
    }

    async start() {
        if (this.server) return;
        const server = http.createServer((request, response) => {
            this.answer(request, response).catch(() => { if (!response.headersSent) response.writeHead(500); response.end(); });
        });
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        this.server = server;
        this.host = `127.0.0.1:${server.address().port}`;
    }

    /** Address for one window. It works once and only for a minute. */
    address() {
        const ticket = crypto.randomBytes(24).toString('hex');
        this.tickets.set(ticket, Date.now() + TICKET_MS);
        return `http://${this.host}/${ticket}/`;
    }

    allowed(request) {
        const { host, origin, cookie = '' } = request.headers;
        if (host !== this.host || (origin && origin !== `http://${this.host}`)) return false;
        const value = cookie.split(/;\s*/).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';
        return same(value, this.key);
    }

    async answer(request, response) {
        const route = new URL(request.url, `http://${this.host}`).pathname;
        const refuse = () => { response.writeHead(403, { 'Content-Type': 'text/plain' }); response.end('Open this window from Arduino IDE.'); };
        const ticket = route.match(/^\/([0-9a-f]{48})\/$/)?.[1];
        if (ticket) {
            const valid = this.tickets.get(ticket) > Date.now() && request.headers.host === this.host;
            this.tickets.delete(ticket);
            if (!valid) { refuse(); return; }
            response.writeHead(302, { Location: '/', 'Set-Cookie': `${COOKIE}=${this.key}; HttpOnly; SameSite=Strict; Path=/` });
            response.end();
            return;
        }
        if (!this.allowed(request)) { refuse(); return; }

        if (request.method === 'GET' && route === '/') {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
            response.end(this.html('window'));
        } else if (request.method === 'GET' && route === '/events') {
            response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
            response.write(':\n\n');
            const client = { kind: 'window', post: message => response.write(`data: ${JSON.stringify(message)}\n\n`) };
            const connection = this.service.connect(client);
            this.open.add(client);
            const alive = setInterval(() => response.write(':\n\n'), 20000);
            request.on('close', () => { clearInterval(alive); connection.dispose(); this.open.delete(client); });
        } else if (request.method === 'POST' && route === '/message' && /^application\/json/.test(request.headers['content-type'] || '')) {
            const chunks = [];
            let size = 0;
            for await (const chunk of request) {
                size += chunk.length;
                if (size > MAX_BODY) { response.writeHead(413); response.end(); return; }
                chunks.push(chunk);
            }
            const message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            response.writeHead(204);
            response.end();
            const client = [...this.open].pop() || { kind: 'window', post: () => { } };
            this.service.handle(message, client).catch(error => console.error('[AI.duino] Local AI:', error));
        } else {
            response.writeHead(404);
            response.end();
        }
    }

    /** @returns {Promise<boolean>} false if there is no browser for it */
    async show() {
        const browser = findBrowser();
        if (!browser) return false;
        await this.start();
        return new Promise(resolve => {
            const child = spawn(browser, [`--app=${this.address()}`, `--window-size=${SIZE}`, '--no-first-run', '--no-default-browser-check'], { detached: true, stdio: 'ignore' });
            child.once('error', () => resolve(false));
            child.once('spawn', () => { child.unref(); resolve(true); });
        });
    }

    dispose() {
        this.server?.closeAllConnections?.();
        this.server?.close();
        this.server = null;
    }
}

module.exports = { WindowServer, findBrowser, browsers };
