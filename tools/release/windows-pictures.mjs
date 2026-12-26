// AI.duino Plus - Pictures of the setup window and of Arduino IDE, for windows-check.ps1. Apache License 2.0
import { chromium } from 'playwright-core'; import { spawn } from 'node:child_process';
const [what, where, name] = process.argv.slice(2), wait = time => new Promise(resolve => setTimeout(resolve, time)); let bad = 0;
const check = (text, ok) => { console.log(`  ${ok ? 'ok     ' : 'WRONG  '} ${text}`); if (!ok) bad++; };
if (what === 'setup') {
    const browser = await chromium.launch({ channel: 'msedge' }), page = await browser.newPage({ viewport: { width: 760, height: 720 } });
    await page.goto(where); await page.waitForSelector('#main:visible'); await wait(600);
    for (let i = 1; i < 4; i++) { await page.screenshot({ path: `pictures/setup-${name}-${i}.png` }); await page.click('#main'); await wait(i === 2 ? 15000 : 700); }
    await page.screenshot({ path: `pictures/setup-${name}-4.png` }); await browser.close();
} else {
    spawn(where, ['--remote-debugging-port=9333', '--remote-allow-origins=*'], { detached: true, stdio: 'ignore' }).unref();
    let page = null, seen = '';
    for (let i = 0; i < 100 && !page; i++) {
        await wait(2000); let open = []; try { open = await (await fetch('http://127.0.0.1:9333/json')).json(); } catch (error) { seen = `no answer: ${error.cause?.code ?? error.message}`; continue; }
        const now = open.map(one => `${one.type} ${one.title} ${one.url.slice(-60)}`).join(' ; '); if (now !== seen) { seen = now; console.log(`   after ${i * 2} s: ${now}`); }
        if (!open.some(one => one.type === 'page' && /index\.html/.test(one.url))) continue;
        try { const browser = await chromium.connectOverCDP('http://127.0.0.1:9333'); for (const context of browser.contexts()) for (const one of context.pages()) if (/index\.html/.test(one.url()) && await one.locator('.view-line').count() > 0) page = one; if (!page) await browser.close(); } catch (error) { console.log(`   ${error.message.slice(0, 200)}`); }
    }
    if (!page) { console.log(`  WRONG   Arduino IDE did not open. ${seen}`); process.exit(1); }
    const errors = []; page.on('console', message => { if (message.type() === 'error' && /AI\.duino/.test(message.text())) errors.push(message.text().slice(0, 300)); }); await wait(45000); await page.screenshot({ path: 'pictures/ide-1-first-start.png' });
    const state = await page.evaluate(() => ({ base: window.AIduinoThemes?.mix.base, on: document.documentElement.className, off: document.getElementById('aiduino-look')?.disabled, count: window.AIduinoThemes?.list.length, tabs: document.querySelectorAll('.theia-app-right .p-TabBar-content > .p-TabBar-tab').length, pull: !!document.getElementById('aiduino-pull') }));
    console.log('  ', JSON.stringify(state)); check('Arduino IDE keeps its own look', state.base === null && state.off && !/ai-on/.test(state.on)); check('all themes are there', state.count === 29); check('Claude Code and Local AI are on the right', state.tabs === 2);
    await page.evaluate(() => [...document.querySelectorAll('.theia-notification-list-item .codicon-close, .dialogBlock .codicon-close')].forEach(node => node.click())); await wait(1000);
    await page.evaluate(() => { window.AIduinoThemes.openGallery(); }); await wait(9000); await page.screenshot({ path: 'pictures/ide-2-themes.png' });
    for (const id of ['vscode-light', 'vscode-dark', 'chrome-dragon', 'last-call', 'polar-night', 'garnet-blossom', 'y2k-chrome']) { await page.evaluate(id => window.AIduinoThemes.apply({ base: id, layers: {}, art: {} }), id); await wait(3500); await page.screenshot({ path: `pictures/ide-3-${id}.png` }); check(id, await page.evaluate(id => window.AIduinoThemes.mix.base === id, id)); }
    await page.evaluate(() => window.AIduinoThemes.apply({ base: null, layers: {}, art: {} })); await wait(1500);
    check(`no errors ${errors.join(' | ')}`, !errors.length); process.exit(bad);
}
process.exit(bad);
