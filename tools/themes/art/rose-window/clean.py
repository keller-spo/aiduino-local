# clean-up: light and colour are taken apart, the light is smoothed only where the surface goes on, then both are put together again
import numpy as np,cv2,sys
def load(f,w,h): return np.fromfile(f,np.float32).reshape(h,w,14)
def run(f,w,h,F=None,W=None,H=None,it=5):
    a=load(f,w,h); A=np.maximum(a[...,6:9],.012); gl=a[...,13]; L=a[...,:3]/A; N=a[...,9:12]; D=a[...,12]
    for s in range(1):   # single bright points
        m=cv2.medianBlur(L.astype(np.float32),5); lu=L.sum(2); lm=m.sum(2); bad=(lu>lm*3+.05)&(gl<.02); L=np.where(bad[...,None],m,L)
    k=np.array([1,4,6,4,1])/16.
    L0=np.log1p(L*4)
    for i in range(it):
        st=2**i; acc=np.zeros_like(L0); ws=np.zeros((h,w,1),np.float32); sg=.55*.62**i
        for y in range(-2,3):
            for x in range(-2,3):
                M=np.float32([[1,0,x*st],[0,1,y*st]]); sh=lambda q:cv2.warpAffine(q,M,(w,h),borderMode=cv2.BORDER_REPLICATE)
                l=sh(L0); n=sh(N); d=sh(D); g=sh(gl); wt=k[y+2]*k[x+2]*np.exp(-np.maximum(0,1-(n*N).sum(2))*9-np.abs(d-D)/(.05*D+.10*st*.3+.05)-np.abs(g-gl)*30-((l-L0)**2).sum(2)/(sg*sg*3+1e-4)); acc+=l*wt[...,None]; ws+=wt[...,None]
        L0=(acc/ws).astype(np.float32)
    L=np.expm1(L0)/4; air=cv2.GaussianBlur(a[...,3:6],(0,0),w/640*1.5)
    if F is None: return L*A,air,gl
    b=load(F,W,H); up=lambda q:cv2.resize(q,(W,H),interpolation=cv2.INTER_CUBIC); g=b[...,13:]; Lb=up(L); 
    # at edges take the light of the neighbour that fits
    dl,nl=up(D),up(N); ok=np.exp(-np.abs(dl-b[...,12])/(.03*b[...,12]+.1)-np.maximum(0,1-(nl*b[...,9:12]).sum(2))*4)*(1-np.abs(up(gl)-b[...,13])); ok=np.clip(ok,.02,1)[...,None]; num=cv2.GaussianBlur(Lb*ok,(0,0),3); den=cv2.GaussianBlur(ok[...,0],(0,0),3)[...,None]; Lb=Lb*ok+(1-ok)*num/den
    return np.maximum(Lb,0)*b[...,6:9]*(1-g)+b[...,:3]*1.,up(air),b[...,13]
def show(c): c=c*1.3; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return np.clip(c,0,1)**(1/2.2)
if __name__=='__main__':
    c,air,_=run(sys.argv[1],int(sys.argv[2]),int(sys.argv[3])); o=(show(c+air*(float(sys.argv[4]) if len(sys.argv)>4 else .035))*255)[...,::-1].astype(np.uint8); cv2.imwrite('/tmp/w/z.png',cv2.resize(o,(1600,900),interpolation=cv2.INTER_CUBIC))
