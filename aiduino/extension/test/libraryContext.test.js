// Run with: node --test test/*.test.js
"use strict";
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { LibraryContext, libraryFolders } = require('../out/features/inlineCompletion/libraryContext');

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'aiduino-'));
const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(home, file)), { recursive: true });
    fs.writeFileSync(path.join(home, file), text);
};
write('Arduino/libraries/Lamp/src/Lamp.h', `
#include "Base.h"
#define LAMP_WARM 1
class Lamp : public Base, public Print {
public:
  Lamp(int pin); // constructor
  Lamp(int pin, int mode);
  virtual void glow(int level = 5) { if (level) { run(); } }
  bool isOn() const;
private:
  void hidden();
};
template <class T> class Box { public: T get(); };
class Magic { public: ADD_FUNCTIONS(x) void a(); };
extern Lamp Desk;
`);
write('Arduino/libraries/Lamp/src/Base.h', 'class Base { public: void dim(int percent); };');
write('.arduino15/packages/esp32/hardware/esp32/3.0.0/libraries/WiFi/src/WiFi.h', 'class WiFiClass { public: int status(); };\nextern WiFiClass WiFi;');
write('.arduino15/packages/arduino/hardware/avr/1.8.6/libraries/Wire/src/Wire.h', 'class TwoWire { public: void begin(); };\nextern TwoWire Wire;');

const folders = fqbn => libraryFolders({ home, platform: 'linux', fqbn, env: {} });
const library = new LibraryContext(() => folders(null));
const sketch = '#include <Lamp.h>\nLamp lamp(3);\nBox<int> box;\nMagic magic;\n';
const check = (text, before = '', source = sketch) => library.check(source, before, text);

test('invented functions are removed', () => {
    assert.deepEqual(check('lamp.explode();'), { text: '', blocked: 'lamp.explode()' });
    assert.deepEqual(check('lamp.glow(1);\nlamp.explode();\nx();'), { text: 'lamp.glow(1);', blocked: 'lamp.explode()' });
    assert.equal(check('plode();', 'lamp.ex').blocked, 'lamp.explode()');
    assert.equal(check('lamp.hidden();').blocked, 'lamp.hidden()');
});
test('real, inherited and core functions stay', () => {
    for (const text of ['lamp.glow(1);', 'lamp.dim(3);', 'lamp.println("lamp.x()");', 'lamp.isOn();']) assert.equal(check(text).blocked, null);
});
test('unsure cases are never blocked', () => {
    for (const text of ['box.any();', 'magic.any();', 'other.any();', 'Serial.any();', 'other.lamp.any();']) assert.equal(check(text).blocked, null);
    assert.equal(check('5);', 'lamp.explode(').blocked, null);
    assert.equal(check('lamp.any();', '', sketch + 'void f(Other lamp) {}').blocked, null);
});
test('headers', () => {
    assert.equal(check('#include <Nope.h>').blocked, 'Nope.h');
    assert.equal(check('#include <Wire.h>').blocked, null);
    assert.equal(check('#include <Arduino.h>').blocked, null);
});
test('summary', () => {
    const [file] = library.describe(sketch);
    assert.equal(file.name, 'Lamp.h');
    assert.match(file.text, /class Lamp : public Base, public Print \{\n {2}Lamp\(int pin\);\n {2}void glow\(int level = 5\);\n {2}bool isOn\(\);/);
    assert.match(file.text, /void dim\(int percent\);/);
    assert.match(file.text, /LAMP_WARM/);
    assert.doesNotMatch(file.text, /hidden/);
    assert.ok(library.describe(sketch, 200).every(entry => entry.text.length <= 200));
});
test('libraries of the selected board only', () => {
    assert.ok(folders('esp32:esp32:esp32').some(folder => folder.includes('esp32')));
    assert.ok(!folders('esp32:esp32:esp32').some(folder => folder.includes('avr')));
});
test('moved sketchbook on Windows', () => {
    write('.arduinoIDE/arduino-cli.yaml', `directories:\n    user: ${path.join(home, 'Moved')}\n`);
    write('Moved/libraries/x/x.h', '');
    assert.ok(libraryFolders({ home, platform: 'win32', env: {} }).includes(path.join(home, 'Moved', 'libraries')));
});
