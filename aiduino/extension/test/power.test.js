const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { Power } = require('../out/features/localAi/power');
const { Ollama } = require('../out/features/localAi/engines');

// Stands in for the ollama program: "serve" answers like it and writes down what happens
const FAKE = `#!${process.execPath}
const http = require('http'), fs = require('fs'), log = text => fs.appendFileSync(process.env.FAKE_LOG, text + '\\n');
log('start'); process.on('SIGTERM', () => { log('end'); process.exit(0); });
http.createServer(async (question, answer) => { let body = ''; for await (const part of question) body += part;
    if (question.url === '/api/generate') { const { model, keep_alive } = JSON.parse(body); log(\`\${keep_alive === 0 ? 'unload' : 'load'} \${model}\`); }
    answer.end(JSON.stringify({ version: '1' })); }).listen(Number(process.env.FAKE_PORT), '127.0.0.1');`;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, text, ms = 9000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await check()) return; assert.fail(text); }

let port = 8460;
/** A PC with Ollama, and windows of Arduino IDE that are processes of their own */
function pc(t) {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'power-')), program = path.join(folder, 'ollama'), log = path.join(folder, 'log');
    fs.writeFileSync(program, FAKE, { mode: 0o755 });
    fs.writeFileSync(log, '');
    process.env.FAKE_PORT = String(++port); process.env.FAKE_LOG = log;
    const ollama = new Ollama(`http://127.0.0.1:${port}`), said = () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean), powers = [];
    const open = async (start = true) => {
        const ide = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
        const states = [], power = new Power({ ollama, folder, program: () => program, models: async () => [{ id: 'chat', options: {} }, { id: 'small', options: {} }], onChange: state => states.push(state), pid: ide.pid });
        powers.push({ ide, power });
        await power.open(start);
        return { power, states, crash: () => ide.kill('SIGKILL'), close: () => { power.close(); ide.kill('SIGKILL'); } };
    };
    t.after(async () => { for (const { ide, power } of powers) { power.close(); ide.kill('SIGKILL'); } await wait(1500); fs.rmSync(folder, { recursive: true, force: true }); });
    return { open, ollama, said, folder, program };
}
const skip = process.platform === 'win32' && 'the stand-in is a script';

test('starts with the first window, ends with the last one', { skip }, async t => {
    const { open, ollama, said } = pc(t);
    const one = await open();
    assert.deepEqual(one.states, ['starting', 'on']);
    assert.deepEqual(said(), ['start', 'load chat', 'load small']);
    const two = await open();
    assert.equal(two.power.state, 'on');
    assert.equal(said().filter(line => line === 'start').length, 1);
    one.close();
    await wait(2500);
    assert.ok(await ollama.version(), 'the other window still needs it');
    two.close();
    await until(async () => !await ollama.version(), 'still running after the last window');
    assert.equal(said().at(-1), 'end');
});

test('ends after a crash too', { skip }, async t => {
    const { open, ollama } = pc(t);
    (await open()).crash();
    await until(async () => !await ollama.version(), 'still running after the crash');
});

test('stop frees the memory while the window stays open, start brings it back, all windows know', { skip }, async t => {
    const { open, ollama, said } = pc(t);
    const one = await open(), two = await open();
    await one.power.stop();
    assert.equal(one.power.state, 'off');
    assert.equal(await ollama.version(), null);
    await until(() => two.power.state === 'off', 'the other window does not know');
    await wait(2500);
    assert.equal(await ollama.version(), null, 'came back by itself');
    await two.power.start();
    assert.equal(two.power.state, 'on');
    await until(() => one.power.state === 'on', 'the first window does not know');
    assert.equal(said().filter(line => line === 'start').length, 2);
});

test('does not start if that is not wanted', { skip }, async t => {
    const { open, ollama } = pc(t);
    const { power } = await open(false);
    await wait(2500);
    assert.equal(power.state, 'off');
    assert.equal(await ollama.version(), null);
    await power.start();
    assert.equal(power.state, 'on');
});

test('an Ollama that was there before keeps running, only the memory is freed', { skip }, async t => {
    const { open, ollama, said, program } = pc(t);
    const own = spawn(program, ['serve'], { stdio: 'ignore' });
    t.after(() => own.kill());
    await until(() => ollama.version(), 'the own Ollama does not start');
    const one = await open();
    assert.equal(one.power.state, 'on');
    one.close();
    await until(() => said().includes('unload chat') && said().includes('unload small'), 'the memory is not free');
    await wait(500);
    assert.ok(await ollama.version());
    assert.equal(said().filter(line => line === 'start').length, 1);
});

test('choices are saved at once, for all windows, and taken over from older versions', async t => {
    const { Memory } = require('../out/features/localAi/memory');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-')), file = path.join(folder, 'deep', 'local-ai.json'), old = { get: name => ({ model: 'from before' })[name] };
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    const one = new Memory(file, old), two = new Memory(file, old);
    assert.equal(one.get('model'), 'from before');
    assert.equal(one.get('other', 5), 5);
    await one.update('model', 'new');
    assert.equal(two.get('model'), 'new');
    await two.update('off', false);
    assert.deepEqual([one.get('off', true), new Memory(file).get('model')], [false, 'new']);
    fs.writeFileSync(file, '{ broken');
    assert.equal(one.get('model'), 'new');
});
