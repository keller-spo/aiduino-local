const test = require('node:test');
const assert = require('node:assert');
const { place, apply, functions } = require('../out/features/localAi/placeCode');

const SKETCH = `// Button counter
#include <Servo.h>
const int BUTTON = 2;
int count = 0;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
}

// Runs again and again
void loop() {
  if (digitalRead(BUTTON) == LOW) {
    count++;
  }
}
`;
const at = text => { const i = SKETCH.indexOf(text) + text.length; return { start: i, end: i }; };
const run = (block, where = at('count++;')) => { const r = place(SKETCH, block, where); return { ...r, text: r.edits && apply(SKETCH, r.edits) }; };

test('finds functions but no if, for or class methods', () => {
    assert.deepEqual(functions(SKETCH).map(fn => fn.name), ['setup', 'loop']);
    assert.deepEqual(functions('class A { void inner() { } };\nint add(int a, int b) { return a; }\nvoid IRAM_ATTR isr() {}').map(fn => [fn.name, fn.parameters]), [['add', 2], ['isr', 0]]);
    assert.deepEqual(functions('void a() { char c = \'}\'; /* } */ }void b(){}').map(fn => fn.name), ['a', 'b']);
});

test('replaces loop() instead of adding a second one', () => {
    const { text, done } = run('void loop() {\n  delay(5);\n}');
    assert.equal(text.match(/void loop/g).length, 1);
    assert.match(text, /\/\/ Runs again and again\nvoid loop\(\) \{\n  delay\(5\);\n\}\n$/);
    assert.match(text, /pinMode\(BUTTON/);
    assert.equal(done, 'Replaced loop()');
});

test('puts variables and includes to the top, new functions to the end', () => {
    const { text, done } = run('#include <Wire.h>\nunsigned long lastPress = 0;\n\nvoid loop() {\n  blink();\n}\n\nvoid blink() {\n  count = 1;\n}');
    assert.match(text, /#include <Servo\.h>\n#include <Wire\.h>\nunsigned long lastPress = 0;\nconst int BUTTON/);
    assert.match(text, /void blink\(\) \{\n  count = 1;\n\}\n$/);
    assert.equal(done, 'Replaced loop(), added blink(), added 2 lines at the top');
});

test('changes a variable that exists already', () => {
    const { text } = run('const int BUTTON = 7;\nvoid loop() { }');
    assert.match(text, /const int BUTTON = 7;/);
    assert.doesNotMatch(text, /BUTTON = 2/);
});

test('never deletes code that the answer left out', () => {
    assert.match(run('void loop() {\n  // ... existing code\n  delay(1);\n}').problem, /leaves out parts of loop/);
    assert.match(run('void setup() {\n}\nvoid loop() {\n  // rest of your code\n}').problem, /delete your code/);
});

test('loose lines go to the cursor with the same indent', () => {
    assert.match(run('delay(50);\ncount = 0;').text, /    count\+\+;\n    delay\(50\);\n    count = 0;\n  \}/);
    assert.match(run('delay(50);', at('== LOW) {')).text, /== LOW\) \{\n    delay\(50\);\n    count\+\+/);
});

test('an include alone goes to the top, not into the function', () => {
    const { text } = run('#include <Wire.h>\nWire.begin();');
    assert.match(text, /#include <Servo\.h>\n#include <Wire\.h>\n/);
    assert.match(text, /count\+\+;\n    Wire\.begin\(\);/);
});

test('replaces the selected part', () => {
    const start = SKETCH.indexOf('    count++;');
    const { text, done } = run('count += 2;', { start, end: start + 12 });
    assert.match(text, /LOW\) \{\n    count \+= 2;\n  \}/);
    assert.equal(done, 'Replaced the selected part');
});

test('a whole sketch replaces everything', () => {
    const { text, done } = run('int a;\nvoid setup() {}\nvoid loop() {}');
    assert.equal(text, 'int a;\nvoid setup() {}\nvoid loop() {}\n');
    assert.equal(done, 'Replaced the whole sketch');
});

test('a whole sketch keeps functions that the answer does not mention', () => {
    const source = SKETCH + '\nvoid extra() { count = 5; }\n';
    const result = place(source, 'int a;\nvoid setup() {}\nvoid loop() {}', { start: 0, end: 0 });
    const text = apply(source, result.edits);
    assert.match(text, /void extra\(\)/);
    assert.match(text, /void loop\(\) \{\}/);
});
