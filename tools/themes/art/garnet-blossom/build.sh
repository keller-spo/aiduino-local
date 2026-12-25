#!/bin/sh
# needs python3 with torch, numpy, opencv-python, pillow, cairocffi (and playwright + Chrome for the screenshots)
# model: https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth -> put it in work/
set -e; cd "$(dirname "$0")"; mkdir -p ../work ../out/ui; cp original.png ../work/orig.png
[ -f ../work/up4.png ] || python3 upscale.py ../work/orig.png ../work/up4.png ../work/RealESRGAN_x4plus.pth 23
python3 art.py; python3 cut.py; python3 parts.py; python3 brass.py; python3 spill.py; python3 contrast.py theme.json; python3 build_preview.py; python3 shot.py all
