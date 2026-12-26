import sys; sys.path.insert(0,'/home/claude/art/rose3d'); sys.path.insert(0,'/home/claude/art')
import clean; from sunset_tools import *
F='/home/claude/art/polar3d/full.raw'; a=np.fromfile(F,np.float32).reshape(H,W,14); gl=a[...,13]>.5; skyp=(a[...,3]>.02); m=np.clip(a[...,3],0,1); c,_,_=clean.run(F,W,H)
raw=a[...,:3]; wat=gl&~skyp; lg=np.log1p(raw*9); lg=cv2.bilateralFilter(lg.astype(np.float32),7,.16,2.0); soft=np.expm1(lg)/9; o=np.where(gl[...,None],np.where(wat[...,None],soft,raw),c); o=o[...,::-1].astype(np.float32)
# stars, only where the sky is dark
r=np.random.default_rng(4); st=np.zeros((H,W),np.float32); L=o.sum(2)
for _ in range(2600):
    x,y=r.integers(4,W-4),r.integers(4,680)
    if m[y,x]>.99 and L[y,x]<.55*r.random(): st[y,x]+=.05*r.random()**-.62*(1 if x>950 else .35)
st=np.minimum(st,1.6); o+=((cv2.GaussianBlur(st,(0,0),.62)*2.0+cv2.GaussianBlur(st,(0,0),2.2)*1.1)*m)[...,None]*np.array([1.05,1,.92],np.float32)
# snow glitters a little
al=a[...,6:9].mean(2); g=(r.random((H,W))>.9985)&(al>.7)&(a[...,12]<60)&~gl; gs=cv2.GaussianBlur(g.astype(np.float32),(0,0),.6)*.8; o+=(gs*L*.8)[...,None]
def grade(o):
    kx=sm(1360,820,X)
    b=sum(cv2.resize(cv2.GaussianBlur(np.minimum(cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA),4),(0,0),s/4),(W,H),interpolation=cv2.INTER_CUBIC)*k for s,k in ((7,.05),(30,.06),(110,.07))); o=np.maximum(o*.95+b,0)*1.48
    e=np.clip(o*(2.51*o+.03)/(o*(2.43*o+.59)+.14),0,1)**(1/2.2); l=lum(e.astype(np.float32))[...,None]; e=np.clip(l+(e-l)*1.06,0,1).astype(np.float32); cv2.imwrite('/tmp/w/z.png',(cv2.resize(e,(1600,900),interpolation=cv2.INTER_AREA)*255).astype(np.uint8))
    # under the code: the same picture with all its shapes and colours, only its light range is squeezed
    q=cv2.bilateralFilter(e,9,.10,5); ql=lum(q); LO,HI=.060,.262; t_=LO+(HI-LO)*np.clip(ql/.80,0,1)**.72; q=q*(t_/(ql+.02))[...,None]; ql=lum(q.astype(np.float32))[...,None]; q=np.clip(ql+(q-ql)*1.62+np.array([.020,.006,.004],np.float32),0,1); e=(e*(1-kx[...,None])+q*kx[...,None]).astype(np.float32)
    return e
def oil(e,n): p=paint(e,tones=16,hard=.06,ink=0,brush=12,keep=.65,kuwahara=3,relief=.25,detail=1.,bristle=.25); return np.clip(grain(e*.78+p*.22,n),0,1)
e=grade(o)
if 'save' in sys.argv:
    from PIL import Image
    T='/home/claude/src/AI.duino'; S=T+'/tools/themes/src/polar-night/'; f=oil(e,.004); save(f,T+'/installer/look/themes/polar-night/art.webp',88)
    # For the movement: the picture with 'here is sky, or sky in the water' as its transparency, and the sky and lake alone with 'here is water' as its transparency
    u8=lambda v:(np.clip(v,0,1)*255+.5).astype(np.uint8); mk=np.load('/home/claude/art/polar3d/skymask.npy'); Image.fromarray(np.dstack([u8(f)[...,::-1],u8(mk)])).save(S+'scene.webp',quality=84,method=6,exact=True)
    pr=np.fromfile('/home/claude/art/polar3d/plate.raw',np.float32).reshape(H,W,14)[...,:3][...,::-1].copy(); pr[690:]=np.expm1(cv2.bilateralFilter(np.log1p(pr[690:]*9).astype(np.float32),7,.16,2.0))/9; pf=oil(grade(pr.astype(np.float32)),0)
    small=lambda v:cv2.resize(np.ascontiguousarray(v),(1600,900),interpolation=cv2.INTER_AREA); im=Image.fromarray(np.dstack([small(u8(pf)[...,::-1]),small(u8(cv2.GaussianBlur(wat.astype(np.float32),(0,0),3)))])); im.save(S+'light.webp',quality=86,method=6,exact=True)
