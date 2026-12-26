1. `gcc -O3 -march=native -ffast-math -fopenmp hall.c -o hall -lm`, then `./hall 2560 1440 10 h.raw` (about 2 minutes on 2 cores): the drawing, shapes and where light falls.
2. `gcc -O3 -march=native -ffast-math brush.c -o brush -lm`: the brush. It lays about 320,000 strokes in six sizes over a rust-brown ground.
3. `python3 go.py` paints the picture and the frame pieces, `python3 gar.py` the garland.
Needs numpy, opencv-python-headless, cairocffi, pillow.
