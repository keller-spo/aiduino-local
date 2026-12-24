/**
 * The hard level for suggestion models: whole blocks instead of the rest of a line, long sketches
 * where the clue stands far away, and logic that cannot be guessed from the line above.
 * ⟦ ⟧ marks a gap, as in gaps.mjs.
 */
export const HARD_SKETCHES = [
{ name: 'greenhouse.ino', world: { ms: 9000, analog: 'if (pin == 14) return ms < 4000 ? 300 : 700; if (pin == 15) return 350; if (pin == 16) return 800; return ms < 3000 ? 150 : ms < 6000 ? 165 : 145;' }, code: `// Greenhouse: waters three beds and opens the roof
const int BEDS = 3;
const int MOISTURE_PINS[BEDS] = {A0, A1, A2};
const int VALVE_PINS[BEDS] = {4, 5, 6};
const int TEMP_PIN = A3;
const int ROOF_PIN = 9;

const int DRY = 400;              // below: the bed needs water
const int WET = 600;              // above: enough
const float ROOF_OPEN_AT = 28.0;
const float ROOF_CLOSE_AT = 25.0;
const unsigned long MAX_WATERING = 3000;   // never longer than this at a time
const unsigned long REST = 2000;           // let the water sink in

enum BedState { IDLE, WATERING, RESTING };

struct Bed {
  int moisture;
  BedState state;
  unsigned long since;
};

Bed beds[BEDS];
bool roofOpen = false;
float temperature = 0;

// How many beds get water right now
int valvesOpen() {
  ⟦int open = 0;
  for (int i = 0; i < BEDS; i++) {
    if (beds[i].state == WATERING) open++;
  }
  return open;⟧
}

void enterState(int index, BedState next, unsigned long now) {
  beds[index].state = next;
  ⟦beds[index].since = now;⟧
  digitalWrite(VALVE_PINS[index], next == WATERING ? HIGH : LOW);
}

void readSensors() {
  ⟦for (int i = 0; i < BEDS; i++) {
    beds[i].moisture = analogRead(MOISTURE_PINS[i]);
  }⟧
  temperature = (analogRead(TEMP_PIN) * 5.0 / 1023.0 - 0.5) * 100.0;
}

void updateBed(int index, unsigned long now) {
  Bed &bed = beds[index];
  unsigned long time = now - bed.since;
  switch (bed.state) {
    case IDLE:
      // the pump is weak: only one valve at a time
      ⟦if (bed.moisture < DRY && valvesOpen() == 0) enterState(index, WATERING, now);⟧
      break;
    case WATERING:
      if (bed.moisture > WET) enterState(index, IDLE, now);
      ⟦else if (time >= MAX_WATERING) enterState(index, RESTING, now);⟧
      break;
    case RESTING:
      ⟦if (time >= REST) enterState(index, IDLE, now);⟧
      break;
  }
}

// Opens when it is hot, closes when it is cool, and stays as it is in between
void updateRoof() {
  ⟦if (temperature > ROOF_OPEN_AT) {
    roofOpen = true;
  } else if (temperature < ROOF_CLOSE_AT) {
    roofOpen = false;
  }⟧
  digitalWrite(ROOF_PIN, roofOpen ? HIGH : LOW);
}

void setup() {
  for (int i = 0; i < BEDS; i++) {
    pinMode(VALVE_PINS[i], OUTPUT);
    beds[i].state = IDLE;
    beds[i].since = 0;
  }
  pinMode(ROOF_PIN, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  readSensors();
  ⟦for (int i = 0; i < BEDS; i++) {
    updateBed(i, now);
  }⟧
  updateRoof();
}
` },
{ name: 'packets.ino', world: { ms: 600 }, code: `// Packs readings into bytes and unpacks them again, with a checksum
struct Packet {
  byte channel;     // 0 to 15
  int value;        // -2048 to 2047, needs 12 bits
};

// Byte 0: channel in the upper four bits, bits 11 to 8 of the value below
// Byte 1: bits 7 to 0 of the value
// Byte 2: checksum, the first two bytes combined with XOR and then inverted
void pack(const Packet &p, byte out[3]) {
  unsigned int raw = p.value & 0x0FFF;
  ⟦out[0] = (p.channel << 4) | (raw >> 8);⟧
  ⟦out[1] = raw & 0xFF;⟧
  ⟦out[2] = ~(out[0] ^ out[1]);⟧
}

// Gives false if the checksum is wrong
bool unpack(const byte in[3], Packet &p) {
  ⟦if (in[2] != (byte)~(in[0] ^ in[1])) return false;⟧
  p.channel = ⟦in[0] >> 4;⟧
  int raw = ((in[0] & 0x0F) << 8) | in[1];
  // a negative number has its highest bit set
  ⟦if (raw & 0x0800) raw -= 4096;⟧
  p.value = raw;
  return true;
}

void setup() {
  Serial.begin(9600);
  int values[] = {0, 1, 1500, -1, -2048, 2047};
  for (int i = 0; i < 6; i++) {
    Packet in = {(byte)(i * 3), values[i]};
    Packet back = {0, 0};
    byte data[3];
    pack(in, data);
    for (int k = 0; k < 3; k++) {
      Serial.print(data[k], HEX);
      Serial.print(' ');
    }
    if (unpack(data, back)) {
      Serial.print(back.channel);
      Serial.print('=');
      Serial.println(back.value);
    }
    data[1] ^= 4;
    Serial.println(unpack(data, back) ? "missed" : "caught");
  }
}

void loop() {}
` },
{ name: 'scheduler.ino', world: { ms: 3500 }, code: `// Runs jobs at their own times. A job can run for ever or only a few times.
typedef void (*Job)();

struct Entry {
  Job job;
  unsigned long every;
  unsigned long next;
  int runsLeft;         // -1: for ever, 0: free place
};

const int MAX_JOBS = 5;
Entry entries[MAX_JOBS];

// Gives the place of the job, or -1 if everything is taken
int addJob(Job job, unsigned long every, int runs) {
  for (int i = 0; i < MAX_JOBS; i++) {
    ⟦if (entries[i].runsLeft == 0) {
      entries[i] = {job, every, millis() + every, runs};
      return i;
    }⟧
  }
  return -1;
}

void removeJob(int place) {
  if (place >= 0 && place < MAX_JOBS) ⟦entries[place].runsLeft = 0;⟧
}

void runJobs() {
  unsigned long now = millis();
  for (Entry &e : entries) {
    ⟦if (e.runsLeft == 0) continue;⟧
    // works also when millis() starts again at zero
    if ((long)(now - e.next) < 0) continue;
    e.next += e.every;
    ⟦if (e.runsLeft > 0) e.runsLeft--;⟧
    e.job();
  }
}

int blinkPlace;
bool lit = false;

void blink() {
  ⟦lit = !lit;
  digitalWrite(LED_BUILTIN, lit ? HIGH : LOW);⟧
}
void hello() { Serial.println("hello"); }
void stopBlink() { ⟦removeJob(blinkPlace); }⟧

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  blinkPlace = addJob(blink, 200, -1);
  addJob(hello, 500, 3);
  addJob(stopBlink, 2100, 1);
}

void loop() {
  runJobs();
}
` },
{ name: 'encoder_menu.ino', world: { ms: 5200, digital: 'static const int A[] = {1,0,0,1}, B[] = {1,1,0,0}; int step = ms < 400 ? 0 : (int)((ms - 400) / 20); if (step > 28) step = 28; if (ms > 2600) { int back = (int)((ms - 2600) / 20); step = back > 12 ? 16 : 28 - back; } if (pin == 2) return A[step % 4]; if (pin == 3) return B[step % 4]; if (pin == 4) return (ms > 1800 && ms < 1950) || (ms > 3600 && ms < 3750) ? 0 : 1; return 1;' }, code: `// A menu with a rotary encoder: turn to choose, press to change, turn, press to keep
const int PIN_A = 2;
const int PIN_B = 3;
const int PIN_BUTTON = 4;

struct Item {
  const char *name;
  int value;
  int lowest;
  int highest;
};

Item items[] = {
  {"speed", 5, 0, 9},
  {"light", 40, 0, 100},
  {"mode", 1, 1, 3},
};
const int ITEM_COUNT = sizeof(items) / sizeof(items[0]);

int selected = 0;
bool changing = false;
int lastState = 0;
int quarterSteps = 0;
bool buttonWasDown = false;

void show() {
  Serial.print(changing ? "* " : "  ");
  Serial.print(items[selected].name);
  Serial.print(' ');
  Serial.println(items[selected].value);
}

// Gives +1 or -1 after a full click (four quarter steps), otherwise 0
int readEncoder() {
  static const int TURNS[16] = {0, -1, 1, 0, 1, 0, 0, -1, -1, 0, 0, 1, 0, 1, -1, 0};
  int state = (digitalRead(PIN_A) << 1) | digitalRead(PIN_B);
  // the table is asked with the old state in the upper and the new one in the lower two bits
  quarterSteps += ⟦TURNS[(lastState << 2) | state];⟧
  ⟦lastState = state;⟧
  if (quarterSteps >= 4) {
    ⟦quarterSteps = 0;
    return 1;⟧
  }
  if (quarterSteps <= -4) {
    quarterSteps = 0;
    return -1;
  }
  return 0;
}

void turn(int direction) {
  if (changing) {
    // stay between the lowest and the highest value
    ⟦Item &item = items[selected];
    item.value = constrain(item.value + direction, item.lowest, item.highest);⟧
  } else {
    // from the last item on to the first, and the other way round
    ⟦selected = (selected + direction + ITEM_COUNT) % ITEM_COUNT;⟧
  }
  show();
}

void setup() {
  Serial.begin(9600);
  pinMode(PIN_A, INPUT_PULLUP);
  pinMode(PIN_B, INPUT_PULLUP);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  lastState = (digitalRead(PIN_A) << 1) | digitalRead(PIN_B);
  show();
}

void loop() {
  int direction = readEncoder();
  ⟦if (direction != 0) turn(direction);⟧

  bool down = digitalRead(PIN_BUTTON) == LOW;
  // only the moment of pressing counts
  if (down && !buttonWasDown) {
    ⟦changing = !changing;
    show();⟧
  }
  buttonWasDown = down;
  delay(2);
}
` },
{ name: 'melody.ino', world: { ms: 6000 }, code: `// Plays a melody from a text like "c4 d4 e2 -4 g8" without stopping the sketch
const int SPEAKER = 8;
const char *SONG = "c4 d4 e2 -4 g8 g8 A4";
const unsigned long WHOLE_NOTE = 1600;

const char *position = SONG;
unsigned long noteEnd = 0;

// a to g for the notes from A4 to G5, capital letters are one octave higher
unsigned int frequencyOf(char letter) {
  static const unsigned int NOTES[] = {440, 494, 523, 587, 659, 698, 784};
  if (letter >= 'a' && letter <= 'g') return ⟦NOTES[letter - 'a'];⟧
  if (letter >= 'A' && letter <= 'G') return ⟦NOTES[letter - 'A'] * 2;⟧
  return 0;     // a rest
}

// Plays the next note if the last one is over. Gives false at the end of the song.
bool playMelody() {
  if (millis() < noteEnd) return true;
  while (*position == ' ') position++;
  if (*position == '\\0') {
    ⟦noTone(SPEAKER);
    return false;⟧
  }

  char letter = *position++;
  int part = 0;
  // the number behind the letter: 4 is a quarter note
  ⟦while (*position >= '0' && *position <= '9') {
    part = part * 10 + (*position - '0');
    position++;
  }⟧
  unsigned int frequency = frequencyOf(letter);
  ⟦if (frequency > 0) tone(SPEAKER, frequency);
  else noTone(SPEAKER);⟧
  noteEnd = millis() + ⟦WHOLE_NOTE / part;⟧
  return true;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  static bool finished = false;
  if (!finished && !playMelody()) {
    finished = true;
    Serial.println("done");
  }
}
` }
];
