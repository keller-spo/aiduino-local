/*
 * AI.duino Local - The Arduino language, so the list works without a selected board
 *
 * Licensed under the Apache License, Version 2.0
 *
 * name(parameters) | what it does. The order is roughly how often sketches use them.
 */

"use strict";

const FUNCTIONS = `
digitalWrite(pin, value) | Set a digital pin to HIGH or LOW
digitalRead(pin) | Read a digital pin: HIGH or LOW
pinMode(pin, mode) | Set a pin to INPUT, OUTPUT or INPUT_PULLUP
delay(ms) | Wait for milliseconds. Nothing else runs meanwhile
analogRead(pin) | Read the voltage of an analog pin, 0 to 1023 on an Uno
analogWrite(pin, value) | Output PWM, 0 (off) to 255 (fully on)
millis() | Milliseconds since the board started
micros() | Microseconds since the board started
delayMicroseconds(us) | Wait for microseconds
map(value, fromLow, fromHigh, toLow, toHigh) | Convert a number from one range to another
constrain(x, low, high) | Keep a number between two limits
random(max) | Random number from 0 to max - 1
randomSeed(seed) | Start value for random()
min(a, b) | The smaller of two numbers
max(a, b) | The larger of two numbers
abs(x) | Absolute value
pow(base, exponent) | Base to the power of exponent
sqrt(x) | Square root
sq(x) | Square
sin(rad) | Sine of an angle in radians
cos(rad) | Cosine of an angle in radians
tan(rad) | Tangent of an angle in radians
round(x) | Round to the nearest whole number
floor(x) | Round down
ceil(x) | Round up
attachInterrupt(interrupt, function, mode) | Call a function when a pin changes. Use digitalPinToInterrupt(pin)
detachInterrupt(interrupt) | Stop an interrupt
digitalPinToInterrupt(pin) | Interrupt number of a pin
interrupts() | Allow interrupts again
noInterrupts() | Block interrupts for a moment
tone(pin, frequency) | Play a tone on a pin
noTone(pin) | Stop the tone
pulseIn(pin, value) | Measure the length of a pulse in microseconds
pulseInLong(pin, value) | Like pulseIn, for long pulses
shiftOut(dataPin, clockPin, bitOrder, value) | Send a byte bit by bit
shiftIn(dataPin, clockPin, bitOrder) | Receive a byte bit by bit
analogReference(type) | Reference voltage for analogRead()
bitRead(x, n) | Read one bit of a number
bitWrite(x, n, b) | Write one bit of a number
bitSet(x, n) | Set a bit to 1
bitClear(x, n) | Set a bit to 0
bit(n) | Value of a bit: bit(3) is 8
highByte(x) | Upper byte of a number
lowByte(x) | Lowest byte of a number
isDigit(c) | Is the character a digit?
isAlpha(c) | Is the character a letter?
isAlphaNumeric(c) | Is the character a letter or a digit?
isSpace(c) | Is the character a space?
isUpperCase(c) | Is the character an upper case letter?
isLowerCase(c) | Is the character a lower case letter?
sizeof(x) | Size in bytes
F(text) | Keep a text in flash memory, saves RAM
strlen(text) | Length of a text
strcmp(a, b) | Compare two texts, 0 if equal
strcpy(target, source) | Copy a text
memset(target, value, size) | Fill memory
memcpy(target, source, size) | Copy memory
snprintf(target, size, format, value) | Write a formatted text to a buffer
yield() | Give other tasks time during long work`;

const CONSTANTS = `HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN true false RISING FALLING CHANGE MSBFIRST LSBFIRST
A0 A1 A2 A3 A4 A5 PI HALF_PI TWO_PI DEC HEX BIN PROGMEM INTERNAL DEFAULT EXTERNAL NULL`;

const KEYWORDS = `void int bool float const unsigned long char byte String return if else for while do switch case break
continue default static struct class enum double word short boolean volatile uint8_t int8_t uint16_t int16_t uint32_t int32_t
uint64_t size_t sizeof new delete this public private protected typedef extern inline virtual nullptr`;

const SERIAL = `
begin(baud) | Start the serial connection, for example 9600 or 115200
println(value) | Print a value and a new line
print(value) | Print a value
available() | Number of received bytes that wait to be read
read() | Read one byte, -1 if there is none
readString() | Read text until nothing more arrives
readStringUntil(terminator) | Read text up to a character
parseInt() | Read the next whole number
parseFloat() | Read the next number with decimals
write(value) | Send raw bytes
peek() | Look at the next byte without removing it
flush() | Wait until everything is sent
end() | Stop the serial connection
setTimeout(ms) | Longest wait of the read functions
readBytes(buffer, length) | Read bytes to a buffer
readBytesUntil(terminator, buffer, length) | Read bytes up to a character
availableForWrite() | Free space in the send buffer
find(target) | Read until a text arrives`;

const STRING = `
length() | Number of characters
indexOf(text) | Position of a text, -1 if not found
lastIndexOf(text) | Last position of a text
substring(from, to) | Part of the text
toInt() | Convert to a whole number
toFloat() | Convert to a number with decimals
equals(text) | Is the text the same?
equalsIgnoreCase(text) | Is the text the same, ignoring upper and lower case?
startsWith(text) | Does it start with this text?
endsWith(text) | Does it end with this text?
charAt(index) | Character at a position
setCharAt(index, c) | Change one character
concat(value) | Append a value
replace(find, replace) | Replace all occurrences
remove(index, count) | Remove characters
trim() | Remove spaces at the beginning and end
toUpperCase() | Change to upper case
toLowerCase() | Change to lower case
c_str() | The text as a C string
toCharArray(buffer, length) | Copy to a buffer
compareTo(text) | Compare the order of two texts
reserve(size) | Reserve memory
isEmpty() | Is there no text?`;

const parse = (text, kind = 'function') => text.trim().split('\n').map((line, index, all) => {
    const [, name, parameters, doc] = line.match(/^(\w+)\((.*?)\) \| (.*)$/);
    return { name, kind, detail: `${name}(${parameters})`, parameters, doc, weight: 1 - index / all.length * 0.6 };
});
const words = (text, kind, weight) => text.trim().split(/\s+/).map(name => ({ name, kind, detail: '', weight }));

// Usual values that sketches show too rarely, or in the wrong order. 9600 is what the monitor of the IDE starts with.
const CHOICES = {
    'Serial.begin#0': ['9600', '115200'], 'Serial1.begin#0': ['9600', '115200'],
    'pinMode#1': ['OUTPUT', 'INPUT', 'INPUT_PULLUP'], 'digitalWrite#1': ['HIGH', 'LOW'],
    'attachInterrupt#2': ['FALLING', 'RISING', 'CHANGE'], 'pulseIn#1': ['HIGH', 'LOW'],
    'shiftOut#2': ['MSBFIRST', 'LSBFIRST'], 'shiftIn#2': ['MSBFIRST', 'LSBFIRST'],
    'analogReference#0': ['DEFAULT', 'INTERNAL', 'EXTERNAL'], 'map#2': ['1023', '4095'], 'map#4': ['255', '180', '100'], 'delay#0': []
};

module.exports = {
    CHOICES,
    GLOBALS: [
        ...parse(FUNCTIONS),
        ...words(CONSTANTS, 'constant', 0.5),
        ...words(KEYWORDS, 'keyword', 0.4),
        { name: 'Serial', kind: 'object', detail: 'Serial connection to the computer', weight: 1 }
    ],
    MEMBERS: { Serial: parse(SERIAL, 'method'), String: parse(STRING, 'method') },
    PRINT: parse(SERIAL, 'method').filter(symbol => ['print', 'println', 'write', 'flush', 'availableForWrite'].includes(symbol.name)),
    STREAM: parse(SERIAL, 'method').filter(symbol => !['begin', 'end', 'print', 'println', 'write', 'flush', 'availableForWrite'].includes(symbol.name)),
    KEYWORDS: new Set(KEYWORDS.trim().split(/\s+/))
};
