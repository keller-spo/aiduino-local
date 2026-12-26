from photos3 import *
def quiet_low(a,x0,x1): pass
def brass():
    s=.72; X=W-int(3200*s); Y0=-60; a=place(load('gold-gears'),s,X,Y0); even=a.copy(); b=lin(a); k=ramp(760,1640)[...,None]; g=b.mean(2,keepdims=True); b=b*(.008+.992*k**1.35); b=b*.92
    cold=np.array([1.15,1.0,.92],np.float32); b=b*(cold*(1-k)+k)
    # the light of a lamp from the right side
    l=spot(2050,560,1250)[...,None]; b=b*(.50+.62*l); e=enc(b); out(grain(e,.004),'brass-works')
    # the big ratchet wheel, whole, on a picture of its own: left as it is, right only its light (blurred along the circle)
    cx,cy=2178,934; R=612; full=even; n=1440; p=cv2.warpPolar(full,(R,n),(float(cx),float(cy)),R,cv2.WARP_POLAR_LINEAR).astype(np.float32); ok=cv2.warpPolar(np.full((H,W),255,np.uint8),(R,n),(float(cx),float(cy)),R,cv2.WARP_POLAR_LINEAR)>250
    # what the photo cuts off comes from the mirrored side of the wheel (left and right swapped)
    m=np.roll(p[::-1],n//2+1,0); p=np.where(ok[...,None],p,m)
    q=np.concatenate([p[-200:],p,p[:200]]); S=cv2.GaussianBlur(q,(0,0),sigmaX=3,sigmaY=30)[200:-200]; D=1000
    f=lambda z: cv2.warpPolar(z,(D,D),(D/2,D/2),D/2,cv2.WARP_POLAR_LINEAR|cv2.WARP_INVERSE_MAP)
    o=np.concatenate([f(p),f(S)],1); o=cv2.resize(o,(1600,800),interpolation=cv2.INTER_AREA); F=T+'/tools/themes/src/brass-works/wheel.webp'; os.makedirs(os.path.dirname(F),exist_ok=True); cv2.imwrite(F,np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]); cv2.imwrite('/tmp/w/wheel.png',cv2.resize(np.clip(o,0,255).astype(np.uint8),(1000,500))); print('wheel',os.path.getsize(F)//1024,'x %.4f y %.4f w %.4f h %.4f'%((cx-R)/W,(cy-R)/H,2*R/W,2*R/H))
def neon():
    s=.60; X=W-int(3200*s); a=place(load('monster'),s,X,-250); a=left_from(a,X,X+560,X,150); a=left_from(a,X-300,X+200,X-430,120); b=lin(a); g=b.mean(2,keepdims=True); b=np.maximum(g+(b-g)*1.15,0); k=ramp(760,1560)[...,None]; bl=cv2.GaussianBlur(b,(0,0),5); j=ramp(900,1250)[...,None]; b=b*j+bl*(1-j); b*=(.055+1.02*k); b=b*1.45; out(grain(enc(b),.005),'neon-undercity')
def wave():
    a=cv2.imread('/home/claude/photos/src/great-wave-met-DP130155.jpg'); h,w=a.shape[:2]; a=a[14:h-14,14:w-14]; h,w=a.shape[:2]
    # like on the block, the picture is mirrored. The letters of the title stay readable.
    x0,x1,y0,y1=[int(v*w/1500) for v in (18,142,58,335)]; m=a[:,::-1].copy(); u0,u1=w-x1,w-x0; t=a[y0:y1,x0:x1].astype(np.float32); q=m[y0:y1,u0:u1].astype(np.float32); bl=lambda z: cv2.GaussianBlur(cv2.morphologyEx(z.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((41,41),np.uint8)).astype(np.float32),(0,0),40); t=np.clip(t*bl(q)/bl(t),0,255); e=np.zeros(t.shape[:2],np.float32); e[16:-16,16:-16]=1; e=cv2.GaussianBlur(e,(0,0),7)[...,None]; m[y0:y1,u0:u1]=(q*(1-e)+t*e).astype(np.uint8); a=m
    s=.70; a=place(a,s,W-int(w*s),-46); f=a.astype(np.float32)/255; paper=np.array([212,235,244],np.float32)/255
    f=np.clip(f*1.03+.0,0,1); gray=cv2.GaussianBlur(f,(0,0),.8).min(2); dark=np.clip(1-gray/.90,0,1)[...,None]; line=paper*(1-dark*np.array([.10,.155,.20],np.float32))
    k=ramp(780,1420)[...,None]; o=line*(1-k)+f*k; out(o,'woodblock',{'sea':(1000,60,2560,1440,.72)},q=84)
def meadow():
    a=place(load('hills'),.80,0,250); b=lin(a); g=b.mean(2,keepdims=True); b=np.maximum(g+(b-g)*1.06,0)
    c=np.rot90(load('cloudbank'),-1).copy(); s=.80; c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); ch,cw=c.shape[:2]; L=np.zeros((H,W,3),np.uint8); L[:]=c[ch//2,20]; y0=(ch-H)//2; X=1290-cw+430; print(cw,ch); sx=max(0,-X); w=min(cw-sx,W); L[:,max(X,0):max(X,0)+w]=c[y0:y0+H,sx:sx+w]
    r=L[...,2].astype(np.float32)/255; al=np.clip((r-.30)/.40,0,1); al[:,min(W,max(X,0)+w):]=0; al=al*al*(3-2*al); Y=np.mgrid[0:H,0:W][0]
    cl=lin(L); lum=cl.mean(2,keepdims=True); lum=np.clip(.70+.44*(lum-.42)/.42,.52,1.0); lum=cv2.GaussianBlur(lum,(0,0),1.4)[...,None]; t=np.clip((1-lum)/.45,0,1); cl=lum*(np.array([1.0,.99,.985],np.float32)*(1-t)+np.array([1.07,1.0,.93],np.float32)*t)
    XX=np.mgrid[0:H,0:W][1]; n=cv2.resize(np.random.default_rng(5).random((9,16)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
    low=np.clip((Y-1010)/190,0,1); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),1.1); fog=np.clip(1.25-(XX-250)/(900+500*(n-.5)),0,1)*np.clip((Y-900)/170,0,1)*np.clip(1-(Y-1330-120*(n-.5))/170,0,1); fog=fog*fog*(3-2*fog); al=np.maximum(al*(1-low),fog*.95)[...,None]; cl=cl*(1-low[...,None])+np.array([.96,.95,.93],np.float32)*low[...,None]
    o=b*(1-al)+cl*al; out(enc(o),'meadow',q=88)
def rose():
    s=.80; a=place(load('glasslight'),s,0,-980); b=lin(a); k=ramp(900,1330)[...,None]; b=b*(.060+.925*k); b=b/(1+.16*b); out(grain(enc(b),.004),'rose-window',{'light':(0,200,1080,1300,.45)})
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
