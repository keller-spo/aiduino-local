/** Memory for one token of context, from the first part of a .gguf file. The numbers stand before the long word list. */
const SIZES = [1, 1, 2, 2, 4, 4, 4, 1, 0, 0, 8, 8, 8];

export function readHeader(buffer) {
    let at = 24;
    if (buffer.toString('latin1', 0, 4) !== 'GGUF') return {};
    const number = type => {
        const start = at;
        at += SIZES[type];
        switch (type) {
            case 0: return buffer.readUInt8(start);
            case 1: return buffer.readInt8(start);
            case 2: return buffer.readUInt16LE(start);
            case 3: return buffer.readInt16LE(start);
            case 4: return buffer.readUInt32LE(start);
            case 5: return buffer.readInt32LE(start);
            case 6: return buffer.readFloatLE(start);
            case 7: return buffer.readUInt8(start) !== 0;
            case 10: return Number(buffer.readBigUInt64LE(start));
            case 11: return Number(buffer.readBigInt64LE(start));
            case 12: return buffer.readDoubleLE(start);
            default: throw new Error('type');
        }
    };
    const text = () => { const length = number(10); at += length; if (at > buffer.length) throw new Error('end'); return buffer.toString('utf8', at - length, at); };
    const info = {};
    try {
        const count = Number(buffer.readBigUInt64LE(16));
        for (let i = 0; i < count; i++) {
            const key = text(), type = number(4);
            if (type === 8) info[key] = text();
            else if (type === 9) {
                const inner = number(4), length = number(10);
                const list = [];
                for (let j = 0; j < length; j++) { const value = inner === 8 ? text() : number(inner); if (j < 512) list.push(value); }
                info[key] = list;
            } else info[key] = number(type);
        }
    } catch { /* the rest is not in this part, and not needed */ }
    return info;
}

export const memoryFromHeader = buffer => memoryFromInfo(readHeader(buffer));

/** info: what the file or Ollama says about the model */
export function memoryFromInfo(info) {
    const kind = info['general.architecture'];
    const get = name => info[`${kind}.${name}`];
    const layers = get('block_count');
    if (!kind || !layers) return {};
    const most = value => Array.isArray(value) ? value : null;
    const heads = most(get('attention.head_count'))?.find(Boolean) || get('attention.head_count') || 1;
    const size = get('attention.key_length') || (get('embedding_length') || 0) / heads;
    const kv = get('attention.head_count_kv');
    // Some have a different number for each layer, 0 means a layer that needs no memory for the context
    const all = most(kv) ? kv.reduce((sum, value) => sum + value, 0) : layers * (kv || heads);
    const window = get('attention.sliding_window');
    return { perToken: Math.round(2 * 2 * all * size / 1000), arch: kind, context: get('context_length') || null, ...(window && { window }) };
}
