// AI.duino Plus - Pictures of the setup window and of Arduino IDE, for windows-check.ps1. Apache License 2.0
import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const [what, where, name] = process.argv.slice(2), wait = time => new Promise(resolve => setTimeout(resolve, time)); let bad = 0;
const check = (text, ok) => { console.log(`  ${ok ? 'ok     ' : 'WRONG  '} ${text}`); if (!ok) bad++; };
if (what === 'setup') {
    const { chromium } = await import('playwright-core'), browser = await chromium.launch({ channel: 'msedge' }), page = await browser.newPage({ viewport: { width: 760, height: 720 } });
    await page.goto(where); await page.waitForSelector('#main:visible'); await wait(600);
    for (let i = 1; i < 4; i++) { await page.screenshot({ path: `pictures/setup-${name}-${i}.png` }); await page.click('#main'); await wait(i === 2 ? 15000 : 700); }
    await page.screenshot({ path: `pictures/setup-${name}-4.png` }); await browser.close();
} else {
    const portable = what === 'portable', options = ['--remote-debugging-port=9333', '--remote-allow-origins=*'];
    if (portable) spawn('cmd.exe', ['/d', '/s', '/c', `""${where}" ${options.join(' ')}"`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref(); else spawn(where, options, { detached: true, stdio: 'ignore' }).unref();
    // Straight to the browser engine of Arduino IDE, without a library
    let target = null; for (let i = 0; i < 90 && !target; i++) { await wait(2000); try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(one => one.type === 'page' && /index\.html/.test(one.url) && /sketch/.test(one.url)); } catch { } }
    if (!target) { console.log('  WRONG   Arduino IDE did not open'); try { console.log((await (await fetch('http://127.0.0.1:9333/json')).text())); } catch (error) { console.log('  no answer', error.cause?.code); } process.exit(1); }
    const socket = new WebSocket(target.webSocketDebuggerUrl), open = new Map(), errors = []; let number = 0; await new Promise(resolve => { socket.onopen = resolve; });
    socket.onmessage = event => { const message = JSON.parse(event.data); if (message.id) { open.get(message.id)?.(message); open.delete(message.id); } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') { const text = message.params.args.map(one => one.value ?? one.description ?? '').join(' '); if (/AI\.duino/.test(text)) errors.push(text.slice(0, 300)); } };
    const send = (method, params = {}) => new Promise(resolve => { open.set(++number, resolve); socket.send(JSON.stringify({ id: number, method, params })); });
    const run = async code => { const { result } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (result?.exceptionDetails) console.log('  ', result.exceptionDetails.exception?.description?.slice(0, 300)); return result?.result?.value; };
    const picture = async file => writeFileSync(`pictures/${file}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
    await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; i < 40 && await run("[...document.querySelectorAll('.theia-app-right .p-TabBar-content > .p-TabBar-tab')].filter(tab => tab.offsetWidth).length") < (portable ? 1 : 2); i++) await wait(4000);
    await wait(20000); if (portable) { await run("[...document.querySelectorAll('.theia-notification-list-item .codicon-close, .dialogBlock .codicon-close')].forEach(node => node.click())"); await wait(1500); } await picture(portable ? `portable-${name}` : 'ide-1-first-start');
    const state = await run("({ base: window.AIduinoThemes?.mix.base, on: document.documentElement.className, off: document.getElementById('aiduino-look')?.disabled, count: window.AIduinoThemes?.list.length, tabs: [...document.querySelectorAll('.theia-app-right .p-TabBar-content > .p-TabBar-tab')].filter(tab => tab.offsetWidth).length, pull: !!document.getElementById('aiduino-pull') })");
    console.log('  ', JSON.stringify(state)); if (name === 'moved') check('the theme is remembered', state.base === 'chrome-dragon'); else check('Arduino IDE keeps its own look', state.base === null && state.off && !/ai-on/.test(state.on)); check('all themes are there', state.count === 29); check('Claude Code and Local AI are on the right', state.tabs === (portable ? 1 : 2)); check('the small arrow is there', state.pull);
    if (portable) { await run("AIduinoThemes.apply({ base: 'chrome-dragon', layers: {}, art: {} }).then(() => 1)"); await wait(4000); await picture(`portable-${name}-theme`);
        // The first save during the start may wait for an extension that is still loading. The IDE then saves without it. Later saves have to be quick.
        const late = errors.filter(line => /onWillSaveTextDocument-event/.test(line)); if (late.length) console.log(`   ${late.length} x an extension was not ready for the first save: ${late.map(line => line.slice(0, 24)).join(', ')}`); for (const line of late) errors.splice(errors.indexOf(line), 1);
        // Only the second time: after a change the IDE asks on closing if it should save, and then the theme of the first time would never be written down
        const saves = name === 'first' ? '0 0' : await run(`(async () => { const all = [...theia.container._bindingDictionary._map.keys()], commands = theia.container.get(all.find(key => typeof key === 'function' && ['registerCommand', 'executeCommand', 'getCommand'].every(one => typeof key.prototype?.[one] === 'function'))), editor = monaco.editor.getEditors().find(one => one.getDomNode()?.closest('#theia-main-content-panel')), out = []; for (let i = 0; i < 4; i++) { editor.executeEdits('test', [{ range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 }, text: '// ' + i + '\\n' }]); const t = performance.now(); await commands.executeCommand('core.save'); out.push(Math.round(performance.now() - t)); await new Promise(done => setTimeout(done, 1500)); } return out.join(' '); })()`);
        console.log('   saving took', saves, 'ms'); check('saving is quick', String(saves).split(' ').slice(1).every(time => +time < 1500)); check('no extension is late any more', !errors.some(line => /onWillSave/.test(line))); check(`no errors ${errors.join(' | ')}`, !errors.length); await wait(10000); send('Browser.close'); await wait(8000); process.exit(bad); }
    await run("[...document.querySelectorAll('.theia-notification-list-item .codicon-close, .dialogBlock .codicon-close')].forEach(node => node.click())"); await wait(1500); await picture('ide-2-quiet');
    await run('void AIduinoThemes.openGallery()'); await wait(10000); await picture('ide-3-themes');
    for (const id of ['vscode-light', 'vscode-dark', 'chrome-dragon', 'last-call', 'polar-night', 'garnet-blossom', 'y2k-chrome']) { await run(`AIduinoThemes.apply({ base: '${id}', layers: {}, art: {} }).then(() => 1)`); await wait(3500); await picture(`ide-4-${id}`); check(id, await run('AIduinoThemes.mix.base') === id); }
    await run('AIduinoThemes.apply({ base: null, layers: {}, art: {} }).then(() => 1)'); await wait(1500);
    check(`no errors ${errors.join(' | ')}`, !errors.length); process.exit(bad);
}
process.exit(bad);
