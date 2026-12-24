const test = require('node:test');
const assert = require('node:assert');
const { checkPins } = require('../out/features/pinChecker/checkPins');
const { findBoard } = require('../out/features/pinChecker/boards');

const check = (text, fqbn = 'arduino:avr:uno') => checkPins([{ name: 'a.ino', text }], findBoard(fqbn));
const codes = (text, fqbn) => check(text, fqbn).map(entry => entry.code);

test('two names for one pin, marked at the second one', () => {
    const text = 'const int LED = 9;\nconst int BUZZER = 9;\nvoid setup() { pinMode(LED, OUTPUT); pinMode(BUZZER, OUTPUT); }';
    const [entry, ...more] = check(text);
    assert.equal(more.length, 0);
    assert.equal(text.slice(entry.at, entry.at + entry.length), 'BUZZER');
    assert.match(entry.message, /Pin 9 is used twice: for LED and for BUZZER/);
    assert.deepEqual(codes('#define LED 9\n#define STATUS_PIN LED\nvoid setup() { pinMode(LED, OUTPUT); pinMode(STATUS_PIN, OUTPUT); }'), []);
    assert.deepEqual(codes('int count = 9; int LED = 9; void setup() { pinMode(LED, OUTPUT); delay(count); }'), []);
});

test('found without a known board and across tabs', () => {
    const files = [{ name: 'a.ino', text: '#define TRIG 7\nvoid setup() { pinMode(TRIG, OUTPUT); }' }, { name: 'motor.h', text: 'const byte MOTOR = 7;\nvoid go() { digitalWrite(MOTOR, HIGH); }' }];
    assert.deepEqual(checkPins(files, null).map(entry => [entry.file, entry.code]), [['motor.h', 'twice']]);
});

test('PWM', () => {
    assert.deepEqual(codes('int led = 7; void loop() { analogWrite(led, 100); }'), ['pwm']);
    assert.deepEqual(codes('int led = 9; void loop() { analogWrite(led, 100); }'), []);
    assert.deepEqual(codes('int led = 7; void loop() { analogWrite(led, 100); }', 'arduino:avr:mega:cpu=atmega2560'), []);
    assert.deepEqual(codes('int led = 7; void loop() { analogWrite(led, 100); }', 'esp32:esp32:esp32'), ['flash']);
    assert.deepEqual(codes('int led = 7; void loop() { analogWrite(led, 100); }', 'someone:else:board'), []);
});

test('Serial, Wire and SPI', () => {
    assert.deepEqual(codes('void setup() { Serial.begin(9600); pinMode(1, OUTPUT); }'), ['clash-Serial']);
    assert.deepEqual(codes('void setup() { pinMode(1, OUTPUT); }'), []);
    assert.deepEqual(codes('void setup() { Wire.begin(); int x = analogRead(A4); }'), ['clash-Wire']);
    assert.deepEqual(codes('void setup() { Wire.begin(); int x = analogRead(A0); }'), []);
    assert.deepEqual(codes('SoftwareSerial gps(0, 1);\nvoid setup() { Serial.begin(9600); gps.begin(9600); }'), ['clash-Serial', 'clash-Serial']);
    assert.deepEqual(codes('void setup() { SPI.begin(); pinMode(10, OUTPUT); pinMode(LED_BUILTIN, OUTPUT); }'), []);
});

test('Servo, interrupts, pins that do not exist, input only', () => {
    assert.deepEqual(codes('Servo arm;\nvoid setup() { arm.attach(6); analogWrite(9, 5); analogWrite(5, 5); }'), ['servo']);
    assert.deepEqual(codes('void setup() { attachInterrupt(digitalPinToInterrupt(7), f, RISING); }'), ['interrupt']);
    assert.deepEqual(codes('void setup() { attachInterrupt(digitalPinToInterrupt(2), f, RISING); }'), []);
    assert.deepEqual(codes('void setup() { pinMode(25, OUTPUT); }'), ['missing']);
    assert.deepEqual(codes('void setup() { pinMode(34, OUTPUT); pinMode(35, INPUT); }', 'esp32:esp32:esp32'), ['input-only']);
    assert.deepEqual(codes('void setup() { WiFi.begin(a, b); analogRead(4); analogRead(34); }', 'esp32:esp32:esp32'), ['wifi']);
});

test('says nothing when the number is not certain', () => {
    assert.deepEqual(codes('int led = 7; void loop() { analogWrite(led, 100); led = 9; }'), []);
    assert.deepEqual(codes('#ifdef X\n#define LED 7\n#else\n#define LED 9\n#endif\nvoid loop() { analogWrite(LED, 1); }'), []);
    assert.deepEqual(codes('int pin = 7; void dim(int pin) { analogWrite(pin, 1); }'), []);
    assert.deepEqual(codes('void loop() { for (int i = 2; i < 8; i++) analogWrite(i, 1); }'), []);
    assert.deepEqual(codes('int leds[] = {7, 8}; void loop() { analogWrite(leds[0], 1); }'), []);
    assert.deepEqual(codes('// analogWrite(7, 1);\n/* pinMode(99, OUTPUT); */ void loop() { Serial.println("analogWrite(7, 1)"); }'), []);
});

test('analogRead(0) means A0', () => {
    assert.deepEqual(codes('void setup() { Serial.begin(9600); analogRead(0); analogRead(1); }'), []);
});
