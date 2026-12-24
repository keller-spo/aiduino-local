const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const path = require('node:path');
const advisor = require('../out/features/localAi/advisor');
const { models } = require('../out/features/localAi/models.json');
const { Ollama, OpenAiServer } = require('../out/features/localAi/engines');
const { ChatStore, titleOf } = require('../out/features/localAi/chatStore');
const { build, tokens } = require('../out/features/localAi/prompt');
const { parseRegistry } = require('../out/features/localAi/hardware');
const { WindowServer } = require('../out/features/localAi/windowServer');
const { parseErrors, shorten } = require('../out/features/fixThis/parseErrors');
const gguf = require('../out/features/localAi/gguf');
const { isFromOllama } = require('../out/features/localAi/ollamaSetup');

const pc = (ramGB, vramGB, more) => ({ ramGB, cores: 6, diskGB: 200, gpus: vramGB ? [{ name: 'Card', vramGB, usable: true }] : [], ...more });
const best = hardware => advisor.recommend(hardware, models).picks.map(model => model.id);

// ===== What fits =====

test('a weak PC gets suggestions only, a very weak one gets an honest no', () => {
    const weak = advisor.recommend(pc(7.8), models);
    assert.deepEqual([weak.picks.length, weak.why, weak.helper.id], [0, 'weak', 'qwen2.5-coder:1.5b']);
    assert.equal(advisor.recommend(pc(7.8), models, { helper: false }).helper, null);
    const none = advisor.recommend(pc(3.9), models);
    assert.deepEqual([none.picks.length, none.why, none.helper], [0, 'memory', null]);
    assert.equal(advisor.recommend(pc(15.8, 0, { diskGB: 6 }), models).why, 'disk');
});

test('every pick leaves room, on every kind of PC', () => {
    for (const ram of [4, 6, 8, 12, 16, 24, 32, 64]) for (const vram of [0, 2, 4, 6, 8, 10, 12, 16, 24]) for (const disk of [3, 12, 30, 300]) {
        const hardware = pc(ram, vram, { diskGB: disk });
        const { picks } = advisor.recommend(hardware, models);
        assert.ok(picks.length <= 3);
        for (const model of picks) {
            const needs = advisor.memoryNeeded(model);
            assert.ok(model.spillGB ? needs - model.spillGB <= vram - 1.49 && model.spillGB <= ram - 5.5 : model.on === 'gpu' ? needs <= vram - 1.5 : needs <= ram - 5.5, `${model.id} on ${ram}/${vram}`);
            assert.ok(model.sizeGB <= disk - 9, `${model.id} on a disk with ${disk}`);
            assert.ok(model.seconds <= 60);
        }
        if (picks.length) assert.equal(picks.filter(model => model.best).length, 1);
    }
});

test('colours: green is easy and fast, orange fits, red is tight and never recommended', () => {
    const level = (id, hardware) => advisor.rate(models.find(model => model.id === id), hardware).level;
    assert.equal(level('qwen2.5-coder:1.5b', pc(7.8)), 'orange');       // 10 seconds on the processor
    assert.equal(level('qwen2.5-coder:3b', pc(7.8)), 'red');
    assert.equal(level('qwen2.5-coder:7b', pc(7.8)), 'none');
    assert.equal(level('qwen2.5-coder:7b', pc(15.8, 8)), 'orange');
    assert.equal(level('qwen2.5-coder:7b', pc(31.8, 12)), 'green');
    assert.equal(level('qwen2.5-coder:14b', pc(31.8, 12)), 'orange');       // a bit too big for the card, the rest goes into the normal memory
    assert.equal(level('qwen2.5-coder:14b', pc(5.5, 12)), 'red');            // no room there
    for (const ram of [4, 6, 8, 12, 16, 24, 32, 64]) for (const vram of [0, 4, 6, 8, 12, 16, 24]) {
        const hardware = pc(ram, vram);
        assert.ok(advisor.recommend(hardware, models).picks.every(model => ['green', 'orange'].includes(model.level)));
        for (const model of models) {
            const result = advisor.rate(model, hardware), use = advisor.usage(result);
            assert.equal(result.fits, ['green', 'orange'].includes(result.level));
            if (result.level === 'green') assert.ok(result.speed === 'fast' && use.share < 0.75, model.id);
            if (result.level !== 'none') assert.ok(use.share < 1 || result.spillGB, model.id);
        }
    }
});

test('more hardware never gives a weaker best model', () => {
    const quality = hardware => Math.max(0, ...advisor.recommend(hardware, models).picks.map(model => model.quality));
    let last = 0;
    for (const vram of [4, 6, 8, 12, 16, 24]) { const now = quality(pc(32, vram)); assert.ok(now >= last, `${vram} GB`); last = now; }
});

test('graphics cards: old drivers and built-in graphics do not count', () => {
    assert.deepEqual(advisor.readNvidia('NVIDIA GeForce RTX 3060, 12288, 566.03\n', 'win32')[0], { name: 'GeForce RTX 3060', vramGB: 12, usable: true });
    assert.equal(advisor.readNvidia('NVIDIA GeForce GT 710, 2048, 475.14', 'win32')[0].usable, false);
    assert.deepEqual(advisor.readNvidia('NVIDIA-SMI has failed because it could not communicate with the driver', 'win32'), []);
    assert.equal(advisor.rateCard({ name: 'AMD Radeon RX 7800 XT', vramGB: 16 }).usable, true);
    assert.equal(advisor.rateCard({ name: 'AMD Radeon(TM) Graphics', vramGB: 4 }).usable, false);
    assert.equal(advisor.rateCard({ name: 'Intel(R) Iris(R) Xe Graphics', vramGB: 8 }).usable, false);
    const text = 'HKEY_LOCAL_MACHINE\\SYSTEM\\X\\0000\r\n    DriverDesc    REG_SZ    AMD Radeon RX 6600\r\n    HardwareInformation.qwMemorySize    REG_QWORD    0x1ff000000\r\n\r\nHKEY_LOCAL_MACHINE\\SYSTEM\\X\\0001\r\n    DriverDesc    REG_SZ    Other\r\n';
    assert.deepEqual(parseRegistry(text).map(card => [card.name, Math.round(card.vramGB)]), [['AMD Radeon RX 6600', 8]]);
});

test('only an installer that Ollama has signed is started', () => {
    assert.equal(isFromOllama('Valid|CN=Ollama Inc., O=Ollama Inc., C=US'), true);
    for (const text of ['', 'NotSigned|', 'HashMismatch|CN=Ollama Inc.', 'Valid|CN=Somebody']) assert.equal(isFromOllama(text), false);
});

// ===== Model files =====

/** Smallest table that a model file can have */
function writeGguf(file, entries) {
    const u32 = value => { const b = Buffer.alloc(4); b.writeUInt32LE(value); return b; };
    const u64 = value => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(value)); return b; };
    const text = value => Buffer.concat([u64(Buffer.byteLength(value)), Buffer.from(value)]);
    const parts = [Buffer.from('GGUF'), u32(3), u64(0), u64(Object.keys(entries).length)];
    for (const [key, value] of Object.entries(entries)) {
        parts.push(text(key));
        if (Array.isArray(value)) parts.push(u32(9), u32(8), u64(value.length), ...value.map(text));
        else if (typeof value === 'number') parts.push(u32(4), u32(value));
        else parts.push(u32(8), text(value));
    }
    fs.writeFileSync(file, Buffer.concat(parts));
}
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'aiduino-test-'));
test.after(() => fs.rmSync(folder, { recursive: true, force: true }));

test('reads what a model file can do', async () => {
    const file = path.join(folder, 'My Model 7B-Q4_K_M.gguf');
    writeGguf(file, { 'general.architecture': 'qwen2', 'general.name': 'My Model', 'qwen2.block_count': 28, 'qwen2.embedding_length': 3584, 'qwen2.attention.head_count': 28, 'qwen2.attention.head_count_kv': 4,
        'tokenizer.ggml.tokens': [...Array(70000).keys()].map(i => `word${i}`).concat('<|fim_prefix|>'), 'tokenizer.chat_template': '{{ messages }}' });
    const info = await gguf.read(file);
    assert.deepEqual([info.name, info.id, info.quant, info.size, info.chat, info.suggest, info.perToken], ['My Model', 'my-model-7b-q4_k_m', 'Q4_K_M', '7B', true, true, 57]);
});

test('refuses files that are no model', async () => {
    const file = path.join(folder, 'bad.gguf');
    fs.writeFileSync(file, 'hello world');
    await assert.rejects(gguf.read(file), /not a \.gguf model file/);
    writeGguf(file, { 'general.architecture': 'clip' });
    await assert.rejects(gguf.read(file), /looks at pictures/);
    fs.writeFileSync(file, Buffer.concat([Buffer.from('GGUF'), Buffer.from([3, 0, 0, 0]), Buffer.alloc(8, 255), Buffer.alloc(8, 255)]));
    await assert.rejects(gguf.read(file));
    assert.throws(() => gguf.partsOf(path.join(folder, 'big-00001-of-00003.gguf')), /3 parts/);
});

// ===== Talking to the programs =====

function serve(answer) {
    return new Promise(resolve => {
        const server = http.createServer(answer).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } }));
    });
}

test('Ollama: words arrive one by one, also when lines are torn apart', async () => {
    const server = await serve(async (request, response) => {
        const text = ['Hel', 'lo ', '✓'].map(content => JSON.stringify({ message: { content } }) + '\n').join('') + JSON.stringify({ done: true, eval_count: 30, eval_duration: 1e9, done_reason: 'length' });
        for (const byte of Buffer.from(text)) response.write(Buffer.from([byte]));
        response.end();
    });
    const words = [];
    const result = await new Ollama(server.url).chat({ model: { id: 'x' }, messages: [], onText: word => words.push(word) });
    server.close();
    assert.deepEqual(words, ['Hel', 'lo ', '✓']);
    assert.deepEqual([Math.round(result.perSecond), result.cut], [30, true]);
});

test('Ollama: errors are passed on, before and during the answer', async () => {
    let first = true;
    const server = await serve((request, response) => {
        if (first) { first = false; response.statusCode = 404; response.end('{"error":"model not found"}'); }
        else response.end('{"message":{"content":"a"}}\n{"error":"out of memory"}\n');
    });
    const ollama = new Ollama(server.url);
    await assert.rejects(ollama.chat({ model: { id: 'x' }, messages: [], onText() { } }), /model not found/);
    await assert.rejects(ollama.chat({ model: { id: 'x' }, messages: [], onText() { } }), /out of memory/);
    server.close();
});

test('a download that breaks off is no success', async () => {
    const server = await serve((request, response) => response.end('{"status":"pulling","digest":"a","total":10,"completed":5}\n'));
    await assert.rejects(new Ollama(server.url).download('x', { onProgress() { } }), /stopped/);
    server.close();
});

test('if Ollama cannot download a model, it is fetched directly, also over a bad line', async () => {
    const file = Buffer.from('GGUF'.repeat(60000)), eyes = Buffer.from('eyes'.repeat(9000)), sha = data => require('node:crypto').createHash('sha256').update(data).digest('hex');
    const taken = {}, asked = [];
    let created = null, broken = 0;
    const server = http.createServer(async (request, response) => {
        const body = [];
        for await (const chunk of request) body.push(chunk);
        const data = Buffer.concat(body), blob = request.url.match(/blobs\/sha256:(\w+)/)?.[1];
        if (request.url === '/api/pull') response.end('{"status":"pulling manifest"}\n{"error":"http: no Location header in response"}\n');
        else if (blob && request.method === 'HEAD') { response.statusCode = taken[blob] ? 200 : 404; response.end(); }
        else if (blob) { if (sha(data) !== blob) response.statusCode = 400; else taken[blob] = true; response.end(); }
        else if (request.url === '/api/create') { created = JSON.parse(data); response.end('{"status":"success"}\n'); }
        else if (request.url.startsWith('/me/x/resolve/main/')) { response.writeHead(302, { Location: `/cdn/${request.url.split('/').pop()}` }); response.end(); }
        else {
            const all = request.url.includes('eyes') ? eyes : file, from = Number(request.headers.range?.match(/\d+/)?.[0] || 0);
            asked.push(from);
            response.writeHead(from ? 206 : 200, { 'Content-Length': all.length - from });
            if (all === file && broken++ < 1) response.write(all.subarray(from, from + 100000), () => response.destroy());
            else response.end(all.subarray(from));
        }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}`, ollama = new Ollama(url, url);
    const model = { repo: 'me/x', parts: [{ path: 'x-Q4_K_M.gguf', bytes: file.length, sha: sha(file) }, { path: 'eyes.gguf', bytes: eyes.length, sha: sha(eyes) }] };
    let last = null;
    await ollama.download('hf.co/me/x:x-Q4_K_M.gguf', { onProgress: progress => { last = progress; } }, model);
    assert.deepEqual(created, { model: 'hf.co/me/x:x-Q4_K_M.gguf', files: { 'x-Q4_K_M.gguf': `sha256:${sha(file)}`, 'eyes.gguf': `sha256:${sha(eyes)}` }, stream: true });
    assert.ok(asked[1] > 0, 'goes on where it stopped');
    assert.equal(last.done, last.total);
    // An exchanged file is refused, and without the parts the message of Ollama stays
    const wrong = { ...model, parts: [{ ...model.parts[0], sha: sha(eyes).replace(/^./, digit => digit === '0' ? '1' : '0') }] };
    await assert.rejects(ollama.download('x', { onProgress() {} }, wrong));
    await assert.rejects(ollama.download('x', { onProgress() {} }), /Location header/);
    server.close();
});

test('LM Studio: stream with [DONE] and the number of words', async () => {
    const server = await serve((request, response) => response.end('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: {"choices":[{"delta":{"content":"!"},"finish_reason":"stop"}]}\n\ndata: {"choices":[],"usage":{"completion_tokens":2}}\n\ndata: [DONE]\n\n'));
    let text = '';
    const result = await new OpenAiServer(server.url).chat({ model: { id: 'x' }, messages: [], onText: word => { text += word; } });
    server.close();
    assert.equal(text, 'Hi!');
    assert.equal(result.words, 2);
});

// ===== Chats and prompt =====

test('chats are saved, grouped by sketch, and survive a broken file', () => {
    const file = path.join(folder, 'chats.json');
    const store = new ChatStore(file);
    const a = store.create({ name: 'one', folder: '/one' }), b = store.create({ name: 'two', folder: '/two' });
    store.add(a, { role: 'user', content: 'Why does my LED blink so fast when I press the button twice?' });
    store.add(b, { role: 'user', content: 'x' });
    store.create({ name: 'empty', folder: '/e' });
    store.saveNow();
    const again = new ChatStore(file);
    assert.deepEqual(again.groups('/one').map(group => [group.sketch, group.current, group.chats.length]), [['one', true, 1], ['two', false, 1]]);
    assert.equal(again.latest('/two').id, b.id);
    fs.writeFileSync(file, '{ broken');
    assert.equal(new ChatStore(file).chats.length, 0);
    assert.ok(fs.existsSync(`${file}.broken`));
    assert.ok(titleOf('Why does my LED blink so fast when I press the button twice?').length <= 43);
});

test('the prompt always fits and keeps the place of the cursor', () => {
    const text = Array.from({ length: 4000 }, (_, i) => `  digitalWrite(${i}, HIGH);`).join('\n');
    const messages = Array.from({ length: 41 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `message ${i} `.repeat(60) }));
    for (const context of [4096, 8192, 32768]) {
        const result = build({ messages, context, sketch: { name: 'a.ino', text, line: 2000, board: 'Uno', problems: ['Line 3: Pin 7 cannot dim'], tabs: [{ name: 'b.h', text }], libraries: [{ name: 'Servo', text }] } });
        assert.ok(result.reduce((sum, message) => sum + tokens(message.content), 0) <= context - 1000, `${context}`);
        assert.match(result[0].content, /digitalWrite\(2000, HIGH\)/);
        assert.match(result[0].content, /Line 3: Pin 7 cannot dim/);
        assert.equal(result[1].role, 'user');
        assert.equal(result[result.length - 1].content, messages[40].content);
    }
});

test('pictures: kept as files, sent to models that can see, and removed with the chat', () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-'));
    const store = new ChatStore(path.join(folder, 'chats.json'));
    const url = `data:image/jpeg;base64,${Buffer.from('not really a picture').toString('base64')}`;
    const name = store.addPicture(url);
    assert.equal(store.picture(name).data, url.split(',')[1]);
    for (const wrong of ['data:text/html;base64,PGI+', 'https://example.com/a.jpg', 'data:image/svg+xml;base64,PHN2Zz4=', '']) assert.equal(store.addPicture(wrong), null);
    for (const wrong of ['../chats.json', 'chats.json', '..\\x.jpg', '']) assert.equal(store.picture(wrong), null);

    const chat = store.create({ name: 'a', folder: '/a' });
    for (let i = 0; i < 5; i++) store.add(chat, { role: i % 2 ? 'assistant' : 'user', content: `text ${i}`, ...(i % 2 === 0 && { pictures: [name, name] }) });
    const count = options => build({ messages: chat.messages, sketch: null, context: 8192, ...options }).flatMap(message => message.pictures || []).length;
    assert.equal(count(), 2);
    assert.equal(count({ context: 16384 }), 3);
    assert.equal(count({ sees: false }), 0);
    assert.match(build({ messages: chat.messages, sketch: null, context: 8192 })[0].content, /Never guess a pin/);
    assert.doesNotMatch(build({ messages: chat.messages, sketch: null, context: 8192, sees: false })[0].content, /picture/);
    store.remove(chat.id);
    assert.deepEqual(fs.readdirSync(path.join(folder, 'local-pictures')), []);
});

test('failed answers are not sent to the model', () => {
    const result = build({ context: 8192, sketch: null, messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: '', error: 'x' }, { role: 'user', content: 'b' }] });
    assert.deepEqual(result.slice(1).map(message => message.content), ['a', 'b']);
});

// ===== Own window =====

test('the window lets nobody else in', async () => {
    const got = [];
    const windows = new WindowServer({ html: () => '<p>page</p>', service: { connect: () => ({ dispose() { } }), handle: async message => { got.push(message); } } });
    await windows.start();
    const ask = (route, options = {}) => new Promise((resolve, reject) => {
        const call = http.request(`http://${windows.host}${route}`, { method: options.body ? 'POST' : 'GET', headers: options.headers }, response => { let text = ''; response.on('data', part => { text += part; }); response.on('end', () => resolve({ status: response.statusCode, text, cookie: response.headers['set-cookie']?.[0] })); });
        call.on('error', reject);
        call.end(options.body);
    });
    assert.equal((await ask('/')).status, 403);
    const route = new URL(windows.address()).pathname;
    assert.equal((await ask(route, { headers: { Host: 'evil.com' } })).status, 403);
    const route2 = new URL(windows.address()).pathname;
    const { status, cookie } = await ask(route2);
    assert.equal(status, 302);
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    assert.equal((await ask(route2)).status, 403, 'works only once');
    const Cookie = cookie.split(';')[0], json = { 'Content-Type': 'application/json' };
    assert.equal((await ask('/', { headers: { Cookie } })).text, '<p>page</p>');
    assert.equal((await ask('/', { headers: { Cookie, Host: 'evil.com' } })).status, 403);
    assert.equal((await ask('/message', { headers: { ...json, Cookie, Origin: 'http://evil.com' }, body: '{}' })).status, 403);
    assert.equal((await ask('/message', { headers: { ...json, Cookie: 'aiduino=wrong' }, body: '{}' })).status, 403);
    assert.equal(got.length, 0);
    assert.equal((await ask('/message', { headers: { ...json, Cookie, Origin: `http://${windows.host}` }, body: '{"type":"stop"}' })).status, 204);
    assert.deepEqual(got, [{ type: 'stop' }]);
    windows.dispose();
});

// ===== Fix this =====

test('reads compiler errors of Windows and Linux', () => {
    const folderName = 'C:\\Users\\Ada\\Documents\\Arduino\\a b';
    const output = `${folderName}\\a b.ino: In function 'void loop()':\r\n${folderName}\\a b.ino:11:3: error: 'digitalWrte' was not declared in this scope\r\n   digitalWrte(LED, HIGH);\r\n   ^~~\r\nexit status 1\r\n\r\nCompilation error: 'digitalWrte' was not declared in this scope`;
    const result = parseErrors(output);
    assert.equal(result.failed, true);
    assert.deepEqual(result.errors, [{ file: `${folderName}\\a b.ino`, line: 11, column: 3, message: "'digitalWrte' was not declared in this scope" }]);
    assert.doesNotMatch(shorten(result.text, folderName), /Ada|exit status|Compilation error/);
    assert.equal(parseErrors('/x/a.ino:3:10: fatal error: Foo.h: No such file or directory\ncompilation terminated.\nexit status 1').errors[0].message, 'Foo.h: No such file or directory');
    assert.equal(parseErrors("a.o: In function `main':\nundefined reference to `foo()'\ncollect2: error: ld returned 1 exit status").errors[0].file, null);
});

test('no error, no help', () => {
    assert.equal(parseErrors('Sketch uses 924 bytes (2%) of program storage space.').failed, false);
    assert.equal(parseErrors('/x/a.ino:3:10: warning: unused variable').failed, false);
    assert.equal(parseErrors('').failed, false);
});
