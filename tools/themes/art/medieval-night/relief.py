"""Relief renderer for the interface: a height map plus materials, lit by the sunset of the picture itself. Everything at 2x."""
import numpy as np, cv2, cairocffi as C, math
S=2; pi=math.pi
sm=lambda p,q,x:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1)); G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s) if s>0 else a
_e=cv2.imread('/home/claude/mn2/w/painted.png')[185:1100,900:2560,::-1].astype(np.float32)/255; _e=cv2.GaussianBlur(cv2.resize(_e,(256,256),interpolation=cv2.INTER_AREA),(0,0),5)**2.2
def mask(w,h,draw,s=S):
    "draw(ctx) in css pixels -> 0..1 mask"
    sf=C.ImageSurface(C.FORMAT_A8,int(w*s),int(h*s)); c=C.Context(sf); c.scale(s,s); c.set_source_rgba(1,1,1,1); c.set_line_cap(C.LINE_CAP_ROUND); c.set_line_join(C.LINE_JOIN_ROUND); draw(c); sf.flush(); st=sf.get_stride(); return (np.frombuffer(bytes(sf.get_data()),np.uint8).reshape(int(h*s),st)[:,:int(w*s)]/255.).astype(np.float32)
def dist(m): "css px from the border inwards"; return np.maximum(0,cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)-.5+(m*(m<1)))/S
def bevel(m,w,h,shape='round'):
    t=np.clip(dist(m)/w,0,1); return h*(np.sqrt(np.clip(1-(1-t)**2,0,1)) if shape=='round' else t if shape=='flat' else sm(0,1,t))
def noise(H,W,s,seed,o=4):
    r=np.random.default_rng(seed); a=np.zeros((H,W),np.float32)
    for k in range(o): q=max(1.,s*S/2**k); a+=cv2.resize(r.random((int(H/q)+3,int(W/q)+3)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.5**k
    a-=a.mean(); return a/(a.std()+1e-6)
MAT=dict(steel=((.085,.078,.082),.30,1.),brass=((.86,.52,.19),.22,1.),iron=((.06,.055,.058),.45,1.),enamel=((.105,.007,.007),.16,.0),wax=((.20,.010,.009),.30,.0),leather=((.050,.014,.011),.62,.0),blade=((.46,.43,.43),.20,1.),dark=((.010,.006,.006),.7,.0))
def render(h,mats,seed=1,wear=1.,light=(-.55,-.72,.62),env=1.,scr=.5,bright=1.,ao=1.,cool=0.,grain=1.):
    "h in css px; mats: list of (mask, material name), later ones on top. returns linear rgb"
    H,W=h.shape; n1=noise(H,W,34,seed,5); n2=noise(H,W,5,seed+1,3); r=np.random.default_rng(seed+2); col=np.zeros((H,W,3),np.float32); ro=np.full((H,W),.5,np.float32); me=np.zeros((H,W),np.float32)
    for m,nm in mats: c,q,e=MAT[nm]; col=col*(1-m[...,None])+np.array(c,np.float32)*m[...,None]; ro=ro*(1-m)+q*m; me=me*(1-m)+e*m
    # fine scratches, both ways, only on metal
    s1=cv2.GaussianBlur(r.random((H,W)).astype(np.float32),(0,0),sigmaX=11,sigmaY=.5); s1=(s1-s1.mean())/s1.std(); s2=cv2.warpAffine(s1,cv2.getRotationMatrix2D((W/2,H/2),63,1.),(W,H),borderMode=cv2.BORDER_REFLECT); sc=np.maximum(s1-1.7,0)+np.maximum(s2-2.,0)
    hh=G(h,.9)+grain*me*(n2*.035+n1*.05)-me*scr*np.minimum(sc,1.2)*.10; hh=G(hh,.55)
    gx=cv2.Sobel(hh,cv2.CV_32F,1,0,ksize=3)/8*S; gy=cv2.Sobel(hh,cv2.CV_32F,0,1,ksize=3)/8*S; z=1/np.sqrt(gx*gx+gy*gy+1); nx,ny=-gx*z,-gy*z
    cur=h-G(h,1.6*S); hi=np.clip(cur*1.5,0,1); lo=np.clip(-cur*1.4,0,1); occ=np.exp(-ao*(np.clip(G(h,2.2*S)-h,0,9)*.75+np.clip(G(h,7*S)-h,0,9)*.35))
    pat=np.clip(sm(-.6,1.6,n1+.6*n2),0,1)                    # patina: dirt sits in patches and in the corners
    dirt=np.clip(wear*(pat*.55+lo*.9),0,.88); col=col*(1-dirt[...,None]*np.array([.72,.80,.88],np.float32)*me[...,None]); ro=np.clip(ro+me*(pat*.16+lo*.2)-me*hi*.06,.08,1.)
    col=col+(hi*me*wear*sm(-.4,1.,n2+.4*n1))[...,None]*col*1.1   # rubbed edges
    rx,ry=2*z*nx,2*z*ny                                   # mirror of the view on the surface -> look it up in the sunset
    u=np.clip(.36+.5*rx,0,1)*255; v=np.clip(.55+.62*ry,0,1)*255; e=cv2.remap(_e,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR); e=e*np.where(ry<0,1.25,.22+.78*np.exp(-ry*3))[...,None]*(sm(-.05,.35,np.hypot(rx,ry))*.80+.20)[...,None]; eb=e.mean(2,keepdims=True); e=e*(1-cool)+cool*eb*np.array([1.02,.96,.94],np.float32)
    l=np.array(light)/np.linalg.norm(light); hv=l+np.array([0,0,1.]); hv/=np.linalg.norm(hv); nl=np.clip(nx*l[0]+ny*l[1]+z*l[2],0,1); nh=np.clip(nx*hv[0]+ny*hv[1]+z*hv[2],0,1); a2=ro**4; D=a2/(np.pi*((nh*nh*(a2-1)+1)**2)+1e-9); sp=np.minimum(D*.25,7.)*nl
    sun=np.array([1.,.62,.34],np.float32)*(1-cool*.6)+cool*.6*np.array([.95,.80,.70],np.float32); F=(.04*(1-me))[...,None]+col*me[...,None]; fr=(1-np.clip(z,0,1))**3
    out=(1-me)[...,None]*col*(nl[...,None]*sun*1.5+.30)+F*(e*3.1*env+sp[...,None]*sun*1.15)+((1-me)*.05*fr)[...,None]*e*3+F*.05
    return out*occ[...,None]*bright
def tone(c): c=np.clip(c,0,None); c=c*(1+c*.12)/(1+c*.62); return np.clip(np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055),0,1)
def shadow(m,dx,dy,b,o): M=np.float32([[1,0,dx*S],[0,1,dy*S]]); return G(cv2.warpAffine(m,M,(m.shape[1],m.shape[0])),b*S)*o
def save(name,rgb,a,sh=None,q=92):
    "rgb linear, a = alpha, sh = black shadow under it"
    from PIL import Image
    c=tone(rgb); A=a if sh is None else a+sh*(1-a); c=c*(a/np.maximum(A,1e-4))[...,None]; im=np.dstack([np.clip(c,0,1),np.clip(A,0,1)]); Image.fromarray((im*255+.5).astype(np.uint8),'RGBA').save(f'/home/claude/mn2/ui/assets/{name}.webp',quality=q,method=6,exact=False)
    return im
