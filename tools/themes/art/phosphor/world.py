"""world.py - Phosphor, Grid Room with a glass block of world. Full picture 2560 x 1440."""
from concepts import *
r=np.random.default_rng(20); TAU=2*np.pi; fine=ctypes.CDLL('./dotsf.so')
def stip(T,tries=130000000):
    T=np.ascontiguousarray(T.astype(np.float32)); out=np.zeros((900000,3),np.float32); n=fine.dots(T.ctypes.data_as(ctypes.c_void_p),W,H,W,H,out.ctypes.data_as(ctypes.c_void_p),900000,5,tries); P=out[:n]; O=np.zeros((H,W),np.float32); x,y=P[:,0].astype(int),P[:,1].astype(int); a=np.clip(.16+1.22*P[:,2]**.85,0,1.6); print(n,'dots')
    for i,j,k in ((0,0,1),(1,0,.5),(0,1,.5),(1,1,.25)): xx,yy=np.clip(x+i,0,W-1),np.clip(y+j,0,H-1); O[yy,xx]=np.maximum(O[yy,xx],a*k)
    return O
# --- the block: a square seen corner first -------------------------------
CX,Y0,HW,HD=1885,1080,515,104
iso=lambda u,v,h=0:(CX+(np.asarray(u)-v)*HW, Y0+(np.asarray(u)+v-1)*HD-np.asarray(h))
SEA,WAT,SB,ST,TOP=0,192,282,384,772
def noise(n,seed,octs,pers=.5):
    q=np.random.default_rng(seed); a=np.zeros((n,n),np.float32); k=1.
    for o in octs: a+=k*cv2.resize(q.standard_normal((o+3,o+3)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC); k*=pers
    return a
def seg(L,a,b,v,w=1): line3(L,[a,b],v,w)
def poly(L,p,v): cv2.fillPoly(L,[np.round(np.array(p)*16).astype(np.int32)],float(v),cv2.LINE_AA,4)
def ground(h,base,light=(-.62,.62,-.2),gain=1.,dmp=1.):
    "height field on the square, back to front, returns tone and coverage in picture space"
    n=h.shape[0]; g=np.gradient(h); sx=2*HW/n*1.0; nx=-g[1]/sx*1.4; nv=-g[0]/sx*1.4; l=np.array(light)/np.linalg.norm(light); wx=(nx-nv)*.7; wz=(nx+nv)*.7; nn=np.sqrt(wx*wx+wz*wz+1); d=np.clip((wx*l[0]+l[1]+wz*-l[2])/nn,0,1.3)
    v,u=np.mgrid[0:n,0:n]/(n-1.); x,y=iso(u,v,h+base); o=np.argsort((u+v).ravel(),kind='stable'); T_=np.zeros((H,W),np.float32); C=np.zeros((H,W),bool); xi,yi=x.ravel()[o].astype(int),y.ravel()[o].astype(int); t=(d*gain).ravel()[o]
    for dy in (3,2,1,0): T_[np.clip(yi+dy,0,H-1),np.clip(xi,0,W-1)]=t; C[np.clip(yi+dy,0,H-1),np.clip(xi,0,W-1)]=True
    return cv2.medianBlur(T_,3),C
class Pic:                                                          # painter: tone becomes dots, ink becomes beam lines
    def __init__(s): s.T=np.zeros((H,W),np.float32); s.I=np.zeros((H,W),np.float32)
    def tone(s,t,m,keep=0.): s.T=np.where(m,t,s.T); s.I=np.where(m,s.I*keep,s.I)
    def ink(s,l): s.I=np.maximum(s.I,l)
    def lay(s,l,m): s.I=np.where(m,l,s.I); s.T=np.where(m,0,s.T)
L_=lambda:np.zeros((H,W),np.float32)
# --- plants ----------------------------------------------------------------
def leaves(L,cx,cy,rx,ry,n,size,lo=.09,hi=1.32,ang=None):
    "one clump: dark core, then leaves from back to front, lit from the upper left"
    cv2.ellipse(L,(int(cx),int(cy)),(int(rx*.92),int(ry*.92)),0,0,360,.045,-1,cv2.LINE_AA); a=r.uniform(0,TAU,n); q=np.sqrt(r.random(n)); X_=q*np.cos(a); Y_=q*np.sin(a); Z_=np.sqrt(np.maximum(0,1-q*q)); lt=np.clip(-.52*X_-.62*Y_+.45*Z_,0,1); o=np.argsort(lt+r.random(n)*.5)
    for i in o:
        x,y=cx+X_[i]*rx*1.06,cy+Y_[i]*ry*1.06; s=size*r.uniform(.6,1.3); b=np.arctan2(Y_[i]*.6+.35,X_[i]*1.4)+r.normal(0,.6) if ang is None else ang+r.normal(0,.35); dx,dy=np.cos(b)*s,np.sin(b)*s; v=lo+(hi-lo)*lt[i]**1.7*r.uniform(.55,1.15)
        poly(L,[(x-dx,y-dy),(x+dy*.32,y-dx*.32),(x+dx,y+dy),(x-dy*.32,y+dx*.32)],v)
def tree(L,x,y,h):
    k=h/196.
    def br(x,y,a,l,w,d):
        x1,y1=x+np.cos(a)*l,y-np.sin(a)*l; cv2.line(L,(int(x),int(y)),(int(x1),int(y1)),.20,int(max(1,w)),cv2.LINE_AA); cv2.line(L,(int(x-w*.3),int(y)),(int(x1-w*.3),int(y1)),.55,1,cv2.LINE_AA)
        if d==0: tips.append((x1,y1)); return
        for k in range(3 if d>1 else 2): br(x1,y1,a+r.uniform(-.75,.75),l*r.uniform(.62,.82),w*.62,d-1)
    tips=[]; br(x,y,1.62,h*.36,11*k,3); tips.sort(key=lambda p:p[1]); 
    for tx,ty in tips[::-1]: leaves(L,tx+r.normal(0,5),ty,r.uniform(22,34)*k,r.uniform(15,24)*k,190,3.8)
def palm(L,x,y,h,n=12,lean=.10):
    P=[(x+lean*h*(t**1.6),y-h*t) for t in np.linspace(0,1,26)]
    for i,(a,b) in enumerate(zip(P,P[1:])): w=int(9-4*i/25); cv2.line(L,tuple(map(int,a)),tuple(map(int,b)),.13,w+2,cv2.LINE_AA); cv2.line(L,(int(a[0]-w*.35),int(a[1])),(int(b[0]-w*.35),int(b[1])),.60,2,cv2.LINE_AA); i%2 or cv2.line(L,(int(a[0]-w*.5),int(a[1])),(int(a[0]+w*.5),int(a[1])+2),.04,1)
    hx,hy=P[-1]; an=np.linspace(-.35,np.pi+.35,n); order=np.argsort(-np.abs(an-np.pi/2)+r.random(n)*.5)
    for k in order:
        a=an[k]+r.normal(0,.08); l=h*r.uniform(.50,.66); pr=(hx,hy)
        for t in np.linspace(.04,1,24):
            px,py=hx+np.cos(a)*l*t*(1-.12*t),hy-np.sin(a)*l*t*.86+l*.44*t*t; dx,dy=px-pr[0],py-pr[1]; q=np.hypot(dx,dy)+1e-6; dx/=q; dy/=q; ll=l*.25*np.sin(np.pi*min(1,t*.92+.10))**.7+2; lt=np.clip((.30-.30*np.cos(a)+.30*np.sin(a))*(.55+.75*t),.10,.95)
            for s in (-1,1):
                ex,ey=px+dx*ll*.62-dy*s*ll*.62,py+dy*ll*.62+dx*s*ll*.62+ll*.34; cv2.line(L,(int(px*8),int(py*8)),(int(ex*8),int(ey*8)),float(lt*(1.0 if s*dx>0 else .38)*r.uniform(.7,1.1)),1,cv2.LINE_AA,3)
            cv2.line(L,(int(pr[0]),int(pr[1])),(int(px),int(py)),float(min(1.2,lt*1.3)),1,cv2.LINE_AA); pr=(px,py)
def fern(L,x,y,s):
    for a in np.linspace(.25,np.pi-.25,9)+r.normal(0,.08,9):
        pr=(x,y); l=s*r.uniform(.8,1.15)
        for t in np.linspace(.08,1,13):
            px,py=x+np.cos(a)*l*t,y-np.sin(a)*l*t+l*.45*t*t; q=l*.17*(1-t*.8)
            for sg in (-1,1): cv2.line(L,(int(px),int(py)),(int(px+sg*q*np.sin(a)*.9+np.cos(a)*q*.4),int(py+sg*q*np.cos(a)*.6-q*.25)),float(np.clip(.75-.35*np.cos(a)-.2*t,.15,1)),1,cv2.LINE_AA)
            cv2.line(L,(int(pr[0]),int(pr[1])),(int(px),int(py)),.45,1,cv2.LINE_AA); pr=(px,py)
def flower(L,x,y,s,v):
    for a in np.arange(5)*TAU/5+r.random(): cv2.ellipse(L,(int((x+np.cos(a)*s*.62)*8),int((y+np.sin(a)*s*.45)*8)),(int(s*.42*8),int(s*.34*8)),0,0,360,float(v),-1,cv2.LINE_AA,3)
    cv2.circle(L,(int(x),int(y)),max(1,int(s*.2)),.12,-1,cv2.LINE_AA)
def paste(P,f,x,y,s=1.,gain=1.,cut=None):
    b=dict(np.load(f)); l,m=b['lum'],(b['z']>0).astype(np.float32); w,h=int(l.shape[1]*s),int(l.shape[0]*s); l=cv2.resize(l,(w,h),interpolation=cv2.INTER_AREA); m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)>.5
    if cut: m[int(h*cut):]=False
    A_=L_(); M=np.zeros((H,W),bool); A_[y:y+h,x:x+w]=np.clip(l*gain+.05,0,1.2); M[y:y+h,x:x+w]=m; ed=cv2.dilate(M.astype(np.uint8),np.ones((5,5)))>0; P.lay(np.where(M,A_,0),ed)
# ============================================================================
def room(P):
    vx,vy,f=520,690,1000.; R=dict(l=-4.8,r=4.8,t=4.2,b=-4.4); Z1=10.; G=L_(); Q=lambda x,y,z:(vx+f*x/z,vy-f*y/z); br=lambda z:.16+.62*np.clip((Z1-z)/6.6,0,1)
    def rail(x,y,major):
        z=np.geomspace(Z1,1.9,40)
        for a,b in zip(z,z[1:]): v=br((a+b)/2)*(1 if major else .42); major or r.random()>.06 or None; seg(G,Q(x,y,a),Q(x,y,b),v,1 if a>4.2 or not major else 2)
    st=.4; 
    for i,x in enumerate(np.arange(-4.8,4.81,st)): rail(x,R['t'],i%4==0); rail(x,R['b'],i%4==0)
    ys=np.arange(R['b'],R['t']+.01,st*(R['t']-R['b'])/(st*21.5)); ys=np.linspace(R['b'],R['t'],22)
    for i,y in enumerate(ys): rail(R['r'],y,i%4==0); rail(R['l'],y,i%4==0)
    for i,z in enumerate(np.arange(Z1,1.9,-st)):
        c=[Q(R['l'],R['b'],z),Q(R['l'],R['t'],z),Q(R['r'],R['t'],z),Q(R['r'],R['b'],z),Q(R['l'],R['b'],z)]; mj=i%4==0
        for a,b in zip(c,c[1:]): seg(G,a,b,br(z)*(1.05 if mj else .42),2 if mj and z<7 else 1)
        if mj and z<9:                                              # small register crosses where the big lines meet
            for y in ys[::4]: X_,Y_=Q(R['r'],y,z); s=5+16/z; seg(G,(X_-s,Y_),(X_+s,Y_),1.0,2); seg(G,(X_,Y_-s),(X_,Y_+s),1.0,2)
    P.ink(G)
    # panels of finer mesh that float in front of the wall, like parts still being drawn
    for (y0,y1,z0,z1,off) in ((1.6,3.4,5.2,3.6,.5),(-1.2,.2,7.4,5.6,.35),(2.4,3.9,8.6,6.6,.3)):
        A_=L_(); x=R['r']-off
        for y in np.linspace(y0,y1,13): seg(A_,Q(x,y,z0),Q(x,y,z1),.42)
        for z in np.geomspace(z0,z1,15): seg(A_,Q(x,y0,z),Q(x,y1,z),.42)
        for y in (y0,y1):
            for z in (z0,z1): seg(A_,Q(x,y,z),Q(R['r'],y,z),.6)
        P.ink(A_)
    return Q
def space(P):
    S=L_(); ml,mm=moon(1238,452,132); mm=up(mm.astype(np.float32))>.5
    for _ in range(620):
        x,y,s=r.integers(0,W),r.integers(0,H),r.random()**5; cv2.circle(S,(int(x),int(y)),1 if s<.55 else 2,float(.22+.95*s),-1,cv2.LINE_AA)
    for _ in range(9): x,y=r.integers(1020,2560),r.integers(215,560); seg(S,(x-7,y),(x+7,y),.6); seg(S,(x,y-7),(x,y+7),.6)
    P.ink(np.where(mm,0,S)); P.tone(up(ml)*.95+.02,mm)
def window(P):
    "the code is a chip: calm black glass with a planet behind it, pins along both sides"
    x0,y0,x1,y1=40,270,1000,1130; m=np.zeros((H,W),bool); m[y0:y1,x0:x1]=True; d=np.hypot(X-330,Y-1830)-940; n=up(cv2.resize(noise(700,5,(4,8,16,32,64),.6),(1280,720))); band=.5+.5*np.sin(d*.05+n*1.6)
    t=np.where(d<0,np.exp(d/70)*.42+np.exp(d/330)*(.05+.17*np.clip(n*.5+.3,0,1)*band),np.exp(-d/20)*.13); P.tone(np.where(m,t,0),m); S=L_()
    for _ in range(150):
        x,y=r.integers(x0+8,x1-8),r.integers(y0+8,y1-8)
        if np.hypot(x-330,y-1830)>960: cv2.circle(S,(int(x),int(y)),1,float(.2+.6*r.random()**3),-1,cv2.LINE_AA)
    for k,R_ in enumerate((1040,1130,1235,1360,1500)):
        a=np.linspace(-np.pi*.80,-np.pi*.2,220); pt=[(330+R_*np.cos(q),1830+R_*np.sin(q)) for q in a]; [line3(S,pt[j:j+(3 if k%2 else 6)],.34,1) for j in range(0,214,5)]; q=r.uniform(-1.9,-1.25); cx_,cy_=330+R_*np.cos(q),1830+R_*np.sin(q); cv2.circle(S,(int(cx_),int(cy_)),5,.8,1,cv2.LINE_AA); cv2.circle(S,(int(cx_),int(cy_)),2,.9,-1,cv2.LINE_AA)
    P.ink(np.where(m,S,0)); F_=L_()
    for k,(o,v) in enumerate(((0,.75),(7,.28),(16,.5))): cv2.rectangle(F_,(x0-o,y0-o),(x1+o,y1+o),v,2 if k!=1 else 1,cv2.LINE_AA)
    pins=[]
    for i in range(14):
        y=int(y0+40+i*(y1-y0-80)/13)
        for s,x in ((1,x1+16),(-1,x0-16)): a,b=sorted((x,x+s*26)); cv2.rectangle(F_,(a,y-8),(b,y+8),.30,-1); cv2.rectangle(F_,(a,y-8),(b,y-3),.95,-1); cv2.rectangle(F_,(a,y-8),(b,y+8),.75,1)
        pins.append((x1+42,y))
    P.ink(F_); return pins
def block(P,pins):
    e=lambda L,a,b,v,w=1:seg(L,iso(*a),iso(*b),v,w)
    # inside of the glass first: dark air, back walls with a fine mesh
    sil=L_(); poly(sil,[iso(0,1,0),iso(1,1,0),iso(1,0,0),iso(1,0,TOP),iso(0,0,TOP),iso(0,1,TOP)],1); sil=sil>.5; P.T=np.where(sil,P.T*.10,P.T); P.I=np.where(sil,P.I*.16,P.I); A_=L_()
    for k,h in enumerate(np.linspace(0,TOP,29)): v=.30 if k%4==0 else .13; e(A_,(0,0,h),(1,0,h),v); e(A_,(0,0,h),(0,1,h),v)
    for k,t in enumerate(np.linspace(0,1,17)): v=.30 if k%4==0 else .13; e(A_,(t,0,0),(t,0,TOP),v); e(A_,(0,t,0),(0,t,TOP),v)
    P.ink(A_)
    # seabed: rocks, dunes, pebbles
    n=1500; v_,u_=np.mgrid[0:n,0:n]/(n-1.); h=14+7*noise(n,2,(3,6,12),.5)+2.2*np.sin((u_*1.3+v_)*70+3*noise(n,8,(4,8),.5))
    rk=0
    for (a,b,s,hh) in ((.30,.80,.17,92),(.47,.66,.11,60),(.80,.36,.18,88),(.92,.60,.09,44),(.16,.55,.10,60),(.66,.90,.08,34),(.60,.28,.12,66)): rk=np.maximum(rk,hh*np.clip(1-((u_-a)**2+(v_-b)**2)/s**2,0,1)**.55)
    cr=np.abs(noise(n,4,(8,17,36,70),.55)); rock=rk>2; h=np.where(rock,np.maximum(h,rk*(1.10-.26*np.clip(cr,0,2.0))+3),h)
    m=80; jx=np.random.default_rng(9).random((m+2,m+2,3)); pb=np.zeros((n,n),np.float32); gu,gv=u_*m,v_*m
    for a in (-1,0,1):
        for b in (-1,0,1): iu,iv=np.floor(gu).astype(int)+a,np.floor(gv).astype(int)+b; j=jx[np.clip(iv,0,m+1),np.clip(iu,0,m+1)]; q=np.hypot(gu-iu-j[...,0],gv-iv-j[...,1])/(.30+.34*j[...,2]); pb=np.maximum(pb,np.sqrt(np.clip(1-q*q,0,1))*(.6+j[...,2]))
    h=np.where(rock,h,h+pb*4.6); t,c=ground(h.astype(np.float32),SEA,gain=1.0); t=cv2.GaussianBlur(t,(0,0),1.1); ao=cv2.GaussianBlur(t,(0,0),9); P.tone(np.clip(t*1.1+(t-ao)*1.3-.10,0,1.3)**1.6*.92+.012,c)
    # block walls below the sand line
    paste(P,'/tmp/lostchip.npz',1905,1052,.62,1.0)
    K=L_()
    for (ku,kv,hh,nn) in ((.24,.86,150,7),(.52,.72,120,5),(.84,.44,160,7),(.95,.70,110,5)):   # weed
        x,y=iso(ku,kv,30)
        for i in range(nn+3):
            px=x+(i-nn/2)*8+r.normal(0,3); ph=r.random()*6; hq=hh*r.uniform(.45,1.0); pts=[(px+np.sin(q*5.5+ph)*9*q+(i-nn/2)*3*q,y-hq*q) for q in np.linspace(0,1,22)]; line3(K,pts,.34,1)
            for n_,q in enumerate(pts[1:]): w_=8*np.sin(np.pi*min(1,.15+n_/21*.9)); seg(K,q,(q[0]-w_,q[1]-w_*.7),.62*r.uniform(.6,1.1)); seg(K,q,(q[0]+w_,q[1]-w_*.7),.34*r.uniform(.6,1.1))
    for i in range(46):                                             # a school of fish, all one way
        a=r.normal(0,1,2); x,y=1690+a[0]*62+a[1]*12,985+a[1]*17-a[0]*7; s=r.uniform(3.5,6); poly(K,[(x-s,y),(x-s*.1,y-s*.42),(x+s,y+.4),(x-s*.1,y+s*.42)],r.uniform(.6,1.2)); poly(K,[(x+s*.8,y),(x+s*1.6,y-s*.45),(x+s*1.6,y+s*.45)],.6)
    for i in range(34): q=r.random(); cv2.circle(K,(int(1968+12*np.sin(q*9)+r.normal(0,3)),int(1062-q*175)),int(1+3*q*r.random()+1),float(.75),1,cv2.LINE_AA)
    P.ink(K)
    # light shafts and the glass faces of the water
    wm=L_(); poly(wm,[iso(0,1,0),iso(1,1,0),iso(1,0,0),iso(1,0,WAT),iso(1,1,WAT),iso(0,1,WAT)],1); sh=.5+.5*np.sin((X+.75*Y)*.021+1.4*np.sin((X+.75*Y)*.0077)); dep=np.clip((Y-(Y0-WAT-HD))/330,0,1); right=X>CX; P.T=np.where((wm>.5),np.maximum(P.T,(.018+.085*sh**3*(1-dep)**1.4)*np.where(right,.6,1)),P.T)
    # water surface: a crumpled sheet of net with foam
    k=54; wh=noise(k,31,(5,10,20),.6)*6.5; ww=L_(); U=np.linspace(0,1,k); pt=np.array([[iso(U[i],U[j],WAT+wh[j,i]) for i in range(k)] for j in range(k)]); top=L_(); poly(top,[iso(0,0,WAT),iso(1,0,WAT),iso(1,1,WAT),iso(0,1,WAT)],1); P.T=np.where(top>.5,.030+.05*np.clip(up(cv2.resize(noise(600,3,(20,40,80),.7),(1280,720)))-.6,0,1),P.T); P.I=np.where(top>.5,P.I*.12,P.I)
    for j in range(k):
        for i in range(k):
            s=np.clip(.34+.11*wh[j,i]/2.6+.12*r.random(),.08,1.1); i+1<k and seg(ww,pt[j,i],pt[j,i+1],s); j+1<k and seg(ww,pt[j,i],pt[j+1,i],s*.75)
            if wh[j,i]>7 or ((i==k-1 or j==k-1) and r.random()<.9):
                for _ in range(4): x,y=pt[j,i]+r.normal(0,4,2); cv2.circle(ww,(int(x),int(y)),1,float(r.uniform(.6,1.25)),-1,cv2.LINE_AA)
    P.ink(ww)
    # soil slab: two cut faces in stacked lines, roots and buried things
    f=[iso(0,1,SB),iso(1,1,SB),iso(1,0,SB),iso(1,0,ST),iso(1,1,ST),iso(0,1,ST)]; sm_=L_(); poly(sm_,f,1); sm_=sm_>.5; P.T=np.where(sm_,.0,P.T); P.I=np.where(sm_,0,P.I); B=L_(); hills=noise(400,14,(5,10,20),.55)
    for face in (0,1):
        for lv in range(21):
            q=lv/20; pts=[]; am=9*np.sin(np.pi*q)**.8
            for t_ in np.linspace(0,1,90): wv=am*np.sin(t_*7+lv*.32+face*1.3)*.5+am*.5*np.sin(t_*17+lv*.6); hh=SB+q*(ST-SB)+wv*.55; pts.append(iso(t_,1,hh) if face==0 else iso(1,1-t_,hh))
            v=(.80 if lv in (0,20) else .30+.38*((lv*5)%7)/7)*(1 if face==0 else .52)
            if lv%3==1: [line3(B,pts[a:a+4],v,1) for a in range(0,90,6)]
            else: line3(B,pts,v,2 if lv in (0,20) else 1)
        for _ in range(320): t_,q=r.random(),r.random(); x,y=iso(t_,1,SB+6+q*(ST-SB-14)) if face==0 else iso(1,1-t_,SB+6+q*(ST-SB-14)); cv2.ellipse(B,(int(x),int(y)),(int(r.integers(1,5)),int(r.integers(1,3))),0,0,360,float(r.uniform(.25,.8)*(1 if face==0 else .6)),1,cv2.LINE_AA)
    ax,ay=iso(1,.42,338); [cv2.ellipse(B,(int(ax+5*np.cos(a)),int(ay+4*np.sin(a))),(int(3+a*1.25),int(3+a*1.1)),0,int(np.degrees(a)),int(np.degrees(a)+62),.75,1,cv2.LINE_AA) for a in np.arange(0,14,.9)]   # ammonite
    P.ink(B)
    # garden ground
    n=900; v_,u_=np.mgrid[0:n,0:n]/(n-1.); hg=(9*noise(n,40,(4,8),.5)+5)*np.clip(np.minimum(np.minimum(u_,1-u_),np.minimum(v_,1-v_))*9,0,1)+np.abs(noise(n,41,(60,120,240),.7))*1.6; path=np.abs(v_-.62-.13*np.sin(u_*5+.6))<.034; hg=np.where(path,hg*.55,hg); t,c=ground(hg.astype(np.float32),ST,gain=.62); pt_,_=ground((path*1.).astype(np.float32),ST); P.tone(np.clip(t,0,1)**1.5*.5+.02,c)
    gx=lambda u,v:iso(u,v,ST+4)
    items=[('tree',.13,.44,236),('tree',.55,.10,150),('palm',.74,.20,205),('palm',.90,.42,150),('palm',.62,.05,150),('fern',.42,.10,44),('fern',.93,.42,46),('fern',.10,.62,44),('fern',.58,.40,40)]
    for _ in range(64): a,b=r.random(2); (abs(b-.62-.13*np.sin(a*5+.6))>.07) and items.append(('bush',a*.96+.02,b*.96+.02,r.uniform(13,33)*(.75+.5*(1-(a+b)/2))))
    for _ in range(620): a,b=r.random(2); abs(b-.62-.13*np.sin(a*5+.6))>.04 and items.append(('grass',a,b,r.uniform(6,13)))
    for (a,b,q) in ((.36,.50,26),(.62,.58,24),(.50,.86,30),(.86,.62,22),(.20,.86,22),(.78,.88,20)):
        for _ in range(q): items.append(('flower',np.clip(a+r.normal(0,.045),.01,.99),np.clip(b+r.normal(0,.045),.01,.99),r.uniform(3.4,6.2)))
    items.append(('robot',.44,.735,0)); items.sort(key=lambda i:i[1]+i[2])
    for kind,a,b,s in items:
        x,y=gx(a,b); A_=np.full((H,W),-1,np.float32) if kind in('tree','palm','fern','bush') else None
        if kind=='tree': tree(A_,x,y,s)
        elif kind=='palm': palm(A_,x,y,s,lean=.16 if a<.8 else -.10)
        elif kind=='fern': fern(A_,x,y,s)
        elif kind=='bush': leaves(A_,x,y-s*.55,s*1.25,s*.8,int(24+s*4.2),3.6,.08,1.15)
        elif kind=='robot': paste(P,'/tmp/gardener.npz',int(x)-46,int(y)-84,.52,1.05); continue
        elif kind=='grass':
            for _ in range(5): q=r.normal(0,.35); seg(P.I,(x+r.normal(0,3),y),(x+q*s,y-s*r.uniform(.6,1.1)),r.uniform(.2,.75))
            continue
        else:
            seg(P.I,(x,y),(x,y-s*2),.4); yy=int(y-s*2.2); flower(P.I,x,yy,s,r.uniform(.85,1.35)); cv2.circle(P.T,(int(x),yy),int(s),0,-1); continue
        P.lay(A_,A_>=0)
    # rain cloud, rain
    c=np.roll(np.load('/tmp/rainc.npy'),34,0); base=np.clip((440+5*np.sin(X*.031)+4*np.sin(X*.083)-Y)/16,0,1); al=(1-c[...,1])*base; P.T=np.clip(P.T*(1-al)+np.clip(c[...,0],0,1.3)*base*1.02+al*.03,0,1.4); P.I*=(1-al)**2; R_=L_()
    for _ in range(210): x=r.uniform(1665,2170); y=r.uniform(445,670); l=r.uniform(9,24); seg(R_,(x,y),(x-l*.10,y+l),r.uniform(.12,.55)*(1-(y-400)/420))
    P.ink(R_*(P.I<.25))
    # front of the glass, frames that stand a little off, corner posts
    A_=L_()
    for h,v,w in ((0,.95,2),(WAT,.55,1),(SB,.7,1),(ST,.7,1),(560,.5,1),(690,.32,1),(TOP,.95,2)): e(A_,(0,1,h),(1,1,h),v,w); e(A_,(1,1,h),(1,0,h),v*.8,w)
    e(A_,(0,0,TOP),(1,0,TOP),.6); e(A_,(0,0,TOP),(0,1,TOP),.6)
    for a,b,v,w in ((0,1,.85,2),(1,0,.75,2),(1,1,1.05,2),(.5,1,.30,1),(1,.5,.26,1)): e(A_,(a,b,0),(a,b,TOP),v,w)
    for dz,o in ((0,.07),(-34,.10),(-68,.13)):                      # lattice above, slightly shifted, still being drawn
        a0,a1=-o,1+o-.35; hh=TOP-18+dz*.6
        e(A_,(a0,a0,hh),(a1,a0,hh),.5); e(A_,(a0,a0,hh),(a0,a1,hh),.5); e(A_,(a1,a0,hh),(a1,a1,hh),.36); e(A_,(a0,a1,hh),(a1,a1,hh),.36)
        for q in np.linspace(a0,a1,12): e(A_,(q,a0,hh),(q,a1,hh),.22); e(A_,(a0,q,hh),(a1,q,hh),.22)
    for h in range(0,TOP+1,14): x,y=iso(1,0,h); seg(A_,(x+6,y),(x+(22 if h%70==0 else 13),y),.6 if h%70==0 else .32)     # ruler without numbers
    for h in (0,WAT,SB,ST,TOP):
        for a,b in ((0,1),(1,1),(1,0)): x,y=iso(a,b,h); cv2.rectangle(A_,(int(x)-4,int(y)-4),(int(x)+4,int(y)+4),1.2,-1)
    P.ink(A_)
def wires(P,pins):
    "from the pins of the code into the block: top pins feed the sky, middle pins the soil, low pins the sea. In the soil they become roots"
    A_=L_(); M=L_(); left=lambda h:iso(0,1,h); tg=[TOP-62,TOP-104,TOP-146]+[ST-12-i*(ST-SB-24)/6 for i in range(7)]+[WAT-26,WAT-64,WAT-102,WAT-140]
    for i,((x,y),h) in enumerate(zip(pins,tg)):
        ex,ey=left(h); dy=ey-y; g=(3+i*12 if i<3 else 3+(i-3)*15 if i<7 else 3+(9-i)*15 if i<10 else 3+(13-i)*12); mid=x+14+g; sl=min(abs(dy),ex-mid-16); pts=[(x,y),(mid,y),(mid+sl,y+np.sign(dy)*sl)]
        if sl<abs(dy): pts+=[(mid+sl,ey)]
        pts+=[(ex,ey)]; line3(M,pts,1,9); line3(A_,pts,.90,2); [cv2.circle(A_,(int(px),int(py)),4,1.1,-1,cv2.LINE_AA) for px,py in pts[1:2]]; cv2.rectangle(A_,(int(ex)-9,int(ey)-5),(int(ex)+5,int(ey)+5),1.0,-1)
        if i<3 or i>9:                                              # inside the glass: a thin probe that ends in a small ring
            q=r.uniform(.10,.24); p1=iso(q,1-q*.4,h); line3(A_,[(ex,ey),p1],.5,1); cv2.circle(A_,(int(p1[0]),int(p1[1])),6,.8,1,cv2.LINE_AA); cv2.circle(A_,(int(p1[0]),int(p1[1])),2,1.2,-1,cv2.LINE_AA); continue
        def root(t_,h,l,v,d):
            p=[iso(t_,1,h)]; a=0
            for j in range(int(l)): a=np.clip(a+r.normal(0,.5),-1.5,1.5); t_+=.0125; h=np.clip(h+a*2.1,SB+5,ST-5); p.append(iso(min(t_,.99),1,h)); (d>0 and j>4 and r.random()<.13) and root(t_,h,l*.45,v*.6,d-1)
            n=len(p); [line3(A_,p[k:k+3],v*(1-.65*k/n),2 if d>1 and k<n*.4 else 1) for k in range(0,n-1,2)]
        root(0,h,r.integers(34,72),.85,2)
    P.I=np.where(M>.4,P.I*.12,P.I); P.T=np.where(M>.4,P.T*.15,P.T); P.ink(A_)
def specimens(P):
    "three small plates at the side, each a close look at something in the picture"
    f_=lambda a,box:cv2.resize(a[box[1]:box[3],box[0]:box[2]].astype(np.float32),(84,84),interpolation=cv2.INTER_AREA); mo,_=moon(1280,720,560); A_=L_()
    w_=L_(); 
    for (x,y,im,to) in ((2428,252,f_(np.load('/tmp/hole.npy'),(600,40,1240,600))*1.3,None),(2428,372,f_(globe(),(90,20,550,480)),None),(2428,492,f_(np.maximum(np.load('/tmp/land.npy')[...,0],0),(760,180,1240,640)),None)):
        m=np.zeros((H,W),bool); m[y:y+84,x:x+84]=True; t=L_(); t[y:y+84,x:x+84]=np.clip(im,0,1.2); P.tone(np.clip(t*.95+.03,0,1.2),m); cv2.rectangle(A_,(x-5,y-5),(x+88,y+88),.75,1); cv2.rectangle(A_,(x-5,y-5),(x+88,y-1),.75,-1)
        for q in range(0,92,13): seg(A_,(x-5+q,y+89),(x-5+q,y+94),.45)
        seg(A_,(x-5,y+47),(2416,y+47),.55); seg(A_,(2416,y+47),(2408,y+55),.55); cv2.circle(A_,(2406,y+57),3,.9,-1,cv2.LINE_AA)
    P.ink(A_)
def make(out='/tmp/world.png'):
    P=Pic(); space(P); room(P); b=np.load('/tmp/bank.npy'); al=1-b[...,1]; fl=np.clip((1262+10*np.sin(X*.02)+7*np.sin(X*.053)-Y)/40,0,1); al*=fl; P.T=P.T*(1-al)+np.clip(b[...,0]*fl,0,1.25)*.80+al*.02; P.I*=(1-al)**2
    pins=window(P); block(P,pins); wires(P,pins); specimens(P)
    # a little cloud drifts in front of the chip's lower edge, so window and room are one place
    P.T=np.clip(P.T,0,1.3); D=stip(P.T); I=np.maximum(D,0)+P.I*.95
    np.save('/tmp/world.npy',I.astype(np.float32)); k=sm(985,1130,X); J=I*.62; J=.24*np.tanh(J/.24); I=J*(1-k)+I*k; Image.fromarray(phosphor(I,scan=.10)).save(out)
if __name__=='__main__': make()
