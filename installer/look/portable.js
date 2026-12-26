/*
 * AI.duino Plus - Portable copy (Apache License 2.0)
 * Read first of all when Arduino IDE starts, only in a portable copy (the setup puts it there).
 *
 *   AI.duino Plus/            can lie anywhere, for example on a USB stick
 *     Arduino IDE/            the program
 *     Sketches/               the sketchbook with its libraries
 *     data/                   settings, extensions, boards: what would otherwise be in the folder of the user
 *
 * The drive letter of a stick changes from PC to PC, so all paths are worked out again at every start.
 */
'use strict';
const fs = require('fs'), path = require('path'), { app } = require('electron');
const root = path.resolve(__dirname, '..', '..', '..'), data = path.join(root, 'data');
if (fs.existsSync(data)) {
    const local = path.join(data, 'AppData', 'Local'), roaming = path.join(data, 'AppData', 'Roaming'), sketches = path.join(root, 'Sketches'), boards = path.join(data, 'Arduino15'), settings = path.join(data, '.arduinoIDE');
    // Documents stays empty. But the board tool of Arduino asks Windows for it and stops if it does not exist.
    for (const folder of [path.join(data, 'Documents'), local, roaming, sketches, boards, settings]) fs.mkdirSync(folder, { recursive: true });
    // Arduino IDE, its tools and the extensions ask for these
    Object.assign(process.env, { USERPROFILE: data, HOME: data, LOCALAPPDATA: local, APPDATA: roaming, AIDUINO_PORTABLE: root });
    app.setPath('appData', roaming); app.setPath('userData', path.join(roaming, 'arduino-ide')); app.setAppLogsPath(path.join(roaming, 'arduino-ide', 'logs'));
    // The two folders in the settings of the board tool. Everything else in that file stays.
    const file = path.join(settings, 'arduino-cli.yaml'), line = (name, value) => `    ${name}: '${value.replace(/'/g, "''")}'`;
    let text = ''; try { text = fs.readFileSync(file, 'utf8'); } catch { /* the first start */ }
    const rest = text.replace(/\r\n/g, '\n').replace(/^directories:[^\n]*\n(?:[ \t]+[^\n]*(?:\n|$))*/m, '').trim();
    fs.writeFileSync(file, `${rest ? `${rest}\n` : ''}directories:\n${line('data', boards)}\n${line('user', sketches)}\n`);
}
