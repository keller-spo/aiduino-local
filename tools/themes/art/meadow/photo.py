# Tools to put photos together: bigger canvas, dark side for the code, grade, grain
import cv2,numpy as np
W,H=2560,1440
def lin(a): a=a.astype(np.float32)/255; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32)
def enc(a): a=np.clip(a,0,1); return np.where(a<=.0031308,12.92*a,1.055*np.power(np.maximum(a,1e-9),1/2.4)-.055).astype(np.float32)
def load(n): return cv2.imread(f'/home/claude/photos/src/{n}.jpg')
def place(a,s,x,y,w=W,h=H,soft=26):
    "scale by s, left top at x,y; what is missing is a mirrored, softened continuation"
    a=cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC); M=np.float32([[1,0,x],[0,1,y]]); o=cv2.warpAffine(a,M,(w,h),borderMode=cv2.BORDER_REFLECT_101)
    m=np.zeros(a.shape[:2],np.uint8); m[:]=255; m=cv2.warpAffine(m,M,(w,h)); 
    if m.min()==0:
        d=cv2.distanceTransform((m==0).astype(np.uint8),cv2.DIST_L2,5)
        for q in (1,2,3): b=cv2.GaussianBlur(cv2.resize(o,(w//4,h//4),interpolation=cv2.INTER_AREA),(0,0),soft*q*q/8); b=cv2.resize(b,(w,h)); k=np.clip(d/(140*q)-(q-1)*.7,0,1)[...,None]; o=(o*(1-k)+b*k).astype(np.uint8)
    return o
def ramp(x0,x1,w=W,h=H): x=np.clip((np.arange(w,dtype=np.float32)-x0)/(x1-x0),0,1); return np.repeat((x*x*(3-2*x))[None],h,0)
def spot(cx,cy,r,p=1.,w=W,h=H,ex=1.): Y,X=np.mgrid[0:h,0:w].astype(np.float32); d=np.hypot((X-cx)/ex,Y-cy)/r; return np.exp(-(d**2)*p)
def grain(a,k=.006,seed=1): n=np.random.default_rng(seed).normal(0,k,a.shape[:2]).astype(np.float32); return a+cv2.GaussianBlur(n,(0,0),.7)[...,None]*1.6
def save(a,f,q=88): cv2.imwrite(f,(np.clip(a,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def see(a,f='/tmp/w/p.png',s=.5): cv2.imwrite(f,(np.clip(cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),0,1)*255).astype(np.uint8))

def left_from(a,x0,x1,to,over=120):
    "continue a photo to the left with another piece of itself: columns x0..x1 end at column `to`, blended over the last `over` points"
    w=min(x1-x0,to+over); p=a[:,x1-w:x1].copy(); q=a.copy(); l=to+over-w; k=np.clip((np.arange(w)[None,:,None]-(w-over))/over,0,1).astype(np.float32); q[:,l:l+w]=(p*(1-k)+a[:,l:l+w]*k).astype(np.uint8)
    if l>0: q[:,:l]=q[:,l:l+1]
    return q
