// A small Arduino that runs on a normal computer, with its own clock. For the exam of the models only.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <cctype>
#include <string>
typedef uint8_t byte; typedef bool boolean; typedef uint16_t word;
#define HIGH 1
#define LOW 0
#define INPUT 0
#define OUTPUT 1
#define INPUT_PULLUP 2
#define LED_BUILTIN 13
#define A0 14
#define A1 15
#define A2 16
#define A3 17
#define A4 18
#define A5 19
#define A6 20
#define A7 21
#define SDA 18
#define SCL 19
#define NUM_DIGITAL_PINS 20
#define DEFAULT 1
#define INTERNAL 3
#define EXTERNAL 0
#define DEC 10
#define HEX 16
#define BIN 2
#define OCT 8
#define RISING 3
#define FALLING 2
#define CHANGE 1
#define LSBFIRST 0
#define MSBFIRST 1
#define PROGMEM
#define F(x) (x)
#define PSTR(x) (x)
#define F_CPU 16000000UL
#define pgm_read_byte(p) (*(const uint8_t *)(p))
#define pgm_read_word(p) (*(const uint16_t *)(p))
#define pgm_read_dword(p) (*(const uint32_t *)(p))
#define pgm_read_float(p) (*(const float *)(p))
#define pgm_read_ptr(p) (*(const void *const *)(p))
#define strcpy_P strcpy
#define strcmp_P strcmp
#define strlen_P strlen
#define sprintf_P sprintf
#define snprintf_P snprintf
#define memcpy_P memcpy
#define PI 3.1415926535897932
#define TWO_PI 6.283185307179586
#define DEG_TO_RAD 0.017453292519943295
#define RAD_TO_DEG 57.29577951308232
#define radians(x) ((x) * DEG_TO_RAD)
#define degrees(x) ((x) * RAD_TO_DEG)
#define bitToggle(v, b) ((v) ^= (1UL << (b)))
#define makeWord(h, l) ((uint16_t)(((h) << 8) | (l)))
#define cli()
#define sei()
#define bitRead(v, b) (((v) >> (b)) & 1)
#define bitSet(v, b) ((v) |= (1UL << (b)))
#define bitClear(v, b) ((v) &= ~(1UL << (b)))
#define bitWrite(v, b, x) ((x) ? bitSet(v, b) : bitClear(v, b))
#define bit(b) (1UL << (b))
#define lowByte(w) ((uint8_t)((w) & 0xff))
#define highByte(w) ((uint8_t)((w) >> 8))
#define constrain(x, a, b) ((x) < (a) ? (a) : ((x) > (b) ? (b) : (x)))
#define sq(x) ((x) * (x))
#define interrupts()
#define noInterrupts()
template <class A, class B> auto min(A a, B b) -> decltype(a + b) { return a < b ? a : b; }
template <class A, class B> auto max(A a, B b) -> decltype(a + b) { return a > b ? a : b; }

#define _delay_ms(x) delay(x)
#define _delay_us(x) delayMicroseconds(x)

int simDigital(int pin, unsigned long ms);
int simAnalog(int pin, unsigned long ms);
const char *simSerial(unsigned long ms);        // text that has arrived until then

namespace sim {
    inline unsigned long long us = 0;
    inline unsigned long long until = 0;
    inline int events = 0, out[64], mode[64];
    inline std::string line, in;
    inline size_t taken = 0;
    inline unsigned long now() { return (unsigned long)(us / 1000); }
    [[noreturn]] inline void end() { if (!line.empty()) printf("%lu S %s\n", now(), line.c_str()); printf("END\n"); fflush(stdout); _Exit(0); }
    // Functions that a pin calls by itself (attachInterrupt)
    struct Hook { void (*call)() = nullptr; int kind = 0, last = 0; };
    inline Hook hooks[64];
    inline bool hooked = false, busy = false;
    inline void look() {
        busy = true;
        for (int pin = 0; pin < 64; pin++) if (hooks[pin].call) {
            Hook &hook = hooks[pin];
            int value = simDigital(pin, now()), before = hook.last;
            hook.last = value;
            if (value != before && (hook.kind == 1 || (hook.kind == 3 && value) || (hook.kind == 2 && !value))) hook.call();
        }
        busy = false;
    }
    inline void pass(unsigned long long t) {
        if (!hooked || busy) { us += t; if (us >= until) end(); return; }
        while (t) {
            unsigned long long step = 1000 - us % 1000;
            if (step > t) step = t;
            us += step; t -= step;
            if (us >= until) end();
            if (us % 1000 == 0) look();
        }
    }
    inline void log(const char *kind, long a, long b) { printf("%lu %s %ld %ld\n", now(), kind, a, b); if (++events > 60000) end(); }
    inline void write(const std::string &s) { for (char c : s) { if (c == '\r') continue; if (c == '\n') { printf("%lu S %s\n", now(), line.c_str()); line.clear(); if (++events > 60000) end(); } else line += c; } }
}
inline unsigned long millis() { sim::pass(2); return sim::now(); }
inline unsigned long micros() { sim::pass(2); return (unsigned long)sim::us; }
inline void delay(unsigned long ms) { sim::pass(ms * 1000ULL); }
inline void delayMicroseconds(unsigned int t) { sim::pass(t); }
inline void yield() { sim::pass(10); }
inline void pinMode(int pin, int m) { if (pin >= 0 && pin < 64) { sim::mode[pin] = m; sim::log("M", pin, m); if (m == INPUT_PULLUP) sim::out[pin] = 1; } }
inline void digitalWrite(int pin, int v) { v = v ? 1 : 0; if (pin >= 0 && pin < 64) { if (sim::out[pin] != v) sim::log("W", pin, v); sim::out[pin] = v; } }
inline int digitalRead(int pin) { sim::pass(3); if (pin >= 0 && pin < 64 && sim::mode[pin] == OUTPUT) return sim::out[pin]; return simDigital(pin, sim::now()); }
inline int analogRead(int pin) { sim::pass(100); return simAnalog(pin < 14 ? pin + 14 : pin, sim::now()); }
inline void analogWrite(int pin, int v) { static int last[64]; if (pin >= 0 && pin < 64 && last[pin] != v + 1) { sim::log("A", pin, v); last[pin] = v + 1; sim::out[pin] = v > 127; } }
inline void tone(int pin, unsigned f, unsigned long = 0) { sim::log("T", pin, f); }
inline void noTone(int pin) { sim::log("T", pin, 0); }
inline long map(long x, long a, long b, long c, long d) { return b == a ? c : (x - a) * (d - c) / (b - a) + c; }
inline long random(long a) { return a > 0 ? rand() % a : 0; }
inline long random(long a, long b) { return b > a ? a + rand() % (b - a) : a; }
inline void randomSeed(unsigned long s) { srand((unsigned)s); }
// Arduino Uno: only pin 2 (number 0) and pin 3 (number 1) can do this
inline int digitalPinToInterrupt(int pin) { return pin == 2 ? 0 : pin == 3 ? 1 : -1; }
inline void attachInterrupt(int number, void (*call)(), int kind) { if (number != 0 && number != 1) return; auto &hook = sim::hooks[number + 2]; hook.call = call; hook.kind = kind; hook.last = simDigital(number + 2, sim::now()); sim::hooked = true; }
inline void detachInterrupt(int number) { if (number == 0 || number == 1) sim::hooks[number + 2].call = nullptr; }
inline void analogReference(int) {}
inline unsigned long pulseIn(int pin, int level, unsigned long limit = 1000000UL) {
    unsigned long long from = sim::us, start;
    while (simDigital(pin, sim::now()) != level) { sim::pass(10); if (sim::us - from > limit) return 0; }
    start = sim::us;
    while (simDigital(pin, sim::now()) == level) { sim::pass(10); if (sim::us - from > limit) return 0; }
    return (unsigned long)(sim::us - start);
}
inline bool isDigit(int c) { return c >= 0 && c < 128 && isdigit(c); }
inline bool isAlpha(int c) { return c >= 0 && c < 128 && isalpha(c); }
inline bool isAlphaNumeric(int c) { return c >= 0 && c < 128 && isalnum(c); }
inline bool isSpace(int c) { return c >= 0 && c < 128 && isspace(c); }
inline bool isWhitespace(int c) { return c == ' ' || c == '\t'; }
inline bool isUpperCase(int c) { return c >= 0 && c < 128 && isupper(c); }
inline bool isLowerCase(int c) { return c >= 0 && c < 128 && islower(c); }
inline bool isPunct(int c) { return c >= 0 && c < 128 && ispunct(c); }
inline bool isPrintable(int c) { return c >= 0 && c < 128 && isprint(c); }
inline bool isHexadecimalDigit(int c) { return c >= 0 && c < 128 && isxdigit(c); }
inline void shiftOut(int d, int c, int order, int v) { for (int i = 0; i < 8; i++) { digitalWrite(d, order == LSBFIRST ? (v >> i) & 1 : (v >> (7 - i)) & 1); digitalWrite(c, 1); digitalWrite(c, 0); } }

inline std::string simNumber(long long v, int base) {
    if (base == 10) return std::to_string(v);
    unsigned long u = (unsigned long)(uint32_t)v; std::string s;
    do { s.insert(s.begin(), "0123456789ABCDEF"[u % base]); u /= base; } while (u);
    return s;
}
inline std::string simFloat(double v, int digits) { char b[64]; snprintf(b, sizeof b, "%.*f", digits, v); return b; }
inline char *ltoa(long v, char *to, int base) { return strcpy(to, (base == 10 ? simNumber(v, 10) : simNumber(v, base)).c_str()); }
inline char *itoa(int v, char *to, int base) { return ltoa(v, to, base); }
inline char *utoa(unsigned v, char *to, int base) { return strcpy(to, simNumber(v, base).c_str()); }
inline char *ultoa(unsigned long v, char *to, int base) { return strcpy(to, simNumber((long long)v, base).c_str()); }
inline char *dtostrf(double v, signed char width, unsigned char digits, char *to) { sprintf(to, "%*.*f", (int)width, (int)digits, v); return to; }

class String {
public:
    std::string s;
    String(const char *t = "") : s(t ? t : "") {}
    String(const std::string &t) : s(t) {}
    String(char c) : s(1, c) {}
    String(int v, int base = 10) : s(simNumber(v, base)) {}
    String(unsigned v, int base = 10) : s(simNumber(v, base)) {}
    String(long v, int base = 10) : s(simNumber(v, base)) {}
    String(unsigned long v, int base = 10) : s(simNumber((long long)v, base)) {}
    String(double v, int digits = 2) : s(simFloat(v, digits)) {}
    unsigned length() const { return s.size(); }
    char charAt(unsigned i) const { return i < s.size() ? s[i] : 0; }
    char operator[](unsigned i) const { return charAt(i); }
    char &operator[](unsigned i) { return s[i]; }
    int indexOf(const String &t, unsigned from = 0) const { size_t p = s.find(t.s, from); return p == std::string::npos ? -1 : (int)p; }
    int lastIndexOf(const String &t) const { size_t p = s.rfind(t.s); return p == std::string::npos ? -1 : (int)p; }
    String substring(unsigned a) const { return a < s.size() ? s.substr(a) : std::string(); }
    String substring(unsigned a, unsigned b) const { return a < s.size() && b > a ? s.substr(a, b - a) : std::string(); }
    void trim() { size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n"); s = a == std::string::npos ? "" : s.substr(a, b - a + 1); }
    void toUpperCase() { for (char &c : s) c = toupper(c); }
    void toLowerCase() { for (char &c : s) c = tolower(c); }
    void replace(const String &a, const String &b) { if (a.s.empty()) return; for (size_t p = 0; (p = s.find(a.s, p)) != std::string::npos; p += b.s.size()) s.replace(p, a.s.size(), b.s); }
    void remove(unsigned i, unsigned n = 9999) { if (i < s.size()) s.erase(i, n); }
    void reserve(unsigned) {}
    bool startsWith(const String &t) const { return s.rfind(t.s, 0) == 0; }
    bool endsWith(const String &t) const { return s.size() >= t.s.size() && s.compare(s.size() - t.s.size(), t.s.size(), t.s) == 0; }
    bool equals(const String &t) const { return s == t.s; }
    bool equalsIgnoreCase(const String &t) const { String a(*this), b(t); a.toLowerCase(); b.toLowerCase(); return a.s == b.s; }
    long toInt() const { return atol(s.c_str()); }
    float toFloat() const { return atof(s.c_str()); }
    double toDouble() const { return atof(s.c_str()); }
    bool isEmpty() const { return s.empty(); }
    void setCharAt(unsigned i, char c) { if (i < s.size()) s[i] = c; }
    void getBytes(unsigned char *b, unsigned n) const { toCharArray((char *)b, n); }
    int compareTo(const String &t) const { return s.compare(t.s); }
    const char *c_str() const { return s.c_str(); }
    void toCharArray(char *b, unsigned n) const { if (n) { strncpy(b, s.c_str(), n - 1); b[n - 1] = 0; } }
    template <class T> bool concat(const T &t) { s += String(t).s; return true; }
    template <class T> String &operator+=(const T &t) { s += String(t).s; return *this; }
    bool operator==(const String &t) const { return s == t.s; }
    bool operator!=(const String &t) const { return s != t.s; }
    bool operator<(const String &t) const { return s < t.s; }
    bool operator>(const String &t) const { return s > t.s; }
};
inline String operator+(const String &a, const String &b) { return a.s + b.s; }

struct SimSerial {
    void begin(unsigned long, int = 0) {}
    void end() {}
    void flush() {}
    unsigned long wait = 1000;
    void setTimeout(unsigned long ms) { wait = ms; }
    int availableForWrite() { return 63; }
    operator bool() const { return true; }
    static std::string all() { return simSerial(sim::now()); }
    int available() { sim::pass(5); return (int)(all().size() - sim::taken); }
    int peek() { auto t = all(); return sim::taken < t.size() ? (unsigned char)t[sim::taken] : -1; }
    int read() { int c = peek(); if (c >= 0) sim::taken++; return c; }
    // Waits like the real one, until something comes or the time is over
    int timed(bool take) { for (unsigned long i = 0; ; i++) { int c = take ? read() : peek(); if (c >= 0 || i >= wait) return c; sim::pass(1000); } }
    String readStringUntil(char e) { std::string r; int c; while ((c = timed(true)) >= 0 && c != (unsigned char)e) r += (char)c; return r; }
    String readString() { std::string r; int c; while ((c = timed(true)) >= 0) r += (char)c; return r; }
    size_t readBytes(char *to, size_t n) { size_t i = 0; int c; while (i < n && (c = timed(true)) >= 0) to[i++] = (char)c; return i; }
    size_t readBytes(unsigned char *to, size_t n) { return readBytes((char *)to, n); }
    size_t readBytesUntil(char e, char *to, size_t n) { size_t i = 0; int c; while (i < n && (c = timed(true)) >= 0 && c != (unsigned char)e) to[i++] = (char)c; return i; }
    size_t readBytesUntil(char e, unsigned char *to, size_t n) { return readBytesUntil(e, (char *)to, n); }
    bool findUntil(const char *t, const char *stop) { std::string seen, want = t, end = stop ? stop : ""; int c; while ((c = timed(true)) >= 0) { seen += (char)c; if (seen.size() >= want.size() && seen.compare(seen.size() - want.size(), want.size(), want) == 0) return true; if (!end.empty() && seen.size() >= end.size() && seen.compare(seen.size() - end.size(), end.size(), end) == 0) return false; } return false; }
    bool find(const char *t) { return findUntil(t, nullptr); }
    bool find(char t) { char b[2] = { t, 0 }; return find(b); }
    std::string numeric(bool point) { int c; while ((c = timed(false)) >= 0 && c != '-' && !isdigit(c)) read(); std::string r; bool dot = false; while (c >= 0 && (isdigit(c) || (c == '-' && r.empty()) || (point && c == '.' && !dot))) { dot |= c == '.'; r += (char)read(); c = timed(false); } return r; }
    long parseInt() { return atol(numeric(false).c_str()); }
    float parseFloat() { return (float)atof(numeric(true).c_str()); }
    size_t write(int c) { sim::write(std::string(1, (char)c)); return 1; }
    size_t write(const char *t) { sim::write(t ? t : ""); return t ? strlen(t) : 0; }
    size_t write(const char *t, size_t n) { sim::write(std::string(t, n)); return n; }
    size_t write(const uint8_t *t, size_t n) { return write((const char *)t, n); }
    void print(const char *t) { sim::write(t ? t : ""); }
    void print(const String &t) { sim::write(t.s); }
    void print(char c) { sim::write(std::string(1, c)); }
    void print(unsigned char v, int base = 10) { sim::write(simNumber(v, base)); }
    void print(int v, int base = 10) { sim::write(simNumber(v, base)); }
    void print(unsigned v, int base = 10) { sim::write(simNumber(v, base)); }
    void print(long v, int base = 10) { sim::write(simNumber(v, base)); }
    void print(unsigned long v, int base = 10) { sim::write(simNumber((long long)v, base)); }
    void print(double v, int digits = 2) { sim::write(simFloat(v, digits)); }
    void println() { sim::write("\n"); }
    template <class T> void println(const T &t) { print(t); sim::write("\n"); }
    template <class T> void println(const T &t, int f) { print(t, f); sim::write("\n"); }
};
inline SimSerial Serial;
void serialEvent() __attribute__((weak));
void setup(); void loop();
