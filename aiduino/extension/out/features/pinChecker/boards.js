/*
 * AI.duino Local - What the pins of a board can do
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Facts from the pin headers (pins_arduino.h) and data sheets. Only boards that are known
 * for sure are listed. For others the checker looks only for pins that are used twice.
 */

"use strict";

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const analog = (first, count) => Object.fromEntries(range(0, count - 1).map(i => [`A${i}`, first + i]));

const UNO = {
    name: 'Uno', count: 20, names: { ...analog(14, 6), LED_BUILTIN: 13, SDA: 18, SCL: 19, SS: 10, MOSI: 11, MISO: 12, SCK: 13 },
    pwm: [3, 5, 6, 9, 10, 11], interrupts: [2, 3], serial: { Serial: [0, 1] }, i2c: [18, 19], spi: [11, 12, 13],
    servoTakes: [9, 10], toneTakes: [3, 11]
};
const NANO = { ...UNO, name: 'Nano', count: 22, names: { ...UNO.names, ...analog(14, 8) }, analogOnly: [20, 21] };
const MEGA = {
    name: 'Mega', count: 70, names: { ...analog(54, 16), LED_BUILTIN: 13, SDA: 20, SCL: 21, SS: 53, MOSI: 51, MISO: 50, SCK: 52 },
    pwm: [...range(2, 13), 44, 45, 46], interrupts: [2, 3, 18, 19, 20, 21],
    serial: { Serial: [0, 1], Serial1: [18, 19], Serial2: [16, 17], Serial3: [14, 15] }, i2c: [20, 21], spi: [50, 51, 52], toneTakes: [9, 10]
};
const LEONARDO = {
    name: 'Leonardo', count: 31, names: { ...analog(18, 12), LED_BUILTIN: 13, SDA: 2, SCL: 3, SS: 17, MOSI: 16, MISO: 14, SCK: 15 },
    pwm: [3, 5, 6, 9, 10, 11, 13], interrupts: [0, 1, 2, 3, 7], serial: { Serial1: [0, 1] }, i2c: [2, 3], spi: [14, 15, 16], servoTakes: [9, 10]
};
const ESP32 = {
    name: 'ESP32', count: 40, names: { A0: 36, A3: 39, A4: 32, A5: 33, A6: 34, A7: 35, A10: 4, A11: 0, A12: 2, A13: 15, A14: 13, A15: 12, A16: 14, A17: 27, A18: 25, A19: 26, SDA: 21, SCL: 22, SS: 5, MOSI: 23, MISO: 19, SCK: 18, TX: 1, RX: 3 },
    pwm: null, interrupts: null, inputOnly: [34, 35, 36, 39], flash: range(6, 11), serial: { Serial: [1, 3] }, i2c: [21, 22], spi: [18, 19, 23],
    missing: [20, 24, 28, 29, 30, 31, 37, 38], noWifiAnalog: [0, 2, 4, 12, 13, 14, 15, 25, 26, 27]
};
const D1_MINI = { D0: 16, D1: 5, D2: 4, D3: 0, D4: 2, D5: 14, D6: 12, D7: 13, D8: 15, D9: 3, D10: 1 };
const ESP8266 = {
    name: 'ESP8266', count: 18, names: { A0: 17, SDA: 4, SCL: 5, SS: 15, MOSI: 13, MISO: 12, SCK: 14, TX: 1, RX: 3 },
    pwm: null, interrupts: range(0, 15), flash: range(6, 11), serial: { Serial: [1, 3] }, i2c: [4, 5], spi: [12, 13, 14]
};

const BOARDS = {
    'avr:uno': UNO, 'avr:mini': NANO, 'avr:nano': NANO, 'avr:pro': NANO, 'avr:diecimila': UNO, 'avr:ethernet': UNO, 'avr:unomini': UNO,
    'avr:mega': MEGA, 'avr:megaADK': MEGA, 'avr:leonardo': LEONARDO,
    'avr:micro': { ...LEONARDO, name: 'Micro' },
    'esp32:esp32': { ...ESP32, names: { ...ESP32.names, LED_BUILTIN: 2 } },
    'esp32:esp32doit-devkit-v1': { ...ESP32, names: { ...ESP32.names, LED_BUILTIN: 2 } },
    'esp32:nodemcu-32s': { ...ESP32, names: { ...ESP32.names, LED_BUILTIN: 2 } },
    'esp32:esp32da': ESP32, 'esp32:esp32wrover': ESP32,
    'esp8266:generic': ESP8266,
    'esp8266:nodemcuv2': { ...ESP8266, names: { ...ESP8266.names, ...D1_MINI, LED_BUILTIN: 2 } },
    'esp8266:nodemcu': { ...ESP8266, names: { ...ESP8266.names, ...D1_MINI, LED_BUILTIN: 16 } },
    'esp8266:d1_mini': { ...ESP8266, names: { ...ESP8266.names, ...D1_MINI, LED_BUILTIN: 2 } }
};

/** @param {string} fqbn - "arduino:avr:uno" or "arduino:avr:mega:cpu=atmega2560" */
function findBoard(fqbn) {
    const [, architecture, id] = (fqbn || '').split(':');
    return BOARDS[`${architecture}:${id}`] || null;
}

module.exports = { findBoard, BOARDS };
