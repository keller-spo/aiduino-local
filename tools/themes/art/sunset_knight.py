# Medieval Night: a knight sits on a hill and looks at his castle in the last sun. Photos (knight, castle, helmets, cloud) are the base, everything is then painted.
from painted import *
from scipy.spatial import cKDTree
from photos3 import out,T
import sys
rng=np.random.default_rng(12); S=float(sys.argv[1]) if len(sys.argv)>1 else 1.   # small first
w,h=int(W*S),int(H*S); Y,X=np.mgrid[0:h,0:w].astype(np.float32); X/=S; Y/=S
def pic(n,s,x,y,rot=0,pivot=None,a=None,flags=cv2.INTER_AREA,flip=False):
    a=load(n) if a is None else a
    if flip: a=a[:,::-1]
    if rot: M=cv2.getRotationMatrix2D(pivot,rot,s); M[0,2]+=x+pivot[0]*s-pivot[0]; M[1,2]+=y+pivot[1]*s-pivot[1]
    else: M=np.float64([[s,0,x],[0,s,y]])
    k=s*S; 
    if k<.6: q=max(1,int(1/k)); a=cv2.blur(a,(q,q))
    return cv2.warpAffine(a,(M*S).astype(np.float32),(w,h),flags=cv2.INTER_LINEAR)
def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def noise(sx,sy,seed): r=np.random.default_rng(seed); return cv2.resize(r.random((max(2,int(H/sy)),max(2,int(W/sx)))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
def cutout(a,polys,band=16,it=4):
    "outline by hand, edge found by the computer"
    f=(255*np.power(a/255.,.5)).astype(np.uint8); f=cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); m=np.zeros(f.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(p,np.int32) for p in polys],255); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(band,band)); g=np.full(m.shape,cv2.GC_BGD,np.uint8); g[cv2.dilate(m,k)>0]=cv2.GC_PR_BGD; g[m>0]=cv2.GC_PR_FGD; g[cv2.erode(m,k)>0]=cv2.GC_FGD
    cv2.grabCut(f,g,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK); r=((g==1)|(g==3)).astype(np.uint8)*255; r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); r=cv2.medianBlur(r,7); return cv2.GaussianBlur(cv2.resize(r,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR),(0,0),1.6)
HELM=[(803,130),(845,148),(885,165),(945,215),(948,250),(935,285),(915,320),(905,395),(870,385),(810,350),(760,318),(715,285),(707,277),(725,235),(745,205),(775,165)]
BODY=[(945,215),(965,210),(1000,222),(1015,245),(1050,247),(1090,255),(1130,285),(1165,335),(1195,385),(1213,440),(1222,500),(1227,545),(1240,600),(1262,650),(1275,690),(1272,760),(1275,830),(1275,902),(1230,902),(1215,885),(1150,895),(1050,915),(1000,920),(925,918),(930,900),(880,895),(850,880),(838,860),(845,810),(800,795),(760,750),(735,715),(730,680),(745,668),(715,660),(690,690),(665,730),(645,730),(625,705),(605,695),(597,665),(603,635),(620,620),(655,630),(690,625),(730,590),(770,555),(806,540),(803,470),(815,395),(826,375),(870,388),(905,398),(910,330),(935,290),(948,250)]
import os
k=load('knight'); f='/home/claude/photos/knight-masks.npz'
if os.path.exists(f): z=np.load(f); mh,mb=z['h'],z['b']
else: mh=np.zeros(k.shape[:2],np.uint8); cv2.fillPoly(mh,[np.array(HELM,np.int32)*2],255); mh=cv2.GaussianBlur(cv2.erode(cv2.medianBlur(mh,9),np.ones((5,5),np.uint8)),(0,0),1.6); mb=cutout(k,[BODY],14); np.savez_compressed(f,h=mh,b=mb)
# ---------- the world: red, in steps
SX,SY,SR=1235,560,372
d=np.hypot(X-SX,Y-SY); n1=noise(420,70,3)-.5; n2=noise(150,34,5)-.5
glow=1/(1+(np.clip(d-SR,0,None)/430)**1.6); L=.030+.40*glow*(.80+.5*n1+.3*n2); L*=1-.55*smooth(250,1300,Y-560)*0
def cloud(sc,x,y,flip):
    a=load('cloudbig')[:,:,2]; q=a.copy(); yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32); win=np.minimum(1,np.minimum(np.minimum(xx,a.shape[1]-xx)/700,np.minimum(yy,a.shape[0]-yy)/300)); return pic(None,sc,x,y,a=(smooth(110,235,a.astype(np.float32))*win*win*(3-2*win)*255).astype(np.uint8),flip=flip).astype(np.float32)/255
c=np.clip(cloud(.95,980,-1260,False)+cloud(.85,-420,-1180,True)*.8+cloud(.5,1500,-420,True)*.6,0,1); streak=smooth(.50,.85,noise(620,26,77)*.6+noise(260,13,78)*.4)
L=L*(1-.50*c)+.13*c*glow; L*=1-.32*streak*smooth(700,420,np.abs(Y-SY))
# what is gone: helmets, red in red, large, behind the code too
def ghost(n,s,x,y,box,k,g=1.,flip=False,lo=.03,hi=.55):
    a=pic(n,s,x,y,flip=flip).astype(np.float32)/255; v=np.power(a@np.array([.2,.5,.3],np.float32),g); v=smooth(lo,hi,v); cx,cy,rx,ry=box; m=smooth(1.,.62,np.hypot((X-cx)/rx,(Y-cy)/ry)+.16*(noise(90,90,int(cx))-.5)); return v,m*k
for v,m in (ghost('helm1',.42,-290,-130,(420,560,760,760),1.,.75,hi=.36),ghost('helm3',.40,1640,-420,(2330,300,560,560),.95,.75,hi=.5)):
    L=L*(1-m)+(.010+.100*v)*m*(1+.8*glow)
sun=smooth(1.5,-1.5,d-SR); band=noise(900,16,8); L=L*(1-sun)+sun*(.74-.20*(Y-SY)/SR-.05*(band-.5))
red=lambda L:np.stack([np.interp(L,[0,.05,.16,.34,.60,.9],c) for c in ([.012,.014,.020,.028,.08,.30],[.006,.010,.018,.050,.20,.62],[.030,.135,.36,.66,.96,1.])],-1).astype(np.float32)
o=red(L)
# hills and the castle in front of the sun
def ridge(y0,amp,seed,col,edge,trees=0):
    global o; r=np.random.default_rng(seed); x=np.arange(w)/S; y=y0(x)+amp*(np.interp(x,np.linspace(0,W,14),r.random(14))-.5)*2+amp*.25*(np.interp(x,np.linspace(0,W,70),r.random(70))-.5)
    if trees: y-=trees*np.interp(x,np.linspace(0,W,900),r.random(900)**2.2)
    a=smooth(-1.2,1.2,Y-y[None])[...,None]; ys_=cv2.GaussianBlur(y[None].astype(np.float32),(0,0),14*S)[0]; rim=(np.exp(-np.clip(Y-ys_[None],0,None)/edge)*smooth(-1,14,Y-y[None]))[...,None]*glow[...,None]; o=o*(1-a)+(np.array(col,np.float32)+rim*np.array([.03,.10,.75],np.float32)*.55)*a
ridge(lambda x:850+0*x,26,5,(.030,.040,.30),26)
ca=load('castleh')[700:1300,900:2300]; b=lin(ca).mean(2); hz=cv2.GaussianBlur(ca,(0,0),1).astype(np.float32); sat=(hz.max(2)-hz.min(2)); m=smooth(168,140,hz[...,0])*1.;  m=cv2.medianBlur((m*255).astype(np.uint8),3); yy,xx=np.mgrid[0:600,0:1400]; m[(yy<175)]=0; m[(xx<390)&(yy<430)]=0; m[(xx>1030)&(yy<430)]=0
n_,lab,st,_=cv2.connectedComponentsWithStats((m>90).astype(np.uint8)); big=np.argmax(st[1:,4])+1; m[lab!=big]=0
s=.52; cx,cy=790,642; CA=pic(None,s,cx,cy,a=ca).astype(np.float32)/255; CM=pic(None,s,cx,cy,a=m).astype(np.float32)[...,None]/255; q=(CA.mean(2,keepdims=True)-.30)*1.; edge=np.clip(CM-np.roll(CM,(int(2*S)or 1,int(3*S)or 1),(0,1)),0,1); o=o*(1-CM)+CM*(np.array([.020,.022,.13],np.float32)+np.clip(q,0,1)*np.array([.05,.10,.62],np.float32)+edge*np.array([.05,.25,.9],np.float32))
ridge(lambda x:895+.00004*(x-1150)**2,18,9,(.018,.018,.150),20,16); ridge(lambda x:1010-.02*x+.00006*(x-1000)**2,30,14,(.012,.011,.075),24,26)
# ---------- cloth in the wind: a real sheet with folds, torn along its threads
def cloth(top,bot,seed,col,tear=.5,twist=(),n=900,k=90,threads=60):
    global o; from scipy.interpolate import CubicSpline as CS; t=np.linspace(0,1,n); f=lambda P:CS(np.linspace(0,1,len(P)),np.array(P,float))(t); A_,B_=f(top),f(bot); r=np.random.default_rng(seed); v=np.linspace(0,1,k)
    g=lambda a,b,sd:cv2.resize(np.random.default_rng(sd).random((b,a)).astype(np.float32),(n,k),interpolation=cv2.INTER_CUBIC).T
    Z=.9*np.sin(2*np.pi*(v[None]*1.5+.55*np.sin(t[:,None]*5+seed)+.35*g(6,2,seed+1)))+.45*np.sin(2*np.pi*(v[None]*4.2+1.3*g(9,2,seed+2)+t[:,None]*.8))+.22*np.sin(2*np.pi*(v[None]*9+2*g(12,3,seed+3)))
    P=A_[:,None]*(1-v[None,:,None])+B_[:,None]*v[None,:,None]; wd=np.hypot(*(A_-B_).T)[:,None]; nr=(B_-A_)/wd; P=P+nr[:,None]*(Z*wd*.030)[...,None]
    dz=np.gradient(Z,axis=1)*k/9.; lit=np.clip(.42-.10*dz,0,1); thin=np.clip(.55-.3*Z,0,1); weave=g(300,45,seed+4)*.5+g(120,90,seed+5)*.5
    # holes and torn edge: long along the threads
    e=np.minimum(v,1-v)[None]*wd/60.; rag=(.16+.75*tear*t[:,None])*(g(70,7,seed+6)**2+.55*g(260,24,seed+7)**3); keep=(e>rag)&~((g(46,12,seed+8)*.62+g(150,34,seed+9)*.38)>.86-.13*tear*t[:,None]); end=t[:,None]>(.80+.20*g(3,26,seed+10)); keep&=~end
    ss=2; q=(P*S*ss*16).astype(np.int32); x0,y0=np.floor(P.reshape(-1,2).min(0)*S).astype(int)-4; x1,y1=np.ceil(P.reshape(-1,2).max(0)*S).astype(int)+4; x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,w),min(y1,h); im=np.zeros(((y1-y0)*ss,(x1-x0)*ss,3),np.uint8); al=np.zeros(im.shape[:2],np.uint8); q=q-np.array([x0,y0])*ss*16
    cx_,cy_=P[...,0],P[...,1]; dn=np.hypot(cx_-SX,cy_-SY); nr_=np.clip(1.25-dn/1150,.10,1); on=np.clip(1-(dn-SR)/60,0,1); base=np.array(col,np.float32); rimv=np.exp(-v[None]*wd/9.)*.9
    C=base*(.25+1.5*lit*(.75+.5*weave))[...,None]*(.35+1.1*nr_)[...,None]+np.array([.04,.09,.72],np.float32)*(on*thin**2*.42+(rimv*nr_*.85))[...,None]*(.75+.5*weave)[...,None]
    C=(np.clip(C,0,1)*255).astype(np.uint8)
    for j in range(k-1):
        for i in range(n-1):
            if keep[i,j]: p=np.array([q[i,j],q[i+1,j],q[i+1,j+1],q[i,j+1]]); cv2.fillConvexPoly(im,p,C[i,j].tolist(),cv2.LINE_8,4); cv2.fillConvexPoly(al,p,255,cv2.LINE_8,4)
    # single threads that came loose
    for _ in range(threads):
        i=int(n*(r.random()**.6)*.93); s_=r.random()<.5; b=(A_ if s_ else B_)[i]; l=r.uniform(20,70)*(.5+tear); d=(A_[min(n-1,i+8)]-A_[max(0,i-8)]); d/=np.hypot(*d)+1e-6; nn=(-1 if s_ else 1)*nr[i]; u=np.linspace(0,1,9)[:,None]; L_=b+d*l*u+nn*(l*.16*u**1.7+2*np.sin(u*5+r.random()*6)); pp=((L_*S-np.array([x0,y0]))*ss*16).astype(np.int32); cv2.polylines(im,[pp],False,C[i,3].tolist(),max(1,int(2.4*S*ss*r.uniform(.4,1))),cv2.LINE_8,4); cv2.polylines(al,[pp],False,255,max(1,int(2.4*S*ss*r.uniform(.4,1))),cv2.LINE_8,4)
    im=cv2.resize(im,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)/255; al=cv2.resize(al,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255; z=o[y0:y1,x0:x1]; sh=cv2.GaussianBlur(al,(0,0),14*S)[...,None]; z*=1-.25*sh*(1-al); z[:]=z*(1-al)+im
near=lambda x,y:np.clip(1.15-np.hypot(x-SX,y-SY)/1250,.10,1)
# ---------- the ground
gx=np.arange(w)/S; r=np.random.default_rng(21); gy=1236-.05*(gx-0)+30*np.sin(gx/310+1)-70*smooth(1200,2100,gx)+8*(np.interp(gx,np.linspace(0,W,240),r.random(240))-.5)
def ground():
    global o; a=smooth(-1.5,1.5,Y-gy[None])[...,None]; t=noise(60,16,31)*.6+noise(14,7,32)*.4; dep=np.clip((Y-gy[None])/240,0,1); lit=np.exp(-dep*5)*np.clip(1.15-np.abs(X-SX)/1500,.12,1)*smooth(.35,.75,t); c=np.array([.016,.014,.050],np.float32)+lit[...,None]*np.array([.03,.10,.72],np.float32)*.75; o=o*(1-a)+c*a
def grass(n,lo,hi,seed,k=1.,dy=0):
    r=np.random.default_rng(seed); sh=4; im=np.clip(o*255,0,255).astype(np.uint8)
    for _ in range(n):
        x=r.uniform(-20,W+20); b=np.interp(x,gx,gy)+dy+r.uniform(-4,60); q=r.uniform(lo,hi); lean=-q*r.uniform(.15,.75); g=float(np.clip(1.15-abs(x-SX-150)/(1300 if x>SX else 800),.03,1))*k; hot=r.random()<.30*g; col=(np.array([.03,.12,.80]) if hot else np.array([.014,.012,.045]))*(.5+.5*r.random())*255
        p=np.array([[x+lean*t*t,b-q*t] for t in np.linspace(0,1,7)])*S; cv2.polylines(im,[(p*16).astype(np.int32)],False,col.tolist(),max(1,int(2.2*S+r.random())),cv2.LINE_AA,4)
    o[:]=im.astype(np.float32)/255
# ---------- the sword in the ground, a cross in front of the sun
def sword(x,y,L,rot):
    global o; ss=2; m=np.zeros((h*ss,w*ss),np.uint8); hi=np.zeros_like(m); c,s_=np.cos(rot),np.sin(rot); q=lambda P:[(np.array([[x+c*a-s_*b,y+s_*a+c*b] for a,b in P])*S*ss*16).astype(np.int32)]
    u=L/100
    def f(P,l=None): cv2.fillPoly(m,q(P),255,cv2.LINE_AA,4); l and cv2.fillPoly(hi,q(l),255,cv2.LINE_AA,4)
    f([(-2.9*u,0),(2.9*u,0),(2.2*u,-78*u+78*u),(2.0*u,78*u),(-2.0*u,78*u)],[(-2.9*u,1*u),(-2.1*u,1*u),(-1.5*u,78*u),(-2.0*u,78*u)]); cv2.fillPoly(hi,q([(-.5*u,3*u),(.1*u,3*u),(.1*u,60*u),(-.5*u,60*u)]),120,cv2.LINE_AA,4)
    f([(-14*u,-.6*u),(-13*u,-2.6*u),(-3*u,-2.2*u),(3*u,-2.2*u),(13*u,-2.6*u),(14*u,-.6*u),(13*u,1.2*u),(3*u,.6*u),(-3*u,.6*u),(-13*u,1.2*u)],[(-14*u,-.8*u),(-13*u,-2.6*u),(13*u,-2.6*u),(13*u,-1.9*u),(-13*u,-1.6*u)]); f([(-1.5*u,-2*u),(1.5*u,-2*u),(1.25*u,-20*u),(-1.25*u,-20*u)],[(-1.5*u,-2*u),(-.8*u,-2*u),(-.6*u,-20*u),(-1.25*u,-20*u)])
    a=np.linspace(0,2*np.pi,24); f([(3.1*u*np.cos(t),-22.4*u+3.1*u*np.sin(t)) for t in a],[(2.9*u*np.cos(t),-22.4*u+2.9*u*np.sin(t)) for t in np.linspace(2.4,4.6,9)]+[(2.0*u*np.cos(t),-22.2*u+2.0*u*np.sin(t)) for t in np.linspace(4.6,2.4,9)])
    m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)[...,None]/255.; hi=cv2.resize(hi,(w,h),interpolation=cv2.INTER_AREA)[...,None]/255.; o=o*(1-m)+m*np.array([.028,.026,.07],np.float32); o=o*(1-hi)+hi*np.array([.22,.45,1.],np.float32)
# ---------- the knight
def knight():
    global o; s=.70; x,y=560,58; b=lin(k)
    def look(a,m,rot=0,pv=None,dx=0,dy=0,g=1.):
        global o; A=pic(None,s,x+dx,y+dy,rot,pv,a=a).astype(np.float32)/255; M=pic(None,s,x+dx,y+dy,rot,pv,a=m).astype(np.float32)[...,None]/255; l=lin((A*255).astype(np.uint8)); v=l@np.array([.15,.45,.40],np.float32); v=np.clip(v*5.2*g,0,None); t=np.power(np.clip(v,0,1.6),.62)
        dark=np.stack([np.interp(t,[0,.18,.42,.70,1.,1.3],c) for c in ([.022,.050,.105,.21,.44,.75],[.017,.036,.080,.20,.55,.90],[.030,.075,.21,.52,.98,1.])],-1).astype(np.float32); own=A*np.array([.75,.6,1.35],np.float32)*1.7; c=dark*.70+own*.30
        # light of the sun on every edge that looks to it, blue-black on the other side
        e=np.zeros_like(M[...,0]); 
        for r_ in (3,7,13): sh=cv2.warpAffine(M[...,0],np.float32([[1,0,r_*S],[0,1,r_*.55*S]]),(w,h)); e+=np.clip(M[...,0]-sh,0,1)*(.8 if r_<5 else .45 if r_<10 else .25)
        c=c+np.clip(e,0,1)[...,None]*np.array([.06,.24,1.],np.float32)*(.35+.9*np.clip(t,0,1))[...,None]*1.15; e2=np.clip(M[...,0]-cv2.warpAffine(M[...,0],np.float32([[1,0,-4*S],[0,1,1*S]]),(w,h)),0,1); c=c+e2[...,None]*np.array([.10,.04,.30],np.float32)*.8; sh=cv2.GaussianBlur(M,(0,0),14*S)[...,None]; o*=1-.35*sh*(1-M); o=o*(1-M)+np.clip(c,0,1)*M
    look(k,mb); look(k,mh,-42,(1860,600),4,22,1.05)
ground(); grass(int(1100),18,60,41,.75); sword(1452,640,690,.06); grass(260,20,58,43,.9,6)
cloth([(1900,430),(1740,390),(1560,290),(1360,235),(1130,310),(900,320),(680,205),(420,185),(150,290),(-80,290)],[(1900,520),(1760,535),(1600,470),(1390,405),(1170,455),(940,480),(710,360),(450,300),(160,365),(-80,310)],7,(.085,.075,.23),.75)
cloth([(1880,500),(1720,520),(1580,560),(1440,545),(1290,470),(1120,480),(980,590)],[(1880,560),(1730,620),(1600,660),(1450,625),(1300,540),(1130,530),(980,600)],23,(.080,.070,.20),1.,threads=34)
knight()
# the hill in front of him
gy=1318-.012*gx-34*smooth(1300,2100,gx)+10*(np.interp(gx,np.linspace(0,W,200),np.random.default_rng(5).random(200))-.5); a=smooth(-1.5,1.5,Y-gy[None])[...,None]; o=o*(1-a)+np.array([.014,.010,.030],np.float32)*a
grass(2600,34,120,47,.85,8)
# sparks and dust in the light
for _ in range(0):
    x,y=rng.uniform(1100,2500),rng.uniform(250,1250); r=rng.uniform(1.6,3.6); cv2.circle(o,(int(x*S*16),int(y*S*16)),int(r*S*16),(.20,.55,1.),-1,cv2.LINE_AA,4)
o=np.clip(o,0,1); cv2.imwrite('/tmp/w/raw-sunset.png',(o*255).astype(np.uint8))
if S<1: cv2.imwrite('/tmp/w/z.png',(o*255).astype(np.uint8))
