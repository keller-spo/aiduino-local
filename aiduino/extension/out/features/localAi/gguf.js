/*
 * AI.duino Local - Read what a .gguf model file says about itself
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Only the table at the start of the file is read: name, size, how strongly it is
 * compressed, and whether it can chat or complete code. The format is described at
 * https://github.com/ggml-org/ggml/blob/master/docs/gguf.md
 */

"use strict";

const fs = require('fs');
const path = require('path');

const CHUNK = 1 << 20;
const MAX_TABLE = 256 * CHUNK;      // a broken file must not fill the memory
const MAX_ENTRIES = 100000;
const SIZES = [1, 1, 2, 2, 4, 4, 4, 1, 0, 0, 8, 8, 8];  // bytes by type; 8 is text, 9 is a list
const TEXT = 8, LIST = 9;
const FILE_TYPES = { 0: 'F32', 1: 'F16', 2: 'Q4_0', 3: 'Q4_1', 7: 'Q8_0', 8: 'Q5_0', 9: 'Q5_1', 10: 'Q2_K', 11: 'Q3_K_S', 12: 'Q3_K_M', 13: 'Q3_K_L', 14: 'Q4_K_S', 15: 'Q4_K_M', 16: 'Q5_K_S', 17: 'Q5_K_M', 18: 'Q6_K', 19: 'IQ2_XXS', 20: 'IQ2_XS', 22: 'IQ3_XS', 24: 'IQ1_S', 30: 'IQ4_XS', 32: 'BF16' };
const FIM_WORDS = ['<|fim_prefix|>', '<fim_prefix>', '<PRE>', '<|fim_begin|>', '<｜fim▁begin｜>'];
const PART = /^(.+)-(\d{5})-of-(\d{5})\.gguf$/i;

class Reader {
    constructor(handle) {
        this.handle = handle;
        this.buffer = Buffer.alloc(0);
        this.start = 0;     // place of the buffer in the file
        this.at = 0;
    }

    /** Make sure that the next bytes are in the buffer */
    async need(count) {
        const local = this.at - this.start;
        if (local + count <= this.buffer.length) return local;
        if (this.at + count > MAX_TABLE) throw new Error('The start of this file is too large for a model file.');
        const next = Buffer.alloc(Math.max(count, CHUNK));
        const { bytesRead } = await this.handle.read(next, 0, next.length, this.at);
        if (bytesRead < count) throw new Error('This file is cut off. Download it again.');
        this.buffer = next.subarray(0, bytesRead);
        this.start = this.at;
        return 0;
    }

    async number(type) {
        const at = await this.need(SIZES[type]);
        this.at += SIZES[type];
        const b = this.buffer;
        switch (type) {
            case 0: return b.readUInt8(at);
            case 1: return b.readInt8(at);
            case 2: return b.readUInt16LE(at);
            case 3: return b.readInt16LE(at);
            case 4: return b.readUInt32LE(at);
            case 5: return b.readInt32LE(at);
            case 6: return b.readFloatLE(at);
            case 7: return b.readUInt8(at) !== 0;
            case 10: return Number(b.readBigUInt64LE(at));
            case 11: return Number(b.readBigInt64LE(at));
            case 12: return b.readDoubleLE(at);
            default: throw new Error('This is not a model file that can be read.');
        }
    }

    async text() {
        const length = await this.number(10);
        if (length > 16 * CHUNK) throw new Error('This is not a model file that can be read.');
        const at = await this.need(length);
        this.at += length;
        return this.buffer.toString('utf8', at, at + length);
    }

    /** Lists are long (all words of the model). They are skipped, but the words for code completion are noticed. */
    async list(found) {
        const type = await this.number(4);
        const count = await this.number(10);
        if (type === TEXT) {
            for (let i = 0; i < count; i++) {
                const word = await this.text();
                if (word.length < 20 && FIM_WORDS.includes(word)) found.fim = true;
            }
        } else if (type !== LIST && SIZES[type]) {
            this.at += count * SIZES[type];
        } else {
            throw new Error('This is not a model file that can be read.');
        }
        return null;
    }

    value(type, found) {
        return type === TEXT ? this.text() : type === LIST ? this.list(found) : this.number(type);
    }
}

/** All files of a model that was split into parts */
function partsOf(file) {
    const match = path.basename(file).match(PART);
    if (!match) return [file];
    const total = Number(match[3]);
    const parts = Array.from({ length: total }, (_, i) =>
        path.join(path.dirname(file), `${match[1]}-${String(i + 1).padStart(5, '0')}-of-${match[3]}.gguf`));
    const missing = parts.filter(part => !fs.existsSync(part));
    if (missing.length) throw new Error(`This model has ${total} parts. Missing next to it: ${path.basename(missing[0])}`);
    return parts;
}

/** Name for Ollama: small letters, digits, dots and dashes */
function tidyName(name) {
    return name.toLowerCase().replace(/\.gguf$/, '').replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '').slice(0, 60) || 'my-model';
}

/**
 * @param {string} file - Path of the .gguf file
 * @returns {Promise<Object>} {name, id, files, sizeGB, perToken, quant, size, context, chat, suggest}
 */
async function read(file) {
    const files = partsOf(file);
    const handle = await fs.promises.open(files[0], 'r');
    try {
        const reader = new Reader(handle);
        const at = await reader.need(4);
        if (reader.buffer.toString('latin1', at, at + 4) !== 'GGUF') throw new Error('This is not a .gguf model file.');
        reader.at += 4;
        const version = await reader.number(4);
        if (version < 2 || version > 3) throw new Error(`This file uses GGUF version ${version}, which is not supported.`);
        await reader.number(10);    // number of tensors
        const count = await reader.number(10);
        if (count > MAX_ENTRIES) throw new Error('This is not a model file that can be read.');
        const info = {}, found = { fim: false };
        for (let i = 0; i < count; i++) {
            const key = await reader.text();
            info[key] = await reader.value(await reader.number(4), found);
        }

        const kind = info['general.architecture'] || '';
        if (kind === 'clip' || info['general.type'] === 'mmproj') throw new Error('This file is only the part of a model that looks at pictures. Pick the main file.');
        if (info['general.type'] === 'adapter') throw new Error('This file is an add-on (LoRA) for another model, not a model.');
        const get = key => info[`${kind}.${key}`];
        const baseName = path.basename(files[0]).replace(PART, '$1').replace(/\.gguf$/i, '');
        const sizeGB = files.reduce((sum, part) => sum + fs.statSync(part).size, 0) / 1e9;
        const heads = get('attention.head_count') || 1;
        const headSize = get('attention.key_length') || (get('embedding_length') || 0) / heads;
        const perToken = 2 * 2 * (get('block_count') || 0) * (get('attention.head_count_kv') || heads) * headSize / 1000;
        const fim = found.fim || Object.keys(info).some(key => /tokenizer\.ggml\.(fim_pre|prefix)_token_id/.test(key));
        const onlyCompletes = /complet|fim\b|autocomplete|[-_. ]base\b/i.test(`${baseName} ${info['general.name'] || ''}`);
        return {
            name: info['general.name'] && info['general.name'].length < 60 ? info['general.name'] : baseName,
            fileName: baseName,
            id: tidyName(baseName),
            files, sizeGB,
            perToken: Math.round(perToken) || 60,
            quant: baseName.match(/\b(I?Q\d_[A-Z0-9_]+|BF16|F16|F32)\b/i)?.[1].toUpperCase() || FILE_TYPES[info['general.file_type']] || '',
            size: info['general.size_label'] || baseName.match(/\b(\d+(?:\.\d+)?[BM])\b/i)?.[1].toUpperCase() || '',
            context: get('context_length') || null,
            chat: Boolean(info['tokenizer.chat_template']) && !onlyCompletes,
            suggest: fim
        };
    } finally {
        await handle.close();
    }
}

module.exports = { read, tidyName, partsOf };
