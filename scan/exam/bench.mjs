/*
 * AI.duino Local - Run a sketch on a simulated Arduino
 *
 * Licensed under the Apache License, Version 2.0
 *
 * The sketch is built with g++ and Arduino.h of this folder. What it does with its pins and the
 * serial port is written down with the time, so two sketches can be compared by what they do and
 * not by how they are written.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const run = (file, args, options) => new Promise(resolve => execFile(file, args, { maxBuffer: 8e6, ...options }, (error, stdout, stderr) => resolve({ error, stdout: String(stdout), stderr: String(stderr) })));

const LIBRARIES = {
    'Wire.h': 'struct SimWire { void begin(int = 0) {} void beginTransmission(int) {} int endTransmission(bool = true) { return 0; } int requestFrom(int, int) { return 0; } int available() { return 0; } int read() { return -1; } size_t write(int) { return 1; } void setClock(long) {} }; inline SimWire Wire;',
    'SPI.h': 'struct SimSPI { void begin() {} void end() {} int transfer(int) { return 0; } }; inline SimSPI SPI;',
    'EEPROM.h': 'struct SimEEPROM { uint8_t cell[1024]; SimEEPROM() { memset(cell, 255, sizeof cell); } uint8_t read(int i) { return cell[i & 1023]; } void write(int i, uint8_t v) { cell[i & 1023] = v; } void update(int i, uint8_t v) { write(i, v); } int length() { return 1024; } template <class T> T &get(int i, T &t) { memcpy(&t, cell + i, sizeof t); return t; } template <class T> const T &put(int i, const T &t) { memcpy(cell + i, &t, sizeof t); return t; } }; inline SimEEPROM EEPROM;',
    'Servo.h': 'struct Servo { int pin = -1, angle = 0; int attach(int p, int = 544, int = 2400) { pin = p; return 1; } void detach() { pin = -1; } void write(int a) { angle = a; } void writeMicroseconds(int) {} int read() { return angle; } bool attached() { return pin >= 0; } };',
    'SoftwareSerial.h': 'struct SoftwareSerial : SimSerial { SoftwareSerial(int, int) {} int available() { return 0; } };',
    'avr/pgmspace.h': '', 'avr/io.h': '', 'avr/interrupt.h': '', 'util/delay.h': '', 'util/atomic.h': ''
};

let ready = null;
/** The header is built once, that saves most of the time */
async function prepare() {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-'));
    fs.copyFileSync(path.join(HERE, 'Arduino.h'), path.join(folder, 'Arduino.h'));
    // Libraries that come with Arduino IDE. No job needs them, but a sketch may ask for them.
    for (const [name, code] of Object.entries(LIBRARIES)) { fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true }); fs.writeFileSync(path.join(folder, name), `#pragma once\n#include "Arduino.h"\n${code}\n`); }
    await run('g++', ['-std=gnu++17', '-fpermissive', '-w', '-x', 'c++-header', path.join(folder, 'Arduino.h'), '-o', path.join(folder, 'Arduino.h.gch')]);
    return folder;
}

/** Like Arduino IDE: functions may be used before they are written */
function prototypes(source) {
    const plain = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const found = [];
    let depth = 0;
    for (const line of plain.split('\n')) {
        const match = depth === 0 && line.match(/^\s*((?:(?:static|const|unsigned|inline)\s+)*[A-Za-z_]\w*(?:\s*[*&])?)\s+([A-Za-z_]\w*)\s*\(([^;{}()]*)\)\s*(?:\{.*)?$/);
        if (match && !/^(else|return|if|for|while|switch|struct|class|enum)\b/.test(match[1].trim()) && !/=/.test(match[3])) found.push(`${match[1]} ${match[2]}(${match[3]});`);
        depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    }
    return found.filter(entry => !/\b(setup|loop)\s*\(/.test(entry)).join('\n');
}

/**
 * @param {string} source - The sketch
 * @param {Object} world - {ms: how long, digital, analog: C++ for "pin" and "ms", serial: [[ms, text]]}
 * @returns {Promise<{built: boolean, events: Object[], problem: string}>}
 */
export async function simulate(source, world) {
    ready ??= prepare();
    const base = await ready;
    const folder = fs.mkdtempSync(path.join(base, 'run-'));
    const text = value => JSON.stringify(value);
    const serial = (world.serial || []).map(([ms, words]) => `if (ms >= ${ms}) t += ${text(words)};`).join(' ');
    const main = `
int simDigital(int pin, unsigned long ms) { ${world.digital || 'return 1;'} }
int simAnalog(int pin, unsigned long ms) { ${world.analog || 'return 0;'} }
const char *simSerial(unsigned long ms) { static std::string t; t.clear(); ${serial} return t.c_str(); }
int main() { sim::until = ${world.ms}000ULL; setup(); for (;;) { loop(); if (serialEvent && Serial.available() > 0) serialEvent(); sim::pass(1000); } }`;
    try {
        let built;
        for (const extra of [prototypes(source), '']) {
            const clean = source.replace(/^\s*#\s*include\s*[<"]Arduino\.h[>"].*$/gm, '');
            // Types that the functions use have to stand before the prototypes, so try them after the last include and after the types
            const at = Math.max(0, ...[...clean.matchAll(/^(?:#include.*|\};?|enum\s.*\};|typedef.*;)$/gm)].filter(match => clean.slice(0, match.index).split('{').length - clean.slice(0, match.index).split('}').length <= 1)
                .map(match => match.index + match[0].length).filter(place => !/\)\s*\{/.test(clean.slice(0, place))));
            fs.writeFileSync(path.join(folder, 'a.cpp'), `#include "Arduino.h"\n${clean.slice(0, at)}\n${extra}\n${clean.slice(at)}\n${main}\n`);
            built = await run('g++', ['-std=gnu++17', '-fpermissive', '-w', `-I${base}`, path.join(folder, 'a.cpp'), '-o', path.join(folder, 'a')], { timeout: 60000 });
            if (!built.error) break;
        }
        if (built.error) return { built: false, events: [], problem: built.stderr.split('\n').find(line => /error:/.test(line))?.replace(/^.*?error:/, '').trim() || 'does not build' };
        const result = await run(path.join(folder, 'a'), [], { timeout: 4000, killSignal: 'SIGKILL', env: {} });
        const lines = result.stdout.split('\n');
        if (!lines.includes('END')) return { built: true, events: [], problem: result.error?.killed ? 'hangs' : 'crashes' };
        const events = lines.filter(line => /^\d/.test(line)).map(line => {
            const [, ms, kind, rest] = line.match(/^(\d+) (\w) ?(.*)$/);
            return kind === 'S' ? { ms: Number(ms), kind, text: rest } : { ms: Number(ms), kind, pin: Number(rest.split(' ')[0]), value: Number(rest.split(' ')[1]) };
        });
        return { built: true, events, problem: '' };
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
}

/** Do both do the same? Small differences in time come from small differences in the code. */
export function same(a, b) {
    const clean = list => list.filter(event => event.kind !== 'M').concat(list.filter(event => event.kind === 'M').map(event => ({ ...event, ms: 0 })).sort((x, y) => x.pin - y.pin));
    const one = clean(a), two = clean(b);
    return one.length === two.length && one.every((event, i) => {
        const other = two[i];
        return event.kind === other.kind && event.pin === other.pin && event.value === other.value && (event.text ?? '').trim() === (other.text ?? '').trim() && Math.abs(event.ms - other.ms) <= 4 + event.ms * 0.01;
    });
}
