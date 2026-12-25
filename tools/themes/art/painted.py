# Photo -> painting. grade() gives every theme its own colours, paint() lays the strokes.
from photo import *
import subprocess,os
def paint(a,**k):
    h,w=a.shape[:2]; np.clip(a,0,1).astype(np.float32)[...,::-1].tofile('/tmp/w/pi.raw'); subprocess.run(['/home/claude/art/paint','/tmp/w/pi.raw','/tmp/w/po.raw',str(w),str(h)]+[f'{x}={y}' for x,y in k.items()],check=True); return np.fromfile('/tmp/w/po.raw',np.float32).reshape(h,w,3)[...,::-1].copy()
def hexs(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (4,2,0)],np.float32)
def grade(a,stops,mix=.6,sat=1.):
    "tones run through the colours of the theme; mix = how much of the own colour of the photo goes away"
    L=(a@np.array([.14,.56,.30],np.float32)).clip(0,1); xs=[s[0] for s in stops]; cs=np.array([hexs(s[1]) for s in stops]); m=np.stack([np.interp(L,xs,cs[:,i]) for i in range(3)],-1).astype(np.float32); g=L[...,None]; o=np.maximum(g+(a-g)*sat,0); return o*(1-mix)+m*mix

def real(p,a,k=.45,s=2.2,where=None):
    "gives the painting back the finest details of the photo: threads, rings, scratches"
    d=a-cv2.GaussianBlur(a,(0,0),s); d=np.clip(d,-.16,.16)*k; return np.clip(p+(d if where is None else d*where[...,None]),0,1)
