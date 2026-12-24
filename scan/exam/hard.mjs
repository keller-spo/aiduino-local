/**
 * The hard level: long sketches and jobs with many rules. sketch is the code that the user has
 * open; an answer with only some functions is put into it the same way as the extension does it.
 */
const writes = (events, pin) => events.filter(event => (event.kind === 'W' || event.kind === 'A') && event.pin === pin).map(event => ({ ms: event.ms, on: event.kind === 'W' ? event.value === 1 : event.value > 0, value: event.value }));
const lines = events => events.filter(event => event.kind === 'S').map(event => event.text.trim()).filter(Boolean);
const state = (events, pin, ms) => writes(events, pin).filter(event => event.ms <= ms).pop()?.on || false;
const press = list => `struct P { int pin; unsigned long at; }; static P p[] = {${list.map(([pin, at]) => `{${pin},${at}}`).join(',')}}; for (auto &x : p) if (pin == x.pin && ms >= x.at && ms < x.at + 120) { if (ms < x.at + 10) return (ms - x.at) % 4 < 2 ? 0 : 1; return 0; } return 1;`;

const GREENHOUSE = `// Greenhouse: waters three beds, opens the roof, and reports over the serial port
const int BEDS = 3;
const int MOISTURE_PINS[BEDS] = {A0, A1, A2};
const int VALVE_PINS[BEDS] = {4, 5, 6};
const int TEMP_PIN = A3;
const int ROOF_PIN = 9;
const int LIGHT_PIN = 13;

const int DRY = 400;              // below: the bed needs water
const int WET = 600;              // above: enough
const float ROOF_OPEN_AT = 28.0;
const float ROOF_CLOSE_AT = 25.0;
const unsigned long MAX_WATERING = 3000;   // never longer than this at a time
const unsigned long REST = 2000;           // let the water sink in
const unsigned long REPORT_EVERY = 1000;

enum BedState { IDLE, WATERING, RESTING };

struct Bed {
  int moisture;
  BedState state;
  unsigned long since;
  unsigned int cycles;
};

Bed beds[BEDS];
bool roofOpen = false;
float temperature = 0;
unsigned long lastReport = 0;

void setValve(int index, bool open) {
  digitalWrite(VALVE_PINS[index], open ? HIGH : LOW);
}

int valvesOpen() {
  int open = 0;
  for (int i = 0; i < BEDS; i++) {
    if (beds[i].state == WATERING) open++;
  }
  return open;
}

void enterState(int index, BedState next, unsigned long now) {
  beds[index].state = next;
  beds[index].since = now;
  setValve(index, next == WATERING);
  if (next == WATERING) beds[index].cycles++;
}

void readSensors() {
  for (int i = 0; i < BEDS; i++) {
    beds[i].moisture = analogRead(MOISTURE_PINS[i]);
  }
  temperature = (analogRead(TEMP_PIN) * 5.0 / 1023.0 - 0.5) * 100.0;
}

void updateBed(int index, unsigned long now) {
  Bed &bed = beds[index];
  unsigned long time = now - bed.since;
  switch (bed.state) {
    case IDLE:
      // the pump is weak: only one valve at a time
      if (bed.moisture < DRY && valvesOpen() == 0) enterState(index, WATERING, now);
      break;
    case WATERING:
      if (bed.moisture > WET) enterState(index, IDLE, now);
      else if (time >= MAX_WATERING) enterState(index, RESTING, now);
      break;
    case RESTING:
      if (time >= REST) enterState(index, IDLE, now);
      break;
  }
}

void updateRoof() {
  if (!roofOpen && temperature > ROOF_OPEN_AT) roofOpen = true;
  else if (roofOpen && temperature < ROOF_CLOSE_AT) roofOpen = false;
  digitalWrite(ROOF_PIN, roofOpen ? HIGH : LOW);
}

void report(unsigned long now) {
  if (now - lastReport < REPORT_EVERY) return;
  lastReport = now;
  for (int i = 0; i < BEDS; i++) {
    Serial.print(beds[i].moisture);
    Serial.print(' ');
  }
  Serial.println(roofOpen ? "open" : "closed");
}

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < BEDS; i++) {
    pinMode(VALVE_PINS[i], OUTPUT);
    beds[i].state = IDLE;
    beds[i].since = 0;
    beds[i].cycles = 0;
  }
  pinMode(ROOF_PIN, OUTPUT);
  pinMode(LIGHT_PIN, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  readSensors();
  for (int i = 0; i < BEDS; i++) updateBed(i, now);
  updateRoof();
  report(now);
  digitalWrite(LIGHT_PIN, valvesOpen() > 0 ? HIGH : LOW);
}
`;
const change = (code, pairs) => pairs.reduce((text, [a, b]) => { if (!text.includes(a)) throw new Error(`missing: ${a}`); return text.replace(a, b); }, code);
// Two mistakes that belong together: the valve never closes in time, and two valves are open at once
const BROKEN = change(GREENHOUSE, [['  beds[index].state = next;\n  beds[index].since = now;\n', '  beds[index].state = next;\n'], ['if (beds[i].state == WATERING) open++;', 'if (beds[i].state = WATERING) open++;']]);
const WORLD = { ms: 16000, analog: 'if (pin == 14) return ms < 9000 ? 300 : 700; if (pin == 15) return 350; if (pin == 16) return 800; return ms < 6000 ? 150 : ms < 11000 ? 165 : 145;' };
const atOnce = events => { const open = { 4: false, 5: false, 6: false }; let most = 0; for (const event of events) if (event.kind === 'W' && event.pin in open) { open[event.pin] = event.value === 1; most = Math.max(most, Object.values(open).filter(Boolean).length); } return most; };
const longest = (events, pin) => { let from = null, most = 0; for (const event of writes(events, pin)) { if (event.on) from ??= event.ms; else if (from !== null) { most = Math.max(most, event.ms - from); from = null; } } return most; };
const waters = events => atOnce(events) === 1 && writes(events, 4).some(event => event.on) && writes(events, 5).some(event => event.on) && !writes(events, 6).some(event => event.on)
    && [4, 5].every(pin => longest(events, pin) >= 2500 && longest(events, pin) <= 3300);

export const HARD = [
{ name: 'bug in a long sketch', world: WORLD, sketch: BROKEN, hard: true,
  ask: 'Something is wrong with my greenhouse sketch. At the start all three beds seem to be watering at once although only one valve may be open at a time, and no bed is ever watered properly. A valve must also close after 3 seconds at the latest. Find all the mistakes and give me the corrected functions.',
  check: events => waters(events) && state(events, 9, 10000) && !state(events, 9, 15000),
  mine: GREENHOUSE, wrong: change(BROKEN, [['if (beds[i].state = WATERING) open++;', 'if (beds[i].state == WATERING) open++;']]) },
{ name: 'new feature in a long sketch', world: { ...WORLD, ms: 16000, serial: [[2000, 'stop\n'], [5000, 'status\n'], [7000, 'go\n']] }, sketch: change(GREENHOUSE, [['  report(now);\n', '']]), hard: true,
  ask: 'Add commands over the serial port to this sketch. Each command ends with a new line. "stop": close all valves at once and do not water until "go" comes (the roof keeps working). "go": water again as before. "status": print the number of watering cycles of each bed since the start, separated by commas, like "2,1,0". Everything else must stay as it is, and nothing else may be printed.',
  check: events => { const said = lines(events); return state(events, 4, 1500) && ![2200, 3000, 5000, 6800].some(ms => state(events, 4, ms) || state(events, 5, ms) || state(events, 6, ms)) && events.some(event => event.kind === 'W' && [4, 5].includes(event.pin) && event.value === 1 && event.ms > 7000 && event.ms < 9500)
        && state(events, 9, 10000) && atOnce(events) === 1 && said.length === 1 && said[0].replace(/\s/g, '') === '1,0,0'; },
  mine: change(GREENHOUSE, [['  report(now);\n', ''], ['void loop() {\n', 'bool stopped = false;\nString text = "";\nvoid command(unsigned long now) {\n  while (Serial.available()) {\n    char c = Serial.read();\n    if (c != \'\\n\') { text += c; continue; }\n    text.trim();\n    if (text == "stop") { stopped = true; for (int i = 0; i < BEDS; i++) enterState(i, IDLE, now); }\n    else if (text == "go") stopped = false;\n    else if (text == "status") { for (int i = 0; i < BEDS; i++) { if (i) Serial.print(\',\'); Serial.print(beds[i].cycles); } Serial.println(); }\n    text = "";\n  }\n}\n\nvoid loop() {\n  command(millis());\n'], ['for (int i = 0; i < BEDS; i++) updateBed(i, now);', 'if (!stopped) for (int i = 0; i < BEDS; i++) updateBed(i, now);']]),
  wrong: change(GREENHOUSE, [['  report(now);\n', '']]) },
{ name: 'code lock', hard: true, world: { ms: 32000, digital: press([[2, 500], [3, 1000], [4, 1500], [5, 2000], /* right */ [2, 7000], [2, 7500], [2, 8000], [2, 8500], /* wrong 1 */ [5, 9500], [4, 10000], [3, 10500], [2, 11000], /* wrong 2 */ [3, 12000], [3, 12500], [3, 13000], [3, 13500], /* wrong 3: locked */ [2, 15000], [3, 15500], [4, 16000], [5, 16500], /* ignored */ [2, 25500], [3, 26000], [4, 26500], [5, 27000] /* right again */]) },
  ask: 'Write a complete Arduino sketch for a code lock.\n- Four buttons on pins 2, 3, 4 and 5 connect to GND when pressed (use the internal pull-ups). They stand for the digits 1, 2, 3 and 4. They bounce for about 10 ms, and one press must count once.\n- The code is 1, 2, 3, 4. After every fourth press the entry is checked and starts from the beginning.\n- Right: pin 12 (door) goes HIGH for 3 seconds, then LOW. Buttons are ignored during that time.\n- Wrong: print "wrong" to the serial monitor (9600 baud).\n- After three wrong entries in a row, print "locked" (after the third "wrong"), and ignore all buttons for 10 seconds. The LED on pin 13 is on during that time. After that, everything starts new.\n- A right entry sets the number of wrong entries back to zero.\nDo not print anything else.',
  check: events => { const door = writes(events, 12).filter((event, i, all) => i === 0 ? event.on : event.on !== all[i - 1].on), led = writes(events, 13).filter((event, i, all) => i === 0 ? event.on : event.on !== all[i - 1].on);
    return lines(events).join('|').toLowerCase() === 'wrong|wrong|wrong|locked' && door.length === 4 && door[0].ms >= 2000 && door[0].ms < 2200 && Math.abs(door[1].ms - door[0].ms - 3000) < 60 && door[2].ms >= 27000 && door[2].ms < 27200
        && led.length === 2 && led[0].ms >= 13500 && led[0].ms < 13700 && Math.abs(led[1].ms - led[0].ms - 10000) < 80; },
  mine: `const int CODE[4]={1,2,3,4};int entry[4];int n=0,bad=0;int last[4]={1,1,1,1},st[4]={1,1,1,1};unsigned long t[4]={0,0,0,0};unsigned long openAt=0,lockAt=0;bool open=false,locked=false;
void setup(){for(int i=0;i<4;i++)pinMode(2+i,INPUT_PULLUP);pinMode(12,OUTPUT);pinMode(13,OUTPUT);Serial.begin(9600);}
void loop(){unsigned long now=millis();if(open&&now-openAt>=3000){open=false;digitalWrite(12,LOW);}if(locked&&now-lockAt>=10000){locked=false;bad=0;n=0;digitalWrite(13,LOW);}
for(int i=0;i<4;i++){int r=digitalRead(2+i);if(r!=last[i]){last[i]=r;t[i]=now;}if(now-t[i]>25&&r!=st[i]){st[i]=r;if(r==LOW&&!open&&!locked){entry[n++]=i+1;if(n==4){n=0;bool ok=true;for(int k=0;k<4;k++)if(entry[k]!=CODE[k])ok=false;if(ok){bad=0;open=true;openAt=now;digitalWrite(12,HIGH);}else{bad++;Serial.println("wrong");if(bad>=3){locked=true;lockAt=now;digitalWrite(13,HIGH);Serial.println("locked");}}}}}}}`,
  wrong: 'int n=0;void setup(){for(int i=2;i<6;i++)pinMode(i,INPUT_PULLUP);pinMode(12,OUTPUT);Serial.begin(9600);}void loop(){for(int i=2;i<6;i++)if(digitalRead(i)==LOW){n++;delay(200);if(n%4==0){digitalWrite(12,HIGH);delay(3000);digitalWrite(12,LOW);}}}' },
{ name: 'protocol with checksum', hard: true, world: { ms: 9000, serial: [[300, '<SET,5,200*F>'], [1100, 'noise<SET,5,'], [1500, '10*2D>'], [2400, '<GET,5*1C>'], [3400, '<SET,5,99*00>'], [4400, '<SET,7,1*2A><GET,7*1E>'], [6000, '<PING*18>']] },
  ask: 'Write a complete Arduino sketch that understands this protocol on the serial port (9600 baud).\nA message looks like <NAME,number,number*CS>. It starts with "<" and ends with ">". CS is the checksum as a hexadecimal number (one or two digits, capital or small letters): all characters between "<" and "*" combined with XOR. Everything outside of "<" and ">" is ignored, and a message can arrive in several parts.\n- SET,channel,value stores the value for that channel (0 to 9) and prints "OK".\n- GET,channel prints the stored value (0 if nothing was stored).\n- PING prints "PONG".\n- A wrong checksum prints "CHECKSUM". An unknown name prints "ERROR".\nPrint nothing else, each answer on its own line.',
  check: events => lines(events).join('|') === PROTOCOL.join('|'),
  mine: `char b[64];int n=-1;int v[10]={0};
void setup(){Serial.begin(9600);}
void handle(){b[n]=0;char*s=strchr(b,'*');if(!s){Serial.println("ERROR");return;}int want=strtol(s+1,0,16);*s=0;int cs=0;for(char*p=b;*p;p++)cs^=*p;if(cs!=want){Serial.println("CHECKSUM");return;}char*name=strtok(b,",");char*a=strtok(0,",");char*c=strtok(0,",");if(name&&!strcmp(name,"SET")&&a&&c){v[atoi(a)]=atoi(c);Serial.println("OK");}else if(name&&!strcmp(name,"GET")&&a)Serial.println(v[atoi(a)]);else if(name&&!strcmp(name,"PING"))Serial.println("PONG");else Serial.println("ERROR");}
void loop(){while(Serial.available()){char c=Serial.read();if(c=='<')n=0;else if(n>=0){if(c=='>'){handle();n=-1;}else if(n<63)b[n++]=c;}}}`,
  wrong: 'void setup(){Serial.begin(9600);}void loop(){if(Serial.available()){Serial.readStringUntil(\'>\');Serial.println("OK");}}' }
];

// The checksums are calculated here, so that no mistake can hide in them
const sum = text => [...text].reduce((value, letter) => value ^ letter.charCodeAt(0), 0).toString(16).toUpperCase();
const message = text => `<${text}*${sum(text)}>`;
const PROTOCOL = ['OK', 'OK', '10', 'CHECKSUM', 'OK', '1', 'ERROR', 'PONG'];
const parts = message('SET,5,10');
HARD.find(job => job.name === 'protocol with checksum').world.serial = [[300, message('SET,5,200')], [1100, `noise${parts.slice(0, 7)}`], [1500, parts.slice(7).toLowerCase().replace('set', 'SET')], [2400, message('GET,5')], [3400, `<SET,5,99*${sum('SET,5,98')}>`], [4400, message('SET,7,1') + message('GET,7')], [5600, message('JUMP,1')], [6500, message('PING')]];
