1. `gcc -O3 -march=native -ffast-math -fopenmp hall.c -o hall -lm`, then `./hall 2560 1440 10 h.raw` (about 2 minutes on 2 cores): the drawing, shapes and where light falls.
2. `gcc -O3 -march=native -ffast-math brush.c -o brush -lm`: the brush. It lays about 800,000 strokes in seven sizes over a rust-brown ground, at 5120 x 2880, then the picture is scaled down.
3. `python3 go.py` paints the picture and the frame pieces (about 3 minutes, 4 GB of memory), `python3 gar.py` the garland.
Needs numpy, opencv-python-headless, cairocffi, pillow.
