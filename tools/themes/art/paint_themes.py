# All photo themes as paintings: compose (photo) -> light and colours of the theme -> paint -> theme files
from painted import *
from photos3 import out,T
import sys,photos3,photos4,photos5
ART=lambda t:cv2.imread(f'/home/claude/photos/comp/{t}.png').astype(np.float32)/255
def rings(cx,cy,r,n,w=W,h=H,wob=.05,seed=3):
    "a glow in steps, like somebody painted it with few colours; the edge of every step wobbles"
    Y,X=np.mgrid[0:h,0:w].astype(np.float32); rng=np.random.default_rng(seed); nz=cv2.resize(rng.random((18,32)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)-.5; d=np.hypot(X-cx,(Y-cy)*1.06)/r*(1+wob*6*nz); q=np.clip(1-d,0,1)*n; k=np.floor(q); e=q-k; return (k+np.clip(e*14,0,1))/(n+1)
def knight():
    subprocess.run(['python3','/home/claude/art/sunset_knight.py'],check=True); a=cv2.imread('/tmp/w/raw-sunset.png').astype(np.float32)/255; p=paint(a,tones=9,hard=.55,ink=.85,inkw=1.7,brush=30,kuwahara=6,keep=.42,relief=.8,detail=.8); Y,X=np.mgrid[0:H,0:W].astype(np.float32); fig=np.clip((X-1380)/60,0,1)*np.clip((1230-Y)/60,0,1); p=real(p,a,1.15,2.6,fig); c=np.exp(-(((X-1160)/210)**4+((Y-850)/110)**4))[...,None]*.72; p=p*(1-c)+a*c; p=grain(p,.004); out(p,'medieval-night',{},86); return p
if __name__=='__main__':
    for n in sys.argv[1:]: p=np.clip(globals()[n](),0,1); cv2.imwrite('/tmp/w/z.png',(cv2.resize(p,(1600,900),interpolation=3)*255).astype(np.uint8)); cv2.imwrite(f'/tmp/w/full-{n}.png',(p*255).astype(np.uint8))
