const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

// The parts of the editor that the list needs
class Item { constructor(label, kind) { Object.assign(this, { label, kind }); } }
const vscode = {
    CompletionItem: Item, CompletionList: class { constructor(items, isIncomplete) { Object.assign(this, { items, isIncomplete }); } },
    CompletionItemKind: { Function: 2, Method: 1, Variable: 5, Constant: 20, Keyword: 13, Class: 6, File: 16, Value: 11, EnumMember: 19, Event: 22, Text: 0 },
    SnippetString: class { constructor(value) { this.value = value; } }, MarkdownString: class { constructor(value) { this.value = value; } },
    Range: class { constructor(start, end) { Object.assign(this, { start, end }); } }, Position: class { constructor(line, character) { Object.assign(this, { line, character }); } },
    TextEdit: { insert: (position, text) => ({ position, text }) }, StatusBarAlignment: {}, ViewColumn: {}, EventEmitter: class {},
    commands: { registerCommand: () => ({ dispose() {} }), executeCommand: async () => {} }, languages: {}, window: {}, env: {}, Uri: {},
    workspace: { getConfiguration: () => ({ get: (_, usual) => usual }), textDocuments: [] }
};
const load = Module._load;
Module._load = function (name, ...rest) { return name === 'vscode' ? vscode : load.call(this, name, ...rest); };
const { SmartSuggest } = require('../out/features/smartSuggest/suggestProvider');
const { SymbolIndex, contextAt } = require('../out/features/smartSuggest/symbols');
const { Ranker, modelChance, placeAt } = require('../out/features/smartSuggest/rank');
const { LibraryContext } = require('../out/features/inlineCompletion/libraryContext');
const { Memory } = require('../out/features/localAi/memory');
Module._load = load;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiduino-'));
const write = (file, text) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), text); };
write('libraries/Servo/src/Servo.h', 'class Servo { public: uint8_t attach(int pin); void write(int value); int read(); };');
write('libraries/Radio/Radio.h', '#ifndef RADIO_H\n#define RADIO_H\ntypedef enum { RADIO_SLOW, RADIO_FAST } radio_speed;\n#define RADIO_PIPE F("a")\nclass RadioClass { public: void setSpeed(radio_speed speed); };\nstatic RadioClass Radio;\n#endif\n');
const libraries = new LibraryContext(() => [path.join(root, 'libraries')]), symbols = new SymbolIndex(libraries, () => []);
const picked = new Memory(path.join(root, 'suggestions.json'));
const local = { symbols, otherTabs: () => [], symbolsAt: (_, source, context) => symbols.at(source, context), stepsAt: () => local.steps || null, isReady: () => false };
const suggest = new SmartSuggest(local, picked);
const documentOf = text => ({
    uri: { scheme: 'file', fsPath: '/x/a.ino', toString: () => 'a' }, version: 1, getText: () => text,
    positionAt: offset => { const lines = text.slice(0, offset).split('\n'); return { line: lines.length - 1, character: lines.pop().length }; }, offsetAt: () => text.length
});
const list = (text, { state = 'silent', trigger = null } = {}) => {
    suggest.server = { state, time: Date.now(), probe: 0 };
    return suggest.build(documentOf(text), documentOf(text).positionAt(text.length), {}, trigger && { triggerCharacter: trigger }, false)?.items.sort((a, b) => a.sortText < b.sortText ? -1 : 1) || [];
};
const labels = (text, more) => list(text, more).map(item => item.label);
const sketch = '#include <Servo.h>\nServo arm;\nconst int ledPin = 9;\nconst int buttonPin = 2;\nint buttonState = 0;\n\nvoid setup() {\n  pinMode(ledPin, OUTPUT);\n  ';

test('the place decides what comes first', () => {
    assert.equal(labels(`${sketch}p`)[0], 'pinMode');
    assert.equal(labels(`${sketch}pinMode(b`)[0], 'buttonPin');
    assert.equal(labels(`${sketch}arm.`)[0], 'attach');
    assert.deepEqual(labels(`${sketch}pinMode(buttonPin, `, { trigger: ' ' }).slice(0, 3), ['OUTPUT', 'INPUT', 'INPUT_PULLUP']);
    assert.deepEqual(labels(`${sketch}Serial.begin(`, { trigger: '(' }).slice(0, 2), ['9600', '115200']);
    assert.ok(!labels(`${sketch}s`).includes('setup'));
});
test('small letters are enough', () => {
    assert.equal(labels(`${sketch}ser`)[0], 'Serial');
    assert.equal(labels(`${sketch}}\nvoid loop() {\n  digitalWrite(ledPin, h`)[0], 'HIGH');
});
test('the list does not open by itself without a clear answer', () => {
    for (const [text, trigger] of [['delay(', '('], ['int x = ', ' '], ['', ' '], ['Serial.println(', '('], ['arm.write(buttonPin, ', ' ']]) assert.deepEqual(labels(sketch + text, { trigger }), [], text);
});
test('the language server answers: only the likely ones on top, marked', () => {
    const items = list(`${sketch}p`, { state: 'answers' });
    assert.equal(items[0].label, '★ pinMode');
    assert.equal(items[0].filterText, 'pinMode');
    assert.ok(items.length <= 4);
    assert.equal(items[0].insertText.value, 'pinMode(${1:pin}, ${2|OUTPUT,INPUT,INPUT_PULLUP|})$0');
});
test('an installed library brings its #include along', () => {
    const plain = '// My sketch\n\nvoid setup() {\n  serv';
    const item = list(plain).find(one => one.label === 'Servo');
    assert.deepEqual([item.additionalTextEdits[0].text, item.additionalTextEdits[0].position.line], ['#include <Servo.h>\n', 1]);
    assert.equal(list(`${sketch}serv`).filter(one => one.label === 'Servo')[0].additionalTextEdits, undefined);
});
test('values of enums, macros and static objects of libraries', () => {
    const text = '#include <Radio.h>\nvoid setup() {\n  ';
    const names = symbols.at(text, contextAt(`${text}R`)).map(symbol => symbol.name);
    for (const name of ['RADIO_SLOW', 'RADIO_PIPE', 'radio_speed', 'Radio']) assert.ok(names.includes(name), name);
    assert.ok(!names.includes('RADIO_H'));
    assert.equal(labels(`${text}Radio.`)[0], 'setSpeed');
});
test('typos: the name that fits here', () => {
    assert.equal(labels(`${sketch}pimMode`)[0], 'pinMode');
    assert.equal(labels(`${sketch}pinMode(butonPin`)[0], 'buttonPin');
});
test('it remembers what the user takes', () => {
    const before = labels(`${sketch}d`).indexOf('digitalRead');
    const { command } = list(`${sketch}d`).find(item => item.label === 'digitalRead');
    for (let i = 0; i < 12; i++) suggest.learn(...command.arguments);
    assert.ok(labels(`${sketch}d`).indexOf('digitalRead') < before);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'suggestions.json')))['suggest.picked'].digitalRead.all, 12);
});
test('the model sorts too', () => {
    const top = list => list.map(([token, logprob]) => ({ token, logprob }));
    const steps = [{ token: 'button', logprob: -0.2, top: top([['button', -0.2], ['led', -2], ['LED', -3]]) }, { token: 'State', logprob: -0.1, top: top([['State', -0.1], ['Pin', -2.5]]) }, { token: ')', logprob: 0, top: top([[')', 0]]) }];
    const chance = name => Number(modelChance(steps, name).toFixed(2));
    assert.deepEqual(['buttonState', 'buttonPin', 'ledPin'].map(chance), [-0.3, -2.7, -2.75]);
    assert.ok(chance('Serial') < -5);
    assert.notEqual(labels(`${sketch}arm.write(`)[0], 'buttonState');
    local.steps = steps;
    assert.equal(labels(`${sketch}arm.write(b`)[0], 'buttonState');
    local.steps = null;
});
test('names like constructor or toString do no harm', () => {
    const ranker = new Ranker(require('../out/features/smartSuggest/habits.json'));
    const order = ranker.rank([{ name: 'toString', kind: 'method' }, { name: 'constructor', kind: 'function' }], 'constructor.toString(', { kind: 'name', word: '' });
    assert.ok(order.every(entry => Number.isFinite(entry.points)));
    assert.equal(placeAt('void loop() {\n  lcd.setCursor(0, ', { kind: 'name' }).arg, '.setCursor#1');
});
