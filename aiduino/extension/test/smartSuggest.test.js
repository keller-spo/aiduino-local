// Run with: node --test test/*.test.js
"use strict";
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { LibraryContext } = require('../out/features/inlineCompletion/libraryContext');
const { ExampleFinder, findForeign } = require('../out/features/inlineCompletion/arduinoOnly');
const { SymbolIndex, contextAt, declaredNames } = require('../out/features/smartSuggest/symbols');
const fuzzy = require('../out/features/smartSuggest/fuzzy');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiduino-'));
const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
};
write('libraries/Lcd/Lcd.h', 'class Lcd : public Print { public: Lcd(int a); void setCursor(int x, int y); void clear(); int width; };');
write('libraries/Lcd/examples/Hello/Hello.ino', '/* by me */\n#include <Lcd.h>\nLcd screen(3);\nvoid setup() { screen.setCursor(0, 1); screen.print("hi"); }\nvoid loop() {}\n');
write('Examples/Blink/Blink.ino', 'void setup() { pinMode(LED_BUILTIN, OUTPUT); }\nvoid loop() { digitalWrite(LED_BUILTIN, HIGH); }\n');
write('core/hal.h', 'extern "C" {\nvoid ledcWrite(uint8_t pin, uint32_t duty);\n}\n#define toggle(x) (x)\n');
const libraries = new LibraryContext(() => [path.join(root, 'libraries')]);
const index = new SymbolIndex(libraries, () => [path.join(root, 'core/hal.h')]);
const sketch = '#include <Lcd.h>\nstruct Motor { int speed; void spin(int v); };\nMotor left;\nLcd lcd(3);\nconst int switchPin = 6;\nint a = 1, lastState = 0;\nvoid readButton(int pin) {\n}\nvoid loop() {\n  ';
const best = typed => {
    const context = contextAt(sketch + typed);
    return fuzzy.corrections(context.word, index.at(sketch, context)).map(entry => entry.symbol.name);
};

test('one wrong, missing, doubled or swapped letter', () => {
    for (const [typed, name] of Object.entries({
        pimMode: 'pinMode', digtalWrite: 'digitalWrite', digitlaWrite: 'digitalWrite', deelay: 'delay', milis: 'millis',
        swichPin: 'switchPin', redButton: 'readButton', lastStste: 'lastState', ledcWrote: 'ledcWrite',
        'lcd.setCurser': 'setCursor', 'lcd.pritn': 'print', 'left.sped': 'speed', 'Serial.beign': 'begin'
    })) assert.equal(best(typed)[0], name, typed);
});
test('no wild guesses', () => {
    assert.deepEqual(best('xyzzy'), []);
    assert.deepEqual(best('zz'), []);
});
test('position', () => {
    for (const text of ['// pin', '"pin', 'x = "a" + "pi', '/* pi', '12', 'a.b.pi', 'f().pi']) assert.equal(contextAt(text), null, text);
    assert.deepEqual(contextAt('x = lcd.se'), { kind: 'member', word: 'se', object: 'lcd' });
    assert.deepEqual(contextAt('p->se'), { kind: 'member', word: 'se', object: 'p' });
    assert.deepEqual(contextAt('#include <Lc'), { kind: 'include', word: 'Lc' });
});
test('names that are only used are no suggestions', () => {
    const names = declaredNames('int a = 1, b = 2;\nvoid setup() {\n  pimMode(3);\n  return wrong;\n}').map(symbol => symbol.name);
    assert.deepEqual(names.sort(), ['a', 'b', 'setup']);
});
test('only Arduino code', () => {
    const known = index.names(sketch);
    for (const line of ['std::cout << 1;', 'int main() {', 'sleep(10);', '#include <iostream>', 'x = getTemperature();']) assert.ok(findForeign(line, 0, sketch, known), line);
    for (const line of ['pinMode(3, OUTPUT);', 'void blink(int n) {', 'readButton(3);', 'ledcWrite(1, 2);', 'toggle(3);', 'Lcd other(3);', 'if (x) delay(5);', 'foo.bar();', 'Serial.print("main()");']) assert.equal(findForeign(line, 0, sketch, known), null, line);
    assert.equal(findForeign('mine(3);', 0, `${sketch}mine(1);`, index.names(`${sketch}mine(1);`)), null);
});
test('similar example', () => {
    const finder = () => new ExampleFinder(() => ({ examples: [path.join(root, 'Examples')], libraries: [path.join(root, 'libraries')] }));
    const found = finder().find(sketch);
    assert.equal(found.name, 'Hello.ino');
    assert.doesNotMatch(found.text, /by me/);
    assert.equal(finder().find('void setup() { pinMode(LED_BUILTIN, OUTPUT); digitalWrite(LED_BUILTIN, LOW); }').name, 'Blink.ino');
    assert.notEqual(finder().find(sketch, path.join(root, 'libraries/Lcd/examples/Hello/Hello.ino'))?.name, 'Hello.ino');
});
