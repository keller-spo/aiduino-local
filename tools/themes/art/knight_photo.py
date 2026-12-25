from photo import *
import os
s=.645; X=502; a=place(load('knight'),s,X,20); a=left_from(a,X,X+390,X,120); a=left_from(a,X-200,X+150,X-262,90)
b=lin(a); k=ramp(-250,1200); b*=(.20+.80*k)[...,None]
f=spot(1190,1130,900)[...,None]; b=b*(np.array([1.18,1.0,.88],np.float32)*(1-f)+np.array([.86,1.,1.10],np.float32)*f)
b=enc(np.clip(b*1.15,0,1)); b=grain(b,.005)
T='/home/claude/src/AI.duino'; save(b,T+'/installer/look/themes/medieval-night/art.webp',86); see(b)
os.makedirs(T+'/tools/themes/src/medieval-night',exist_ok=True)
x0,y0,x1,y1=1030,540,1340,1260; save(b[y0:y1,x0:x1],T+'/tools/themes/src/medieval-night/fire.webp',84); print([round(v,4) for v in (x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)]); cv2.imwrite('/tmp/w/fire.png',(np.clip(b[y0:y1,x0:x1],0,1)*255).astype(np.uint8))
