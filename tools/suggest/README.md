# How the suggestion list learned its order

`habits.json` in the extension holds counts, no code: how often a name stands at the second place of `pinMode(`, what follows `lcd.setCursor(`, and so on. They come from the example sketches of the projects in `projects.txt`. No AI model is involved, neither here nor in the IDE.

```
mkdir work && cd work
while read p; do git clone --depth 1 https://github.com/$p repos/${p/\//_}; done < ../projects.txt
node ../cases.mjs                      # three of four projects to learn, the others to test
node ../train.mjs all.json             # a few minutes
node ../slim.mjs all.json habits.json 1 16 0.01
node ../compare.mjs habits.json        # how often is the right name on top?
node ../bench.mjs                      # the order before
CLANGD=... node ../clangd.mjs 12       # the engine of Arduino IDE alone
```

The test only uses projects that were not used for learning.
