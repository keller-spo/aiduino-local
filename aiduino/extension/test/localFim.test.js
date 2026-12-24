// Run with: node --test test/*.test.js
"use strict";
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fim = require('../out/features/inlineCompletion/localFim');

function serve(handler) {
    return new Promise(resolve => {
        const server = http.createServer((req, res) => {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => handler(req, res, body ? JSON.parse(body) : null));
        }).listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
    });
}
const json = (res, data, code = 200) => { res.writeHead(code); res.end(JSON.stringify(data)); };
const clean = (raw, prefix, suffix = '', maxLines) => fim.cleanCompletion(raw, { prefix, suffix, maxLines });

test('model names', () => {
    const list = ['llama3:latest', 'hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M'];
    assert.equal(fim.pickModel(list, 'Ki-Complete-1.5B:Q4_K_M'), list[1]);
    assert.equal(fim.pickModel(list, 'missing'), list[1]);
    assert.equal(fim.pickModel(['llama3:latest'], 'missing'), null);
    // Whoever has made it
    for (const name of ['hf.co/a/cellsense-fim-1.5b-GGUF:Q4_K_M', 'hf.co/b/tiny-autocomplete:Q8_0', 'qwen2.5-coder:1.5b']) assert.equal(fim.pickModel(['llama3:latest', name], ''), name);
});

test('positions', () => {
    assert.ok(fim.isGoodPosition('int a = ', '\nfoo'));
    assert.ok(fim.isGoodPosition('pinMode(', ');\n'));
    assert.ok(!fim.isGoodPosition('int a', 'bc = 1;'));
    assert.ok(!fim.isGoodPosition('', ''));
});

test('finishes a line and stops', () => {
    assert.equal(clean('LED_BUILTIN, OUTPUT);\n  Serial.begin(9600);', '  pinMode('), 'LED_BUILTIN, OUTPUT);');
    assert.equal(clean('13, OUTPUT);', '  pinMode(', ');\n}'), '13, OUTPUT');
});

test('blocks', () => {
    assert.equal(clean('\n  digitalWrite(13, HIGH);\n}\nint x;', 'void loop() {', '\n}\n'), '\n  digitalWrite(13, HIGH);');
    assert.equal(clean('\n  delay(1);\n}\nvoid other() {}', 'void loop() {', ''), '\n  delay(1);\n}');
    assert.equal(clean('\n  if (a) {\n    b();\n  }\n}', 'void loop() {', '\n}'), '\n  if (a) {\n    b();\n  }');
    assert.equal(clean('a();\nb();\nc();', 'void f() {\n  ', '', 2), 'a();\nb();');
    assert.equal(clean('Serial.println("}");\ndelay(5);', 'void f() {\n  ', '\n}'), 'Serial.println("}");\ndelay(5);');
});

test('no junk', () => {
    assert.equal(clean('x;<|fim_pad|>rest', 'int '), 'x;');
    assert.equal(clean('  delay(100);', 'void f() {\n  delay(100);\n', '\n}'), '');
    assert.equal(clean('   \n', 'int a;\n'), '');
});

test('Windows line endings', () => {
    const { prefix, suffix } = fim.splitAtCursor('a\r\nb\r\nc', 4);
    assert.equal(prefix, 'a\nb');
    assert.equal(suffix, '\nc');
});

test('Ollama request', async () => {
    let sent;
    const { server, url } = await serve((req, res, body) => {
        if (req.url === '/api/tags') return json(res, { models: [{ name: 'hf.co/KvcHub/Ki-Complete-1.5B:Q4_K_M' }] });
        sent = body;
        json(res, { response: '13, OUTPUT);' });
    });
    const found = await fim.findServer({ url });
    assert.equal(found.engine, 'ollama');
    const text = await fim.complete(found, { fileName: 'a.ino', prefix: 'pinMode(', suffix: '\n', extra: [{ name: 'b.h', text: 'int b;' }] });
    assert.equal(text, '13, OUTPUT);');
    assert.equal(sent.raw, true);
    assert.equal(sent.prompt, '<|repo_name|>arduino-sketch\n<|file_sep|>b.h\nint b;\n<|file_sep|>a.ino\n<|fim_prefix|>pinMode(<|fim_suffix|>\n<|fim_middle|>');
    server.close();
});

test('llama.cpp request', async () => {
    let sent;
    const { server, url } = await serve((req, res, body) => {
        if (req.url === '/health') return json(res, { status: 'ok' });
        if (req.url !== '/infill') return json(res, { error: 'no' }, 404);
        sent = body;
        json(res, { content: '9600);' });
    });
    const found = await fim.findServer({ url });
    assert.equal(found.engine, 'llamacpp');
    assert.equal(await fim.complete(found, { fileName: 'a.ino', prefix: 'Serial.begin(', suffix: '' }), '9600);');
    assert.equal(sent.input_prefix, 'Serial.begin(');
    server.close();
});

test('cancelling closes the connection', async () => {
    let closed;
    const gone = new Promise(resolve => { closed = resolve; });
    const { server, url } = await serve((req, res) => { res.on('close', closed); });
    const run = fim.complete({ engine: 'ollama', url, model: 'm' },
        { fileName: 'a.ino', prefix: 'x', suffix: '', onCancel: abort => setTimeout(abort, 50) });
    await assert.rejects(run, /Cancelled/);
    await gone;
    server.close();
});
