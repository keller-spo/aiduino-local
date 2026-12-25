from themes_a import *
t=Th('medieval-night')
t.r((" * Era and references: a knight alone at his fire in the woods, 1340. The painters of chivalry, dark museums with one lamp on the armour."," * Era and references: a knight on a hill who looks back at his castle in the last sun. Posters with two colours, the painters of chivalry."),
(" * Frame: one sheet of black steel. Every opening has a rolled edge of brass, held by rivets. The fire shines on it."," * Frame: one sheet of black steel. Every opening has a rolled edge of brass, held by rivets. The sun shines on it, deep red."),
(" * Movement: slow. Fire, embers, steel that gets hot and cools down."," * Movement: wind. The torn cloth, sparks, steel that gets hot and cools down."),
(" *                              1. The campfire in the photo really burns, and embers go up when you type."," *                              1. The torn cloth moves in the wind, and more so while the board is busy.") if " *                              1. The campfire" in t.s else (" * Nobody else would think of:  1. The campfire in the photo really burns, and embers go up when you type."," * Nobody else would think of:  1. The torn cloth moves in the wind, right behind your code."),
(" *                              3. The fire falls together when the code does not compile, and comes back."," *                              3. Helmets of those who are gone stand in the sky, red in red."),
(" * Photo: \"Knight in armor by a campfire\" from Unsplash, see CREDITS.md."," * Photos: the knight, the castle and the helmets are from Unsplash, see CREDITS.md. Put together and painted over: own work."),
("words: 'knight armour campfire forest sword steel dark fantasy gothic middle ages photo', mood: 'One knight, one fire, a long night'","words: 'knight armour castle sunset red sword steel dark fantasy gothic middle ages painting', mood: 'One last look at the castle'"),
("ground: '#1a0e0a'","ground: '#1c0404'"),
("text: '#efe3d2', dim: '#b8a690', lines: '#8d7a66', line: '#3a2c22', editor: '#120b08', frame: '#120f0d', panel: '#110d0b', raised: '#5a1815', popup: '#130e0b', input: '#0b0807', terminal: '#0d0908'","text: '#f8ece0', dim: '#cfae9c', lines: '#b08572', line: '#4a1a14', editor: '#1c0504', frame: '#120b0a', panel: '#120808', raised: '#6a120d', popup: '#140807', input: '#0b0504', terminal: '#0e0606'"),
("syntax: { text: '#efe3d2', comment: '#a58d72', keyword: '#f08a70', type: '#a9c0d6', call: '#f2c878', string: '#b9cf95', number: '#ff9f5c', macro: '#d2a8c8', name: '#fbf2e4', mark: '#b8a690' }","syntax: { text: '#f8ece0', comment: '#d09a86', keyword: '#ff9a7c', type: '#b8d0e6', call: '#ffd48a', string: '#d6dfa0', number: '#ffb46a', macro: '#e6b8dc', name: '#fff6ea', mark: '#d8b8a8' }"),
("#5a1815 !important; }\n=== buttons.css","#7a140e !important; }\n=== buttons.css"),
("background: #0c0807 !important; } #ai-art > .ai-picture","background: #1c0404 !important; } #ai-art > .ai-picture"),
("tools.photo({ y: .47 })","tools.photo({ y: .40 })"),
("vec2 fire = m.xy + m.zw * vec2(.46, .82); float warm = exp(-length((p - fire) * vec2(1., 1.25)) / 520.);","vec2 fire = m.xy + m.zw * vec2(.50, .36); float warm = exp(-length((p - fire) * vec2(1., 1.05)) / 620.);"),
("c += vec3(.30, .115, .030) * warm * (.35 + .8 * fine);","c += vec3(.46, .040, .016) * warm * (.30 + .9 * fine);"),
("+ vec3(.85, .36, .10) * glow * .42;","+ vec3(1., .20, .06) * glow * .55;"),
("radial-gradient(130% 60% at 100% 100%, #3a170c80, transparent 70%), #110d0b","radial-gradient(150% 70% at 100% 40%, #5a0c0880, transparent 75%), #120808"),
("radial-gradient(60% 160% at 62% 0, #3a170c60, transparent 75%), #0d0908","radial-gradient(70% 170% at 60% 0, #4a0c0870, transparent 78%), #0e0606"),
("#ai-me-glow { position: absolute; left: 26%; top: 28%; width: 40%; height: 78%; background: radial-gradient(closest-side, #ff8a3066, #ff6a1826 45%, transparent); mix-blend-mode: screen; }","#ai-me-glow { position: absolute; left: 23%; top: -5%; width: 50%; height: 88%; background: radial-gradient(closest-side, #ff6a2040, #ff2a101c 60%, transparent); mix-blend-mode: screen; }"))
a=t.s.index("        // The flames of the photo:"); b=t.s.index("        // Embers that go up from it"); t.s=t.s[:a]+t.s[b:]
t.r(("sparks.push({ x: .452 + Math.random() * .03, y: .77 - Math.random() * .1, vx: (Math.random() - .35) * .012, vy: -.05 - Math.random() * .07, life: 1, fade: .16 + Math.random() * .22,","sparks.push({ x: .50 + Math.random() * .52, y: .45 + Math.random() * .4, vx: -.030 - Math.random() * .035, vy: -.014 - Math.random() * .028, life: 1, fade: .10 + Math.random() * .12,"))
t.save()
