import numpy as np,cv2,sys
def load(f,w,h): return np.fromfile(f,np.float32).reshape(h,w,3)[...,::-1].copy()   # BGR
def bloom(a,th=.9,s=(6,18,60),k=(.35,.28,.22)):
    b=np.maximum(a-th,0); o=a.copy(); h,w=a.shape[:2]
    for q,g in zip(s,k):
        d=4 if q>10 else 2; c=cv2.GaussianBlur(cv2.resize(b,(w//d,h//d),interpolation=cv2.INTER_AREA),(0,0),q/d*w/2560); o+=g*cv2.resize(c,(w,h),interpolation=cv2.INTER_LINEAR)
    return o
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def grain(a,k=.012,seed=1):
    r=np.random.default_rng(seed); n=r.normal(0,k,a.shape[:2]).astype(np.float32); return a+cv2.GaussianBlur(n,(0,0),.7)[...,None]*1.6
def star(a,x,y,r,col,k=1.):       # a lens star, additive
    h,w=a.shape[:2]; Y,X=np.mgrid[max(0,int(y-r*1.2)):min(h,int(y+r*1.2)),max(0,int(x-r*1.2)):min(w,int(x+r*1.2))].astype(np.float32); dx=np.abs(X-x)/r; dy=np.abs(Y-y)/r
    s=np.exp(-dx*4)*np.exp(-dy*60)+np.exp(-dy*4)*np.exp(-dx*60)+.6*np.exp(-(dx*dx+dy*dy)*120)+.05*np.exp(-(dx*dx+dy*dy)*9); s*=np.clip(1.15-np.sqrt(dx*dx+dy*dy),0,1)
    a[Y[0,0].astype(int):Y[-1,0].astype(int)+1,X[0,0].astype(int):X[0,-1].astype(int)+1]+=k*s[...,None]*np.array(col,np.float32)
def save(a,f,q=90): cv2.imwrite(f,(np.clip(a,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q] if f.endswith('webp') else [])
