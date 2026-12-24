# Which model is the smartest for your PC?

Two parts, both run on the free machines of GitHub, so no PC has to do it.

**Scan** (`scan.mjs`): looks at every model with .gguf files on Hugging Face, puts packed versions of the same model together, throws out what is certainly no use, and estimates the rest from public test scores, size, age, what a model was made from, and how many people use it. The result is on the branch `exam-list`.

**Exam** (`exam/`): the promising ones have to show what they can do.

- Suggestion models fill gaps in sketches (`gaps.mjs`).
- Chat models do small jobs (`jobs.mjs`) and hard ones with long sketches (`hard.mjs`).

Nobody judges the answers. The code is built and run on a simulated Arduino (`Arduino.h`, `bench.mjs`), and has to do the right thing with its pins and the serial port. `node --test scan/exam/test.mjs` checks that right solutions pass and wrong ones do not.

The sketches and jobs were written for this exam, so no model knows them by heart. This repository is public, so they have to change from time to time.

Both are started by hand: Actions, "Scan and exam". A full run takes a night. The result is on the branch `exam-result`. Setup and the extension read `ranking.json` on the main branch, so a new ranking only counts after somebody has looked at it and copied it there.
