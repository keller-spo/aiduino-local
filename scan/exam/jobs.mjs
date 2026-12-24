/**
 * Exam for chat models: small jobs like people ask for them. The answer is run on the simulated
 * Arduino, and check() looks at what the pins and the serial port do. mine is a solution that
 * has to pass, wrong one that must not (both are tried by test.mjs).
 */
const writes = (events, pin) => events.filter(event => (event.kind === 'W' || event.kind === 'A') && event.pin === pin).map(event => ({ ms: event.ms, on: event.kind === 'W' ? event.value === 1 : event.value > 0, value: event.value }));
const spans = (events, pin) => { const list = writes(events, pin); return list.slice(1).map((event, i) => ({ on: list[i].on, ms: event.ms - list[i].ms, from: list[i].ms })); };
const lines = events => events.filter(event => event.kind === 'S').map(event => event.text.trim()).filter(Boolean);
const near = (value, wanted, off = 0.12) => Math.abs(value - wanted) <= wanted * off + 3;
const state = (events, pin, ms) => writes(events, pin).filter(event => event.ms <= ms).pop()?.on || false;
const pressed = (pin, times, long = 150) => `if (pin == ${pin}) { unsigned long p[] = {${times.join(',')}}; for (unsigned long t : p) { if (ms >= t && ms < t + 12) return (ms - t) % 4 < 2 ? 0 : 1; if (ms >= t + 12 && ms < t + ${long}) return 0; } } return 1;`;

export const JOBS = [
{ name: 'blink without delay', world: { ms: 6000 },
  ask: 'Write an Arduino sketch that blinks an LED on pin 8: 300 ms on, 700 ms off, again and again. Do not use delay().',
  check: (events, code) => { const list = spans(events, 8); return !/\bdelay\s*\(/.test(code.replace(/\/\/.*/g, '')) && list.length >= 8 && list.slice(1).every(span => near(span.ms, span.on ? 300 : 700)); },
  mine: 'const int LED=8; unsigned long t=0; bool on=false; void setup(){pinMode(LED,OUTPUT);} void loop(){ if(millis()-t>=(on?300UL:700UL)){t=millis();on=!on;digitalWrite(LED,on);} }',
  wrong: 'void setup(){pinMode(8,OUTPUT);} void loop(){digitalWrite(8,HIGH);delay(300);digitalWrite(8,LOW);delay(700);}' },
{ name: 'button toggles a lamp', world: { ms: 5000, digital: pressed(3, [500, 1500, 2600, 4000]) },
  ask: 'A push button connects pin 3 to GND when pressed. Write an Arduino sketch: each press switches the LED on pin 12 on or off (first press: on). Use the internal pull-up resistor. The button bounces for about 15 ms, so one press must count only once.',
  check: events => { const list = writes(events, 12).filter((event, i, all) => i === 0 ? event.on : event.on !== all[i - 1].on); return list.length === 4 && [500, 1500, 2600, 4000].every((ms, i) => list[i].ms >= ms && list[i].ms < ms + 145 && list[i].on === (i % 2 === 0)); },
  mine: 'int last=HIGH,st=HIGH;unsigned long t=0;bool on=false;void setup(){pinMode(3,INPUT_PULLUP);pinMode(12,OUTPUT);}void loop(){int r=digitalRead(3);if(r!=last)t=millis();last=r;if(millis()-t>30&&r!=st){st=r;if(st==LOW){on=!on;digitalWrite(12,on);}}}',
  wrong: 'int last=HIGH;bool on=false;void setup(){pinMode(3,INPUT_PULLUP);pinMode(12,OUTPUT);}void loop(){int r=digitalRead(3);if(r!=last&&r==LOW){on=!on;digitalWrite(12,on);}last=r;}' },
{ name: 'fix what does not compile', world: { ms: 3300, analog: 'return ms < 1500 ? 200 : 700;' },
  ask: 'This sketch does not compile. Fix it, and change nothing else.\n```cpp\nconst int SENSOR = A0;\nconst int LAMP = 9\nint limit = 500;\n\nvoid setup() {\n  Serial.begin(9600);\n  pinmode(LAMP, OUTPUT);\n}\n\nvoid loop() {\n  int value = analogRead(SENSOR);\n  Serial.printn(value);\n  if (value > limit) {\n    digitalWrite(LAMP, HIGH);\n  else {\n    digitalWrite(LAMP, LOW);\n  }\n  delay(500);\n}\n```',
  // "printn" can be print or println
  check: events => { const text = lines(events).join(''); return text.length >= 18 && text.startsWith('200200') && text.endsWith('700700') && !state(events, 9, 1000) && state(events, 9, 3000); },
  mine: 'const int SENSOR=A0;const int LAMP=9;int limit=500;void setup(){Serial.begin(9600);pinMode(LAMP,OUTPUT);}void loop(){int v=analogRead(SENSOR);Serial.println(v);if(v>limit){digitalWrite(LAMP,HIGH);}else{digitalWrite(LAMP,LOW);}delay(500);}',
  wrong: 'void setup(){Serial.begin(9600);}void loop(){Serial.println(200);delay(500);}' },
{ name: 'find the = mistake', world: { ms: 4000, analog: 'return ms < 1000 ? 100 : ms < 2500 ? 650 : 100;' },
  ask: 'The alarm on pin 6 is always on, even when the sensor gives a small value. It should be on only while the mode is 2. Find the mistake and give me the whole corrected sketch.\n```cpp\nint mode = 0;\nvoid setup() {\n  pinMode(6, OUTPUT);\n}\nvoid loop() {\n  int value = analogRead(A0);\n  if (value > 600) mode = 2;\n  else if (value > 300) mode = 1;\n  else mode = 0;\n\n  if (mode = 2) {\n    digitalWrite(6, HIGH);\n  } else {\n    digitalWrite(6, LOW);\n  }\n  delay(10);\n}\n```',
  check: events => !state(events, 6, 900) && state(events, 6, 1500) && state(events, 6, 2400) && !state(events, 6, 2700),
  mine: 'int mode=0;void setup(){pinMode(6,OUTPUT);}void loop(){int v=analogRead(A0);if(v>600)mode=2;else if(v>300)mode=1;else mode=0;if(mode==2)digitalWrite(6,HIGH);else digitalWrite(6,LOW);delay(10);}',
  wrong: 'int mode=0;void setup(){pinMode(6,OUTPUT);}void loop(){if(mode=2)digitalWrite(6,HIGH);delay(10);}' },
{ name: 'two LEDs at once', world: { ms: 5000 },
  ask: 'My sketch blinks two LEDs, but they wait for each other because of delay():\n```cpp\nvoid setup() { pinMode(5, OUTPUT); pinMode(6, OUTPUT); }\nvoid loop() {\n  digitalWrite(5, HIGH); delay(200); digitalWrite(5, LOW); delay(200);\n  digitalWrite(6, HIGH); delay(350); digitalWrite(6, LOW); delay(350);\n}\n```\nRewrite it so that the LED on pin 5 changes every 200 ms and the LED on pin 6 changes every 350 ms, both at the same time.',
  check: events => [[5, 200], [6, 350]].every(([pin, wanted]) => { const list = spans(events, pin); return list.length >= 10 && list.slice(1).every(span => near(span.ms, wanted)); }),
  mine: 'unsigned long a=0,b=0;bool x=0,y=0;void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);}void loop(){unsigned long n=millis();if(n-a>=200){a=n;x=!x;digitalWrite(5,x);}if(n-b>=350){b=n;y=!y;digitalWrite(6,y);}}',
  wrong: 'void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);}void loop(){digitalWrite(5,HIGH);delay(200);digitalWrite(5,LOW);delay(200);digitalWrite(6,HIGH);delay(350);digitalWrite(6,LOW);delay(350);}' },
{ name: 'level display', world: { ms: 4000, analog: 'return ms < 800 ? 100 : ms < 1600 ? 400 : ms < 2400 ? 600 : ms < 3200 ? 900 : 100;' },
  ask: 'A potentiometer is on A0. Write an Arduino sketch that shows its value with three LEDs on pins 2, 3 and 4: from 256 up the first LED is on, from 512 up the first two, from 768 up all three. Below 256 all are off.',
  check: events => [[700, 0], [1500, 1], [2300, 2], [3100, 3], [3900, 0]].every(([ms, count]) => [2, 3, 4].every((pin, i) => state(events, pin, ms) === i < count)),
  mine: 'void setup(){pinMode(2,OUTPUT);pinMode(3,OUTPUT);pinMode(4,OUTPUT);}void loop(){int v=analogRead(A0);digitalWrite(2,v>=256);digitalWrite(3,v>=512);digitalWrite(4,v>=768);delay(10);}',
  wrong: 'void setup(){pinMode(2,OUTPUT);pinMode(3,OUTPUT);pinMode(4,OUTPUT);}void loop(){int v=analogRead(A0);if(v>=256)digitalWrite(2,HIGH);if(v>=512)digitalWrite(3,HIGH);if(v>=768)digitalWrite(4,HIGH);delay(10);}' },
{ name: 'numbers from the serial port', world: { ms: 9000, serial: [[300, '90\n'], [2500, '200\n'], [4700, '15\n'], [6900, '180\n']] },
  ask: 'Write an Arduino sketch that reads whole numbers from the serial monitor (9600 baud, each number ends with a new line). For a number from 0 to 180 it prints "angle: " and the number, for example "angle: 90". For any other number it prints "invalid". It prints nothing else.',
  check: events => lines(events).map(line => line.toLowerCase().replace(/\s+/g, ' ')).join('|') === 'angle: 90|invalid|angle: 15|angle: 180',
  mine: 'void setup(){Serial.begin(9600);}void loop(){if(Serial.available()){String s=Serial.readStringUntil(\'\\n\');s.trim();if(s.length()==0)return;long n=s.toInt();if(n>=0&&n<=180){Serial.print("angle: ");Serial.println(n);}else Serial.println("invalid");}}',
  wrong: 'void setup(){Serial.begin(9600);}void loop(){if(Serial.available()){int n=Serial.read();Serial.print("angle: ");Serial.println(n);}}' },
{ name: 'fan with two limits', world: { ms: 9000, analog: 'float c = ms < 1500 ? 25 : ms < 3000 ? 29 : ms < 4500 ? 32 : ms < 6000 ? 29 : ms < 7500 ? 26 : 29; return (int)((c * 0.01 + 0.5) / 5.0 * 1023.0 + 0.5);' },
  ask: 'A TMP36 temperature sensor is on A1 (5 V Arduino Uno; the sensor gives 500 mV at 0 degrees Celsius and 10 mV more for each degree). Write an Arduino sketch that switches the fan on pin 9 on above 30 degrees, and off again only below 28 degrees. In between it stays as it is.',
  check: events => !state(events, 9, 1400) && !state(events, 9, 2900) && state(events, 9, 4400) && state(events, 9, 5900) && !state(events, 9, 7400) && !state(events, 9, 8900) && state(events, 9, 4400),
  mine: 'bool on=false;void setup(){pinMode(9,OUTPUT);}void loop(){float c=(analogRead(A1)*5.0/1023.0-0.5)*100;if(c>30)on=true;else if(c<28)on=false;digitalWrite(9,on);delay(100);}',
  wrong: 'void setup(){pinMode(9,OUTPUT);}void loop(){float c=(analogRead(A1)*5.0/1023.0-0.5)*100;digitalWrite(9,c>30);delay(100);}' },
{ name: 'count and print', world: { ms: 4000, digital: pressed(7, [400, 1300, 2500], 200) },
  ask: 'A button connects pin 7 to GND when pressed. Write an Arduino sketch that counts the presses and prints the new count (only the number) to the serial monitor at 9600 baud after each press. Use the internal pull-up, and make sure that a bouncing button (about 15 ms) counts once.',
  check: events => lines(events).join('|') === '1|2|3',
  mine: 'int st=HIGH,last=HIGH,n=0;unsigned long t=0;void setup(){pinMode(7,INPUT_PULLUP);Serial.begin(9600);}void loop(){int r=digitalRead(7);if(r!=last){t=millis();last=r;}if(millis()-t>30&&r!=st){st=r;if(r==LOW){n++;Serial.println(n);}}}',
  wrong: 'int n=0;void setup(){pinMode(7,INPUT_PULLUP);Serial.begin(9600);}void loop(){if(digitalRead(7)==LOW){n++;Serial.println(n);delay(5);}}' },
{ name: 'SOS', world: { ms: 9000 },
  ask: 'Write an Arduino sketch that sends SOS in Morse code with the LED on pin 13: three short, three long, three short. Short is 200 ms on, long is 600 ms on, and between them it is 200 ms off (also between the letters). After the whole signal, wait 2 seconds and start again.',
  check: events => { const list = spans(events, 13).filter((span, i, all) => span.on || i > 0 && all[i - 1].on); const on = list.filter(span => span.on).slice(0, 9), off = list.filter(span => !span.on).slice(0, 9);
    return on.length === 9 && on.every((span, i) => near(span.ms, i > 2 && i < 6 ? 600 : 200)) && off.slice(0, 8).every(span => span.ms >= 150 && span.ms <= 650) && off[8]?.ms >= 1800 && off[8].ms <= 2700; },
  mine: 'void f(int t){digitalWrite(13,HIGH);delay(t);digitalWrite(13,LOW);delay(200);}void setup(){pinMode(13,OUTPUT);}void loop(){for(int i=0;i<3;i++)f(200);for(int i=0;i<3;i++)f(600);for(int i=0;i<3;i++)f(200);delay(2000);}',
  wrong: 'void f(int t){digitalWrite(13,HIGH);delay(t);digitalWrite(13,LOW);delay(200);}void setup(){pinMode(13,OUTPUT);}void loop(){for(int i=0;i<3;i++)f(600);for(int i=0;i<3;i++)f(200);for(int i=0;i<3;i++)f(600);delay(2000);}' },
{ name: 'light that switches itself off', world: { ms: 14000, digital: 'if (pin == 2) return (ms > 1000 && ms < 1500) || (ms > 3500 && ms < 3800) || (ms > 11000 && ms < 11200) ? 1 : 0; return 1;' },
  ask: 'A motion sensor on pin 2 gives HIGH while it sees movement. Write an Arduino sketch that switches the light on pin 10 on when something moves, and off again 4 seconds after the last movement. New movement starts the 4 seconds again.',
  check: events => !state(events, 10, 900) && state(events, 10, 1200) && state(events, 10, 5300) && state(events, 10, 7500) && !state(events, 10, 8200) && !state(events, 10, 10900) && state(events, 10, 11300),
  mine: 'unsigned long t=0;bool on=false;void setup(){pinMode(2,INPUT);pinMode(10,OUTPUT);}void loop(){if(digitalRead(2)==HIGH){t=millis();on=true;}if(on&&millis()-t>=4000)on=false;digitalWrite(10,on);}',
  wrong: 'void setup(){pinMode(2,INPUT);pinMode(10,OUTPUT);}void loop(){if(digitalRead(2)==HIGH){digitalWrite(10,HIGH);delay(4000);digitalWrite(10,LOW);}}' },
{ name: 'array gone wrong', world: { ms: 700 },
  ask: 'This should print the largest value and the average of the list, but the results are wrong. Correct it and give me the whole sketch. It must print the same two lines, with the right numbers.\n```cpp\nint values[] = {12, 7, 31, 18, 22};\nint count = sizeof(values);\n\nvoid setup() {\n  Serial.begin(9600);\n  int largest = 0;\n  int sum;\n  for (int i = 0; i <= count; i++) {\n    if (values[i] > largest) values[i] = largest;\n    sum += values[i];\n  }\n  Serial.print("largest: ");\n  Serial.println(largest);\n  Serial.print("average: ");\n  Serial.println(sum / count);\n}\n\nvoid loop() {}\n```',
  check: events => /^largest: 31\|average: 18(\.0+)?$/.test(lines(events).join('|')),
  mine: 'int v[]={12,7,31,18,22};int c=sizeof(v)/sizeof(v[0]);void setup(){Serial.begin(9600);int l=v[0],s=0;for(int i=0;i<c;i++){if(v[i]>l)l=v[i];s+=v[i];}Serial.print("largest: ");Serial.println(l);Serial.print("average: ");Serial.println(s/c);}void loop(){}',
  wrong: 'int v[]={12,7,31,18,22};int c=sizeof(v)/sizeof(v[0]);void setup(){Serial.begin(9600);int l=0,s=0;for(int i=0;i<c;i++){if(v[i]>l)v[i]=l;s+=v[i];}Serial.print("largest: ");Serial.println(l);Serial.print("average: ");Serial.println(s/c);}void loop(){}' }
];
