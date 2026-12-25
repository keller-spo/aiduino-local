import sys; sys.path.insert(0,'/home/claude/art')
from painted import *
e=np.load('/tmp/w/sat.npy'); p=paint(e,tones=14,hard=.12,ink=0,brush=16,keep=.55,kuwahara=4,relief=.35,detail=1.,bristle=.35)
o=np.clip(grain(e*.62+p*.38,.004),0,1); save(o,'/home/claude/src/AI.duino/installer/look/themes/long-range/art.webp',88)
