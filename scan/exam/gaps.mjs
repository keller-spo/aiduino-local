/**
 * Exam for suggestion models: sketches with gaps. ⟦ ⟧ marks what the model has to write, at a
 * place where somebody would be typing. The sketches were written for this exam, so no model can
 * know them by heart. Checked by running: the finished sketch must do the same as the original.
 */
export const SKETCHES = [
{ name: 'door_counter.ino', world: { ms: 3000, digital: 'if (pin == 4) return (ms % 700) < 200 ? 0 : 1; if (pin == 5) return ms > 2300 ? 0 : 1; return 1;' }, code: `// Counts how often a door opens. The reset button sets the counter back to zero.
const int DOOR_PIN = 4;
const int RESET_PIN = 5;
const int LED_PIN = 9;
const unsigned long SETTLE_MS = 30;

int openings = 0;
int lastReading = HIGH;
int doorState = HIGH;
unsigned long lastChange = 0;

void setup() {
  pinMode(DOOR_PIN, INPUT_PULLUP);
  ⟦pinMode(RESET_PIN, INPUT_PULLUP);⟧
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = digitalRead(DOOR_PIN);
  if (reading != lastReading) {
    ⟦lastChange = millis();⟧
  }
  lastReading = reading;

  if (millis() - lastChange > ⟦SETTLE_MS && reading != doorState) {⟧
    doorState = reading;
    if (doorState == LOW) {
      ⟦openings++;⟧
      Serial.println(openings);
    }
    digitalWrite(LED_PIN, doorState == LOW ? HIGH : LOW);
  }

  if (digitalRead(RESET_PIN) == LOW && openings > 0) {
    ⟦openings = 0;⟧
    Serial.println(openings);
  }
}
` },
{ name: 'chaser.ino', world: { ms: 2500 }, code: `// A light runs along six LEDs and back again
const byte LEDS[] = {3, 5, 6, 9, 10, 11};
const int LED_COUNT = sizeof(LEDS) / ⟦sizeof(LEDS[0]);⟧
const unsigned long STEP_MS = 90;

int position = 0;
int direction = 1;
unsigned long lastStep = 0;

void setup() {
  for (int i = 0; ⟦i < LED_COUNT; i++) {⟧
    pinMode(LEDS[i], OUTPUT);
  }
  digitalWrite(LEDS[position], HIGH);
}

void loop() {
  if (millis() - lastStep < STEP_MS) return;
  lastStep = millis();

  digitalWrite(LEDS[position], LOW);
  position += direction;
  // turn around at both ends
  if (position == ⟦LED_COUNT - 1 || position == 0) {⟧
    direction = -direction;
  }
  ⟦digitalWrite(LEDS[position], HIGH);⟧
}
` },
{ name: 'smooth_light.ino', world: { ms: 3000, analog: 'return ms < 1500 ? 300 + (int)(ms % 50) : 820 - (int)(ms % 40);' }, code: `// Smooths a light sensor and dims a lamp with it
const int SENSOR_PIN = A0;
const int LAMP_PIN = 6;
const int SAMPLES = 8;

int readings[SAMPLES];
int nextIndex = 0;
long total = 0;

void setup() {
  pinMode(LAMP_PIN, OUTPUT);
  for (int i = 0; i < SAMPLES; i++) {
    readings[i] = 0;
  }
}

int smoothed(int value) {
  total -= readings[nextIndex];
  readings[nextIndex] = value;
  ⟦total += readings[nextIndex];⟧
  nextIndex = ⟦(nextIndex + 1) % SAMPLES;⟧
  return ⟦total / SAMPLES;⟧
}

void loop() {
  int light = smoothed(analogRead(SENSOR_PIN));
  // dark room: bright lamp
  int brightness = map(light, 0, 1023, ⟦255, 0);⟧
  analogWrite(LAMP_PIN, brightness);
  delay(20);
}
` },
{ name: 'crossing.ino', world: { ms: 14000, digital: 'return pin == 2 && ms > 1000 && ms < 1200 ? 0 : 1;' }, code: `// Traffic light with a button for people who want to cross
enum State { GREEN, YELLOW, RED, RED_YELLOW };

const int BUTTON = 2;
const int LED_RED = 10;
const int LED_YELLOW = 11;
const int LED_GREEN = 12;

State state = GREEN;
unsigned long since = 0;

void show(bool red, bool yellow, bool green) {
  digitalWrite(LED_RED, red);
  ⟦digitalWrite(LED_YELLOW, yellow);⟧
  digitalWrite(LED_GREEN, green);
}

void enter(State next) {
  state = next;
  since = ⟦millis();⟧
  switch (state) {
    case GREEN:      show(false, false, true); break;
    case YELLOW:     show(false, true, false); break;
    case RED:        ⟦show(true, false, false); break;⟧
    case RED_YELLOW: show(true, true, false); break;
  }
}

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED_RED, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  enter(GREEN);
}

void loop() {
  unsigned long time = millis() - since;
  if (state == GREEN && digitalRead(BUTTON) == LOW) {
    ⟦enter(YELLOW);⟧
  } else if (state == YELLOW && time > 1500) {
    ⟦enter(RED);⟧
  } else if (state == RED && time > 5000) {
    enter(RED_YELLOW);
  } else if (state == RED_YELLOW && ⟦time > 1500) {⟧
    enter(GREEN);
  }
}
` },
{ name: 'commands.ino', world: { ms: 3000, serial: [[200, 'on\n'], [700, 'level 80\n'], [1200, 'off\n'], [1700, 'dance\n'], [2200, 'level 300\n']] }, code: `// Commands over the serial monitor: "on", "off", "level 80"
const int LAMP = 5;
String input = "";

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
}

void loop() {
  while (Serial.available() > 0) {
    char c = ⟦Serial.read();⟧
    if (c == '\\n') {
      handle(input);
      ⟦input = "";⟧
    } else {
      ⟦input += c;⟧
    }
  }
}

void handle(String command) {
  command.trim();
  if (command == "on") {
    analogWrite(LAMP, 255);
  } else if (command == "off") {
    ⟦analogWrite(LAMP, 0);⟧
  } else if (command.startsWith("level ")) {
    int percent = command.substring(6).⟦toInt();⟧
    percent = constrain(percent, ⟦0, 100);⟧
    analogWrite(LAMP, map(percent, 0, 100, 0, 255));
  } else {
    Serial.println("unknown");
  }
}
` },
{ name: 'queue.ino', world: { ms: 400 }, code: `// A small queue that forgets nothing and says when it is full
template <typename T, int SIZE>
class Queue {
  T items[SIZE];
  int head = 0;
  int count = 0;

public:
  bool isEmpty() const { return ⟦count == 0; }⟧
  bool isFull() const { return count == SIZE; }
  int size() const { return count; }

  bool push(T item) {
    if (isFull()) return false;
    items[(head + count) % SIZE] = ⟦item;⟧
    count++;
    return true;
  }

  bool pop(T &item) {
    if (isEmpty()) ⟦return false;⟧
    item = items[head];
    head = ⟦(head + 1) % SIZE;⟧
    ⟦count--;⟧
    return true;
  }
};

Queue<int, 4> queue;

void setup() {
  Serial.begin(9600);
  for (int i = 1; i <= 6; i++) {
    Serial.println(queue.push(i * i) ? "ok" : "full");
  }
  int value;
  while (queue.pop(value)) {
    ⟦Serial.println(value);⟧
  }
  queue.push(7);
  Serial.println(queue.size());
}

void loop() {}
` },
{ name: 'thermostat.ino', world: { ms: 6000, analog: 'return ms < 2000 ? 150 : ms < 4000 ? 190 : 140;' }, code: `// Heats a box and keeps it between two temperatures
const int TEMP_PIN = A2;
const int HEATER_PIN = 7;
const float TOO_COLD = 24.0;
const float TOO_WARM = 27.0;

bool heating = false;

// The sensor gives 10 mV for each degree, and 500 mV at zero degrees
float readCelsius() {
  int raw = analogRead(TEMP_PIN);
  float volts = raw * 5.0 / 1023.0;
  return ⟦(volts - 0.5) * 100.0;⟧
}

void setup() {
  ⟦pinMode(HEATER_PIN, OUTPUT);⟧
  Serial.begin(9600);
}

void loop() {
  float celsius = readCelsius();
  if (celsius < TOO_COLD) {
    ⟦heating = true;⟧
  } else if (⟦celsius > TOO_WARM) {⟧
    heating = false;
  }
  digitalWrite(HEATER_PIN, ⟦heating ? HIGH : LOW);⟧
  Serial.println(celsius);
  delay(500);
}
` },
{ name: 'blinkers.ino', world: { ms: 4000 }, code: `// Several LEDs that blink on their own, without delay()
struct Blinker {
  byte pin;
  unsigned long onTime;
  unsigned long offTime;
  bool lit;
  unsigned long changed;
};

Blinker blinkers[] = {
  {4, 100, 400, false, 0},
  {5, 250, 250, false, 0},
  {6, 900, 100, false, 0},
};

void update(Blinker &b, unsigned long now) {
  unsigned long wait = b.lit ? ⟦b.onTime : b.offTime;⟧
  if (now - b.changed >= wait) {
    b.lit = ⟦!b.lit;⟧
    b.changed = ⟦now;⟧
    digitalWrite(b.pin, b.lit);
  }
}

void setup() {
  for (Blinker &b : blinkers) {
    ⟦pinMode(b.pin, OUTPUT);⟧
  }
}

void loop() {
  unsigned long now = millis();
  for (Blinker &b : blinkers) {
    ⟦update(b, now);⟧
  }
}
` },
{ name: 'median.ino', world: { ms: 1500, analog: 'return (ms / 7) % 5 == 0 ? 1000 : 400 + (int)(ms % 9);' }, code: `// Throws out wild readings: takes five and uses the one in the middle
const int SENSOR = A1;
const int COUNT = 5;

void sortUp(int values[], int length) {
  for (int i = 0; i < length - 1; i++) {
    for (int j = 0; j < ⟦length - 1 - i; j++) {⟧
      if (values[j] > values[j + 1]) {
        int temp = values[j];
        ⟦values[j] = values[j + 1];⟧
        ⟦values[j + 1] = temp;⟧
      }
    }
  }
}

int readMedian(int pin) {
  int values[COUNT];
  for (int i = 0; i < COUNT; i++) {
    values[i] = ⟦analogRead(pin);⟧
    delay(3);
  }
  sortUp(values, COUNT);
  return ⟦values[COUNT / 2];⟧
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println(readMedian(SENSOR));
  delay(100);
}
` },
{ name: 'bits.ino', world: { ms: 900 }, code: `// Sends a byte to a shift register, highest bit first
const int DATA = 8;
const int CLOCK = 12;
const int LATCH = 10;

void pulse(int pin) {
  digitalWrite(pin, HIGH);
  ⟦digitalWrite(pin, LOW);⟧
}

void sendByte(byte value) {
  for (int i = 7; ⟦i >= 0; i--) {⟧
    digitalWrite(DATA, ⟦bitRead(value, i));⟧
    pulse(CLOCK);
  }
  pulse(LATCH);
}

int countOnes(byte value) {
  int ones = 0;
  while (value > 0) {
    ones += value & 1;
    ⟦value >>= 1;⟧
  }
  return ones;
}

void setup() {
  pinMode(DATA, OUTPUT);
  pinMode(CLOCK, OUTPUT);
  pinMode(LATCH, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  static byte number = 1;
  sendByte(number);
  Serial.println(countOnes(number));
  number = number * 3 + 1;   // jumps around so that all LEDs get used
  delay(200);
}
` }
];

/** One question for each gap. The other gaps are filled in. */
export function questions(sketches = SKETCHES) {
    return sketches.flatMap(sketch => {
        const parts = sketch.code.split(/⟦|⟧/);
        const whole = parts.join('');
        return parts.map((answer, i) => i % 2 ? { sketch: sketch.name, whole, world: sketch.world, number: (i + 1) / 2, answer, prefix: parts.slice(0, i).join(''), suffix: parts.slice(i + 1).join('') } : null).filter(Boolean);
    });
}
