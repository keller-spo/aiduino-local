"""final.py - Phosphor "The Experiment": a figure flies a kite into a storm inside the grid room; below it, one moon across nine tubes."""
from room2 import *
RY1=878; vx,vy,f=640,470,1000.; RM=dict(l=-5.8,r=5.8,t=1.75,b=-2.05); Z1=10.; Q=lambda x,y,z:(vx+f*x/z,vy-f*y/z)
class Beam:                                                         # lines drawn at double size, so their width can grow smoothly
    def __init__(s): s.q=np.zeros((2*H,2*W),np.uint8)
    def l(s,a,b,v,w): cv2.line(s.q,(int(np.clip(a[0]*2,-9e3,9e3)*8),int(np.clip(a[1]*2,-9e3,9e3)*8)),(int(np.clip(b[0]*2,-9e3,9e3)*8),int(np.clip(b[1]*2,-9e3,9e3)*8)),int(np.clip(v,0,1.3)/1.3*255),max(1,int(round(2*w))),cv2.LINE_AA,3)
    def get(s): return cv2.resize(s.q,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255*1.3
def lines(mirror=False):
    B=Beam(); yy=(lambda y:2*RM['b']-y) if mirror else (lambda y:y); wd=lambda z:float(np.clip(7.0/z,.75,3.0)); br=lambda z:.36+.58*np.clip((Z1-z)/6.5,0,1)
    xs=np.linspace(RM['l'],RM['r'],33); ys=np.linspace(RM['b'],RM['t'],11); zs=np.arange(Z1,1.3,-.36); zz=np.geomspace(Z1,1.3,60)
    for a,b in zip(zz,zz[1:]):                                      # far to near
        for x in xs: B.l(Q(x,yy(RM['t']),a),Q(x,yy(RM['t']),b),br(a),wd(a))
        for y in ys: B.l(Q(RM['r'],yy(y),a),Q(RM['r'],yy(y),b),br(a),wd(a)); B.l(Q(RM['l'],yy(y),a),Q(RM['l'],yy(y),b),br(a),wd(a))
        for z in zs[(zs<=a)&(zs>b)]:
            for s in ('l','r'): B.l(Q(RM[s],yy(RM['t']),z),Q(RM[s],yy(RM['b']),z),br(z),wd(z))
            B.l(Q(RM['l'],yy(RM['t']),z),Q(RM['r'],yy(RM['t']),z),br(z),wd(z))
    return B.get()
def bolt(L,a,b,v,w,seed,rough=.16,forks=3):
    q=np.random.default_rng(seed); P_=[np.array(a,float),np.array(b,float)]
    for k in range(6):
        N_=[]
        for p,n in zip(P_,P_[1:]): d=n-p; m=(p+n)/2+np.array([-d[1],d[0]])*q.normal(0,rough); N_+=[p,m]
        P_=N_+[P_[-1]]
    for i,(p,n) in enumerate(zip(P_,P_[1:])): line3(L,[p,n],v*(1-.35*i/len(P_)),w)
    for k in range(forks):
        i=int(q.integers(len(P_)*.2,len(P_)*.8)); p=P_[i]; d=(P_[-1]-P_[0]); ln=np.hypot(*d)*q.uniform(.15,.4); a_=np.arctan2(d[1],d[0])+q.choice([-1,1])*q.uniform(.4,1.0); bolt(L,p,p+ln*np.array([np.cos(a_),np.sin(a_)]),v*.55,1,int(q.integers(1e6)),rough,max(0,forks-2))
def scene(flash=1.):
    P=Pic(); G=lines(); floor=(Y>Q(0,RM['b'],Z1)[1])&(np.abs((X-vx)*(f*-RM['b']/np.maximum(Y-vy,1))/f)<5.8); S=L_(); q=np.random.default_rng(6)
    for _ in range(900): x,y,s=q.integers(0,W),q.integers(120,690),q.random()**5; cv2.circle(S,(int(x),int(y)),1 if s<.55 else 2,float(.2+1.05*s),-1,cv2.LINE_AA)
    # clouds
    C={}
    for fn,ly,fd in (('l2',672,22),('m2',676,22),('r2',1200,60)):
        c=np.load(f'/tmp/{fn}.npy'); bs=np.clip((ly+5*np.sin(X*.023)+4*np.sin(X*.061)-Y)/fd,0,1); e2=c[...,2]*flash if fn=='r2' else 0; C[fn]=(np.clip(c[...,0]*(.80 if fn=='r2' else .85)+e2*1.15,0,1.6)*bs,(1-c[...,1])*bs)
    # the floor is black water: it mirrors walls, ceiling, clouds, with slow ripples that grow towards us
    amp=np.clip((Y-676)/200,0,1.2); n1=noise(1000,61,(6,14,30,60),.6); zf=f*-RM['b']/np.maximum(Y-vy,1); xw=(X-vx)*zf/f; u=((xw+6)/12*999).astype(np.float32); v=(np.clip((zf-3)/7,0,1)*999).astype(np.float32); u,v=[np.broadcast_to(t,(H,W)).astype(np.float32).copy() for t in (u,v)]; nn=cv2.remap(n1.astype(np.float32),u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    rip=np.sin(zf*46+nn*2.2)*2.6*amp+np.sin(zf*23+xw*3+nn*1.5)*3.4*amp; warp=lambda a,yy: cv2.remap(a.astype(np.float32),(X+rip*1.1).astype(np.float32),(np.broadcast_to(yy,(H,W))+rip*.5).astype(np.float32),cv2.INTER_LINEAR)
    GM=warp(lines(True),Y); fres=np.clip(.62-.30*amp,.2,1)
    T_=np.zeros((H,W),np.float32)
    for fn,k,g_ in (('l2',1350,.55),('m2',1350,.62),('r2',1623,.62)): e,al=C[fn]; T_=np.maximum(T_,warp(e*al,np.clip(k-Y,0,H-1))*g_); GM*=1-.8*warp(al,np.clip(k-Y,0,H-1))
    glint=np.clip(np.sin(zf*46+nn*2.2)*.5+.5,0,1)**6*.10*amp+.018
    # torn net lying on the water
    B=Beam(); keep=lambda x,z:.60+.40*np.sin(x*1.5+1.1*np.sin(z*1.1)+z*.75+.6); hz=lambda x,z:.055*np.sin(x*2.1+z*1.7)*np.sin(z*1.5+x*.8); q=np.random.default_rng(3); st=.3625
    ok=lambda a,z:keep(a,z)>.50+.34*q.random()
    for z in np.arange(Z1,2.4,-st):
        for a in np.arange(-5.8,5.75,st/3): b=a+st/3; ok(a,z) and B.l(Q(a,RM['b']+hz(a,z),z),Q(b,RM['b']+hz(b,z),z),.30+.45*np.clip((Z1-z)/6,0,1),np.clip(6/z,.7,2.2))
    for x in np.arange(-5.8,5.81,st):
        for z in np.arange(Z1,2.4,-st/3): w=z-st/3; ok(x,z) and B.l(Q(x,RM['b']+hz(x,z),z),Q(x,RM['b']+hz(x,w),w),.30+.45*np.clip((Z1-z)/6,0,1),np.clip(6/z,.7,2.2))
    P.ink(np.where(floor,0,S)); P.ink(np.where(floor,0,G)); P.I=np.where(floor,GM*fres*.55+B.get()*.75,P.I); P.T=np.where(floor,T_+glint,P.T)
    for fn in ('l2','m2','r2'): e,al=C[fn]; P.T=P.T*(1-al)+e+al*.03; P.I*=(1-al)**2.4
    # figure, string, kite
    z=5.75; fx,fy=1335,vy+2050/z; hal=np.exp(-(((X-fx)/82)**2+((Y-fy+48)/92)**2)**1.6); P.T*=1-.90*hal; P.I*=1-.86*hal; pool=np.exp(-((X-fx-6)/62)**2-((Y-fy-3)/11)**2); P.T=np.maximum(P.T,pool*.34*floor); b=np.load('/tmp/flyer.npz'); s=.37; lm=cv2.resize(b['lum'],None,fx=s,fy=s,interpolation=cv2.INTER_AREA); mk=cv2.resize((b['z']>0).astype(np.float32),None,fx=s,fy=s,interpolation=cv2.INTER_AREA); x0,y0=int(fx-120*s),int(fy-402*s); h_,w_=lm.shape
    for flip in (True,False):
        a=L_(); M=L_(); 
        if flip: yb=int(fy)-2; sq=1.0; a[yb:yb+h_,x0:x0+w_]=lm[::-1]; M[yb:yb+h_,x0:x0+w_]=mk[::-1]; sh=int((h_-402*s)); a=np.roll(a,-sh,0); M=np.roll(M,-sh,0); a=warp(a,Y); M=warp(M,Y); fade=np.clip(1-(Y-fy)/150,0,1); P.T=P.T*(1-.80*M*fade)+a*1.1*M*fade; P.I*=1-.85*M*fade
        else: a[y0:y0+h_,x0:x0+w_]=lm; M[y0:y0+h_,x0:x0+w_]=mk; M=np.clip(M*1.4,0,1); P.I*=1-cv2.GaussianBlur(M,(0,0),2.2).clip(0,.5)*2*.9; P.T=P.T*(1-M); P.ink(np.clip(a**.75*1.55+.03,0,1.35)*M)
    hand=np.array([x0+250*s,y0+45*s]); kite=np.array([1716.,338.]); ln=[hand+(kite-hand)*t+np.array([0,1])*62*np.sin(np.pi*t)*(1-.25*t) for t in np.linspace(0,1,80)]
    hold=L_(); line3(hold,ln,1,9); cv2.circle(hold,(int(kite[0]),int(kite[1])),58,.8,-1,cv2.LINE_AA); hold=cv2.GaussianBlur(hold,(0,0),5); P.I*=1-.72*hold; P.T*=1-.5*hold; A_=L_()
    line3(A_,ln,.95,1); [cv2.circle(A_,(int(p[0]),int(p[1])),2,1.3,-1,cv2.LINE_AA) for p in ln[26:78:9]]                       # sparks that run down the string
    a_=np.radians(33); R2=np.array([[np.cos(a_),-np.sin(a_)],[np.sin(a_),np.cos(a_)]]); K_=[kite+R2@np.array(p) for p in ((0,-44),(27,-12),(0,40),(-27,-12))]; mid=kite+R2@np.array((0,-12)); poly(A_,[K_[0],K_[1],mid],.62); poly(A_,[K_[1],K_[2],mid],.36); poly(A_,[K_[2],K_[3],mid],.88); poly(A_,[K_[3],K_[0],mid],1.12); line3(A_,K_+[K_[0]],1.3,2); line3(A_,[K_[0],K_[2]],.10,1); line3(A_,[K_[1],K_[3]],.10,1)
    tl=[K_[2]+np.array([14*np.sin(t*5.5)*t+30*t,t*128]) for t in np.linspace(0,1,40)]; line3(A_,tl,.8,1)
    for i in range(6,40,8): d=tl[i]-tl[i-1]; d/=np.hypot(*d)+1e-6; n_=np.array([-d[1],d[0]]); poly(A_,[tl[i],tl[i]+n_*8+d*4,tl[i]+n_*8-d*4],1.05); poly(A_,[tl[i],tl[i]-n_*8+d*4,tl[i]-n_*8-d*4],.8)
    P.ink(A_)
    # the spark between cloud and kite
    E=L_(); tip=K_[1]
    for sd,(sx,sy),v_,w_,fk in ((11,(1968,505),1.5,2,4),(23,(2010,432),.8,1,2),(37,(1905,600),.55,1,1)): bolt(E,(sx,sy),tip+np.array([4,2]),v_*flash,w_,sd,.13,fk)
    for sd,p,t_ in ((5,(2085,650),(1950,560)),(8,(2085,680),(2240,770)),(9,(2060,690),(1990,820))): bolt(E,p,t_,1.0*flash,1,sd,.15,3)
    P.I=np.maximum(P.I,E); P.T=np.clip(P.T+cv2.GaussianBlur(E,(0,0),16)*1.5,0,1.6)
    return P
def bench3(P):
    d=np.load('/tmp/desk.npz'); L=d['lum'].copy(); mt=d['mat']; h=H-RY1; L=L[:h]; mt=mt[:h]; gl=cv2.morphologyEx((mt==3).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0
    a=np.fromfile('/tmp/moonscape.raw',np.float32).reshape(230,2560,2)[...,0]; lv=cv2.GaussianBlur(a,(0,0),90)+.12; a=np.clip(a/lv*.40,0,1.5)**1.12; q=np.random.default_rng(2); O=L*1.0; O[gl]=0; st=np.zeros((230,2560),np.float32); sky=np.fromfile('/tmp/moonscape.raw',np.float32).reshape(230,2560,2)[...,1]<.5
    for _ in range(420): st[q.integers(0,230),q.integers(0,2560)]=q.random()**3+.25
    st=cv2.GaussianBlur(st,(0,0),.7)*3.0; a=np.where(sky,st,a); n_,lab,sta,_c=cv2.connectedComponentsWithStats(gl.astype(np.uint8)); k=0
    for i in range(1,n_):
        x,y,w,hh,ar=sta[i]
        if ar<9000: continue
        v,u=np.mgrid[0:hh,0:w].astype(np.float32); uu=u/w*2-1; vv=v/hh*2-1; b=1+.045*(uu*uu+vv*vv)-.03; cx=x+w/2; mx=cx+uu*b*w/2*1.10+q.uniform(-3,3); my=(vv*b*.5+.5)*196+12+q.uniform(-3,3); pic=cv2.remap(a.astype(np.float32),mx.astype(np.float32),my.astype(np.float32),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)*q.uniform(.86,1.14)
        ph=np.abs((np.arange(hh)[:,None]%3)-1.); ras=1-.34*ph*(1-.6*np.clip(pic,0,1)); vig=1-.42*(uu**4+vv**4)*.8; refl=.075*np.clip(1-((uu+.5)**2*3+(vv+1.05)**2*7),0,1); pic=(np.clip(pic,0,1.4)**.92*1.0*ras+.030)*vig+refl
        M=lab[y:y+hh,x:x+w]==i; O[y:y+hh,x:x+w]=np.where(M,pic,O[y:y+hh,x:x+w]); k+=1
    O=np.where(gl,O,np.clip(O*1.25,0,1.3)**1.08*(.90+.10*np.sin(np.arange(h)[:,None]*np.pi/1.5))); m=Y>=RY1; F_=L_(); F_[RY1:]=O; P.T=np.where(m,0,P.T); P.I=np.where(m,F_,P.I); e=L_(); cv2.rectangle(e,(0,RY1-7),(W,RY1+5),.07,-1); line3(e,[(0,RY1-8),(W,RY1-8)],.9,2); line3(e,[(0,RY1+6),(W,RY1+6)],.40,1); mm=(Y>=RY1-9)&(Y<RY1+7); P.I=np.where(mm,e,P.I); P.T=np.where(mm,0,P.T); print(k,'tubes')
def expose(P,out,cap=1.):
    T=np.clip(P.T,0,1.6); D=stip(T); s=T; I=np.where(Y<RY1,D*(1-.50*np.clip(s,0,1))+.60*s**1.4+.50*(s>.05)*np.clip(s-cv2.GaussianBlur(s.astype(np.float32),(0,0),5),-.3,.35),0)+P.I*.95; np.save('/tmp/final.npy',I.astype(np.float32))
    k=sm(850,1200,X); J=np.maximum(I,0)*.50; c=np.where(Y<RY1,np.where(Y>672,.094,.103),.092)*cap; J=c*np.tanh(J/c); Image.fromarray(phosphor(J*(1-k)+I*k,scan=.10)).save(out)
if __name__=='__main__': P=scene(); bench3(P); expose(P,'/tmp/final.png')
