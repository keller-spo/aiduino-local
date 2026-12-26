"""4x with Real-ESRGAN. Grain is softened first (it would turn into worms) and put back later over the whole window."""
import sys,time; sys.path.insert(0,'/home/claude/mn2/source'); from tools import *
a=cv2.imread('/home/claude/cd/w/src.png'); t=time.time(); d=cv2.fastNlMeansDenoisingColored(a,None,3.5,5,5,15); b=esr(d[...,::-1].copy()); cv2.imwrite('/home/claude/cd/w/big.png',b[...,::-1]); print(b.shape,round(time.time()-t))
