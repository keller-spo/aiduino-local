/*
 * AI.duino Local - Find mistakes with pins
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Reads the sketch and knows the board, no AI. It warns only when the number of a pin is
 * certain. Something it does not understand is left alone, because a wrong warning costs a
 * beginner more time than a missing one.
 */

"use strict";

const NUMBER = /^(?:\d+|0x[\da-f]+)$/i;
const NAME = /^[A-Za-z_]\w*$/;
const PIN_NAME = /(?:^|_)(?:pin|led|button|btn|buzzer|speaker|relay|trig|echo|servo|motor|pot|potentiometer|sensor|dht|switch|laser|clk|dat|data|cs|ce|csn|rst|dc|sda|scl|rx|tx|in\d|en[ab]?\d?|dir|step)(?:_|\d|$)|(?:Pin|Led|LED|Button|Btn|Buzzer|Relay|Trig|Echo|Servo|Motor|Pot|Sensor|Switch)(?:[A-Z_\d]|$)/;
const ANALOG_WRITE = 'analogWrite';
const TYPES = '(?:(?:static|const|constexpr|volatile|unsigned|signed)\\s+)*(?:int|byte|char|short|long|uint8_t|int8_t|uint16_t|int16_t|uint32_t|int32_t|size_t|gpio_num_t|auto|pin_size_t)';

/** Comments, texts and inactive #if 0 parts become blanks, places stay the same */
function blank(text) {
    const same = match => match.replace(/[^\n]/g, ' ');
    return text
        .replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g, same)
        .replace(/^[ \t]*#[ \t]*if[ \t]+0\b[\s\S]*?^[ \t]*#[ \t]*(?:endif|else|elif)\b/gm, same);
}

/** Arguments of a call: [{text, at}], null if the bracket is not closed */
function readArguments(code, open) {
    const parts = [];
    let depth = 0, start = open + 1;
    for (let i = open; i < code.length; i++) {
        const c = code[i];
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') {
            if (--depth === 0) { parts.push([start, i]); return parts.map(tidy); }
        } else if (c === ',' && depth === 1) { parts.push([start, i]); start = i + 1; }
        else if (c === ';') return null;
    }
    return null;
    function tidy([from, to]) {
        const raw = code.slice(from, to), text = raw.trim();
        return { text, at: from + raw.indexOf(text) };
    }
}

class Sketch {
    constructor(files, board) {
        this.board = board;
        this.files = files.map(file => ({ name: file.name, code: blank(file.text) }));
        this.values = new Map();    // name: {text, file, at, length} or null if it is not certain
        for (const file of this.files) this.readNames(file);
        for (const file of this.files) this.findChanged(file);
    }

    /** #define LED 9, const int LED = 9, int led = 9, enum is left out */
    readNames(file) {
        const add = (name, text, at) => {
            // Two values, for example in #ifdef parts: nobody knows which one counts
            if (this.values.has(name)) { this.values.set(name, null); return; }
            this.values.set(name, { text, file, at, length: name.length });
        };
        for (const match of file.code.matchAll(/^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)[ \t]+\(?[ \t]*(\w+)[ \t]*\)?[ \t]*$/gm)) {
            add(match[1], match[2], match.index + match[0].indexOf(match[1], match[0].indexOf('define') + 6));
        }
        // Only at the top level: inside of functions the same name may mean something else
        let depth = 0;
        const line = new RegExp(`^[ \\t]*${TYPES}\\s+([^;(){}]+);`);
        let at = 0;
        for (const row of file.code.split('\n')) {
            const match = depth === 0 && row.match(line);
            if (match) {
                let from = at + row.indexOf(match[1], match[0].length - match[1].length - 1);
                for (const part of match[1].split(',')) {
                    const single = part.match(/^\s*([A-Za-z_]\w*)\s*=\s*(\w+)\s*$/);
                    if (single) add(single[1], single[2], from + part.indexOf(single[1]));
                    from += part.length + 1;
                }
            }
            for (const c of row) depth += c === '{' ? 1 : c === '}' ? -1 : 0;
            at += row.length + 1;
        }
    }

    /** A variable that gets another value later is not certain */
    findChanged(file) {
        for (const match of file.code.matchAll(/(?<![\w.>])([A-Za-z_]\w*)\s*(?:(?:[-+*/%&|^]|<<|>>)?=(?!=)|\+\+|--)|(?:\+\+|--)\s*([A-Za-z_]\w*)/g)) {
            const name = match[1] || match[2], known = this.values.get(name);
            if (known && !(known.file === file && known.at === match.index)) this.values.set(name, null);
        }
        // A parameter or a local variable with the same name hides the global one
        for (const match of file.code.matchAll(new RegExp(`[(,;{]\\s*${TYPES}\\s+([A-Za-z_]\\w*)\\s*(?=[,)=;\\[])`, 'g'))) {
            const known = this.values.get(match[1]);
            const at = match.index + match[0].lastIndexOf(match[1]);
            if (known && !(known.file === file && known.at === at)) this.values.set(match[1], null);
        }
    }

    /** Number of a pin, null if it is not certain */
    pin(text, seen = 0) {
        if (NUMBER.test(text)) return Number(text);
        if (!NAME.test(text) || seen > 4) return null;
        const known = this.values.get(text);
        if (known) return this.pin(known.text, seen + 1);
        if (known === null) return null;
        return this.board?.names[text] ?? null;
    }
}

/** Functions that use a pin: which argument it is and what happens there */
const CALLS = {
    pinMode: [[0, 'mode']], digitalWrite: [[0, 'out']], digitalRead: [[0, 'in']], analogRead: [[0, 'analog']],
    analogWrite: [[0, 'pwm']], tone: [[0, 'out']], noTone: [[0, 'none']], pulseIn: [[0, 'in']], pulseInLong: [[0, 'in']],
    shiftOut: [[0, 'out'], [1, 'out']], shiftIn: [[0, 'in'], [1, 'out']], digitalPinToInterrupt: [[0, 'interrupt']]
};
/** Objects that get pins: Type name(pins) */
const OBJECTS = {
    SoftwareSerial: [0, 1], DHT: [0], NewPing: [0, 1], OneWire: [0], Stepper: [1, 2, 3, 4], IRrecv: [0], Ultrasonic: [0, 1],
    LiquidCrystal: 'all', RF24: [0, 1], MFRC522: [0, 1], TM1637Display: [0, 1], HX711: [], Bounce: [0], RotaryEncoder: [0, 1], Encoder: [0, 1]
};

/**
 * @param {{name: string, text: string}[]} files - All tabs of the sketch
 * @param {Object|null} board - From boards.js, null if the board is not known
 * @returns {{file: string, at: number, length: number, level: 'warning'|'info', code: string, message: string}[]}
 */
function checkPins(files, board) {
    const sketch = new Sketch(files, board);
    const found = [];
    const report = (file, at, length, code, message, level = 'warning') => {
        if (!found.some(entry => entry.file === file.name && entry.at === at && entry.code === code)) found.push({ file: file.name, at, length, level, code, message });
    };
    const uses = [];        // {pin, kind, file, at, length, text}
    const begun = new Map();    // Serial, Wire, SPI: first place
    let usesServo = null, usesTone = null, usesWifi = false;

    for (const file of sketch.files) {
        const { code } = file;
        for (const match of code.matchAll(/(?<![\w.>:])([A-Za-z_]\w*)\s*\(/g)) {
            const places = CALLS[match[1]];
            if (!places) continue;
            const parts = readArguments(code, match.index + match[0].length - 1);
            if (!parts) continue;
            if (match[1] === 'tone') usesTone ??= { file, at: match.index };
            for (const [index, kind] of places) {
                const part = parts[index];
                if (!part?.text) continue;
                let pin = sketch.pin(part.text);
                // analogRead(0) means A0, but not on an ESP32
                if (match[1] === 'analogRead' && pin !== null && board && !board.inputOnly && pin < board.names.A0) pin = board.names[`A${pin}`] ?? null;
                const mode = kind === 'mode' ? parts[1]?.text || '' : '';
                uses.push({ pin, kind: kind === 'mode' ? (/OUTPUT/.test(mode) ? 'output' : 'input') : kind, call: match[1], file, at: part.at, length: part.text.length, text: part.text });
            }
        }
        for (const match of code.matchAll(/\b([A-Za-z_]\w*)\s*\.\s*(begin|attach)\s*\(/g)) {
            const [, object, method] = match;
            if (method === 'begin' && /^(Serial\d?|Wire|SPI|WiFi)$/.test(object)) {
                const parts = readArguments(code, match.index + match[0].length - 1) || [];
                if (object === 'WiFi') usesWifi = true;
                // Serial1.begin(9600, SERIAL_8N1, 16, 17) and Wire.begin(4, 5) move it to other pins
                const moved = object === 'Wire' ? parts.length > 1 : object.startsWith('Serial') && parts.length > 2;
                if (!begun.has(object)) begun.set(object, { file, at: match.index, length: object.length, moved });
            }
            if (method === 'attach' && new RegExp(`\\bServo\\s+[^;]*\\b${object}\\b`).test(sketch.files.map(entry => entry.code).join('\n'))) {
                const [first] = readArguments(code, match.index + match[0].length - 1) || [];
                usesServo ??= { file, at: match.index };
                if (first?.text) uses.push({ pin: sketch.pin(first.text), kind: 'servo', call: 'attach', file, at: first.at, length: first.text.length, text: first.text });
            }
        }
        for (const match of code.matchAll(/^[ \t]*(?:static\s+)?([A-Z]\w*)\s+(\w+)\s*(\()/gm)) {
            const places = OBJECTS[match[1]];
            if (!places) continue;
            const parts = readArguments(code, match.index + match[0].length - 1);
            if (!parts) continue;
            for (const [index, part] of parts.entries()) {
                if ((places === 'all' || places.includes(index)) && part.text) {
                    uses.push({ pin: sketch.pin(part.text), kind: 'part', call: `${match[1]} ${match[2]}`, file, at: part.at, length: part.text.length, text: part.text });
                }
            }
        }
    }
    const known = uses.filter(use => use.pin !== null && use.kind !== 'none');

    // 1. Two names for one pin
    const names = new Map();
    for (const use of known) {
        if (!sketch.values.get(use.text) || NUMBER.test(use.text)) continue;
        if (!names.has(use.pin)) names.set(use.pin, new Map());
        names.get(use.pin).set(use.text, use);
    }
    for (const [name, value] of sketch.values) {
        // A name that says "pin" counts even before it is used
        if (!value || !PIN_NAME.test(name)) continue;
        const pin = sketch.pin(name);
        if (pin === null || !names.has(pin) || names.get(pin).has(name)) continue;
        if (!/(?:^|_)PIN|PIN(?:_|$)|Pin/.test(name)) continue;
        names.get(pin).set(name, null);
    }
    for (const [pin, users] of names) {
        // #define BUTTON LED is one thing with two names, and that is meant
        const separate = [...users.keys()].filter(name => !users.has(sketch.values.get(name).text));
        if (separate.length < 2) continue;
        const order = separate.map(name => ({ name, ...sketch.values.get(name) }));
        const last = order[order.length - 1], first = order[0];
        report(last.file, last.at, last.length, 'twice', `Pin ${label(pin, board)} is used twice: for ${first.name} and for ${last.name}. Give one of them another pin.`);
    }

    // 2. What the board cannot do
    if (board) {
        for (const use of known) {
            const { pin, file, at, length, text } = use;
            const shown = NUMBER.test(text) ? `Pin ${pin}` : `Pin ${label(pin, board)} (${text})`;
            if (pin >= board.count || board.missing?.includes(pin)) {
                report(file, at, length, 'missing', `${shown} does not exist on the ${board.name}.`);
            } else if (board.flash?.includes(pin)) {
                report(file, at, length, 'flash', `${shown} is connected to the memory of the ${board.name}. Using it makes the board crash.`);
            } else if (use.kind === 'pwm' && board.pwm && !board.pwm.includes(pin)) {
                report(file, at, length, 'pwm', `${shown} cannot dim on the ${board.name}: analogWrite() only switches it fully on or off. Pins that can: ${board.pwm.join(', ')}.`);
            } else if (['output', 'out', 'pwm', 'servo'].includes(use.kind) && board.inputOnly?.includes(pin)) {
                report(file, at, length, 'input-only', `${shown} is only an input on the ${board.name}. It cannot switch anything on.`);
            } else if (board.analogOnly?.includes(pin) && !['analog', 'none'].includes(use.kind)) {
                report(file, at, length, 'analog-only', `${shown} only works with analogRead() on the ${board.name}.`);
            } else if (use.kind === 'interrupt' && board.interrupts && !board.interrupts.includes(pin)) {
                report(file, at, length, 'interrupt', `${shown} cannot be used for attachInterrupt() on the ${board.name}. Pins that can: ${board.interrupts.join(', ')}.`);
            } else if (use.kind === 'analog' && usesWifi && board.noWifiAnalog?.includes(pin)) {
                report(file, at, length, 'wifi', `analogRead() does not work on pin ${pin} of the ${board.name} while WiFi is on. Pins that work: 32 to 36 and 39.`);
            }
        }

        // 3. Pins that Serial, Wire and SPI need
        const taken = [];
        for (const [object, { moved }] of begun) {
            if (moved) continue;
            if (board.serial[object]) taken.push([board.serial[object], object, object === 'Serial' ? 'the Serial Monitor and uploads' : object]);
            if (object === 'Wire') taken.push([board.i2c, 'Wire', 'I2C (Wire)']);
            if (object === 'SPI') taken.push([board.spi, 'SPI', 'SPI']);
        }
        for (const [pins, object, purpose] of taken) {
            const told = new Set();     // once for each pin is enough
            for (const use of known) {
                // SoftwareSerial on the pins of Serial is a clash too, but LED_BUILTIN with SPI is common and only flickers
                if (!pins.includes(use.pin) || use.kind === 'analog' && object !== 'Wire' || use.text === 'LED_BUILTIN' || use.kind === 'interrupt' || told.has(use.pin)) continue;
                told.add(use.pin);
                const shown = NUMBER.test(use.text) ? `Pin ${use.pin}` : `Pin ${label(use.pin, board)} (${use.text})`;
                report(use.file, use.at, use.length, `clash-${object}`, `${shown} is needed for ${purpose}. ${pins.length > 2 ? 'Avoid' : 'Leave'} ${pins.map(pin => label(pin, board)).join(pins.length > 2 ? ', ' : ' and ')}${pins.length > 2 ? '' : ' free'} while ${object}.begin() is in the sketch.`);
            }
        }

        // 4. Servo and tone() stop PWM on some pins
        for (const use of known.filter(entry => entry.kind === 'pwm')) {
            const shown = NUMBER.test(use.text) ? `Pin ${use.pin}` : `Pin ${label(use.pin, board)} (${use.text})`;
            if (usesServo && board.servoTakes?.includes(use.pin)) {
                report(use.file, use.at, use.length, 'servo', `${shown} cannot dim while the Servo library is used: it needs the timer of pins ${board.servoTakes.join(' and ')}.`);
            } else if (usesTone && board.toneTakes?.includes(use.pin)) {
                report(use.file, use.at, use.length, 'tone', `${shown} cannot dim while tone() plays: both need the same timer. Pins ${board.toneTakes.join(' and ')} are affected.`, 'info');
            }
        }
    }
    return found.sort((a, b) => a.file.localeCompare(b.file) || a.at - b.at);
}

/** 14 is printed as A0 on an Uno */
function label(pin, board) {
    const name = board && Object.entries(board.names).find(([key, value]) => value === pin && /^[AD]\d+$/.test(key))?.[0];
    return name || String(pin);
}

module.exports = { checkPins, blank };
