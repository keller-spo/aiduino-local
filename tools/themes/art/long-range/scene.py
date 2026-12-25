# Sky, haze, steppe and far things around the dish. Own work.
import sys; sys.path.insert(0,'/home/claude/art')
from sunset_tools import *
import math
F=sys.argv[1]; w,h=int(sys.argv[2]),int(sys.argv[3]); HZ=1034.; OX=1870.; FO=1410.
a=np.fromfile(F,np.float32).reshape(h,w,6)
if w<W: a=cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)
al=np.clip(a[...,3],0,1); rgb=a[...,2::-1].copy(); lg=np.log1p(rgb*6); lg=cv2.bilateralFilter(lg.astype(np.float32),7,.22,2.2); rgb=np.expm1(lg)/6; dep=a[...,4]/np.maximum(al,1e-3); hei=a[...,5]/np.maximum(al,1e-3)
def aces(c): return np.clip(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0,1)
def fbm(sx,sy,seed,o=6,g=.55):
    s=np.zeros((H,W),np.float32); k=1.; t=0
    for i in range(o): s+=k*nz(max(2,sx/2**i),max(2,sy/2**i),seed+i*7); t+=k; k*=g
    return np.clip((s/t-.5)*1.9+.5,0,1)
C=lambda r,g,b:np.array([b,g,r],np.float32)
# --- sky: cold at the top, last light at the ground, strongest at the right where the sun went down
v=np.clip((HZ-Y)/HZ,0,1); side=.30+.70*sm(500,2500,X)
sky=C(.0045,.0125,.026)*(1-v)[...,None]+C(.0018,.0052,.0135)*v[...,None]+C(.010,.036,.046)*(np.exp(-v*3.1)*(1.1-.2*side))[...,None]
sky+=C(.62,.205,.050)*(np.exp(-v*7.0)*side)[...,None]*.62+C(.30,.085,.030)*(np.exp(-v*3.0)*side**2)[...,None]*.30
# --- the Milky Way on a canvas of its own, then turned
def turn(b): M=cv2.getRotationMatrix2D((W/2,H/2),57,1.35); M[0,2]+=-250; M[1,2]+=-190; return cv2.warpAffine(b,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
yy=(Y-H/2)/H*1.12; wob=(fbm(900,300,3,4)-.5)*.16; b0=np.exp(-((yy+wob)/.150)**2); b1=np.exp(-((yy+wob)/.060)**2); cl=fbm(420,260,11); fine=fbm(150,110,23); dust=sm(.36,.60,fbm(520,150,41)*.62+fbm(170,80,57)*.38)*np.exp(-((yy+wob*1.2+.012)/.085)**2)
gal=(b0*(.25+.9*cl**1.6)+b1*(.25+1.3*fine**2))*(1-.93*dust); core=np.exp(-((X-1500)/760)**2)
gc=C(.040,.062,.115)*gal[...,None]+C(.40,.170,.105)*(gal*b1*core*(.4+.9*fine))[...,None]+C(.17,.022,.055)*(sm(.62,.86,fbm(210,170,71))*b0*.55)[...,None]+C(.02,.10,.14)*(b0*sm(.4,.7,cl)*.5)[...,None]; gc=turn(gc.astype(np.float32)); den=turn((gal*.8+.16).astype(np.float32))
fade=(1-np.exp(-v*3.4))[...,None]; quiet=(.42+.58*sm(620,1350,X))[...,None]; sky+=np.maximum(gc,0)*fade*quiet*.92
r=np.random.default_rng(3); n=60000; sx,sy=r.uniform(0,W,n),r.uniform(0,HZ,n); st=np.zeros((H,W,3),np.float32); q=r.random(n)**-0.60*.024; keep=r.random(n)<np.clip(den[sy.astype(int),sx.astype(int)]*1.5,.10,1); tc=r.random(n)
for x,y,m,k,t in zip(sx,sy,q,keep,tc):
    if not k: continue
    c=C(1,.80,.62) if t<.25 else C(.70,.86,1.1) if t<.7 else C(1,.97,.95); i,j=int(y),int(x); st[i,j]+=c*min(m*(1. if x>1150 else .30),1.2)*2.2
s1=cv2.GaussianBlur(st,(0,0),.62)*1.7; s2=cv2.GaussianBlur(st,(0,0),2.6)*1.4; sky+=(s1+s2)*fade*np.clip(v*4,0,1)[...,None]
def spark(img,x,y,p,c,l=60):
    dx,dy=np.abs(X-x),np.abs(Y-y); g=np.exp(-(dx*dx+dy*dy)/(2*(2.2+p*1.6)**2))*1.6+np.exp(-np.hypot(dx,dy)/(9*p+3))*.34+np.exp(-dx/(l*p*.35))*np.exp(-(dy/1.3)**2)*.8+np.exp(-dy/(l*p*.35))*np.exp(-(dx/1.3)**2)*.8; img+=g[...,None]*c*p
for x,y,p,c in ((2330,330,1.05,C(.55,.85,1.2)),(1300,560,.55,C(.6,.85,1.2)),(2140,150,.45,C(1.1,.8,.55)),(2480,640,.40,C(.7,.9,1.1)),(1660,120,.38,C(1,.9,.8))): spark(sky,x,y,p,c)
o=sky; hz=C(.46,.150,.040)*side[...,None]*.66+C(.020,.034,.040)*(1-side)[...,None]
# --- dust clouds that hang low
f=fbm(900,120,91); lo=np.exp(-((Y-(HZ-95))/120)**2)*sm(.42,.78,f); o=o*(1-lo[...,None]*.55)+hz*1.05*lo[...,None]*.62
# --- far things: hills, launch towers, masts, one dish; all lost in the haze
import cairocffi as cairo
def layer(fn,mixv,blur=0):
    global o; s=cairo.ImageSurface(cairo.FORMAT_A8,W,H); g=cairo.Context(s); fn(g); s.flush(); m=np.frombuffer(s.get_data(),np.uint8).reshape(H,s.get_stride())[:,:W].astype(np.float32)/255; m=cv2.GaussianBlur(m,(0,0),blur) if blur else m; low=np.exp(-np.clip(HZ-Y,0,None)/90); k=np.clip(mixv+.35*low,0,.93)[...,None]; c=C(.0035,.0060,.0085)*(1-k)+hz*.80*k; o=o*(1-m[...,None])+c*m[...,None]
def hill(y0,amp,seed):
    def fn(g):
        r=np.random.default_rng(seed); xs=np.linspace(0,W,220); y=y0-amp*(np.interp(xs,np.linspace(0,W,9),r.random(9))*.75+np.interp(xs,np.linspace(0,W,60),r.random(60))*.25); g.move_to(0,H); [g.line_to(a,b) for a,b in zip(xs,y)]; g.line_to(W,H); g.fill()
    return fn
L=lambda g,x0,y0,x1,y1,w: (g.set_line_width(w),g.move_to(x0,y0),g.line_to(x1,y1),g.stroke())
def gantry(x,w,hh,n,arms,lw):
    def fn(g):
        b=HZ+6
        for k in (-1,-.33,.33,1): L(g,x+k*w,b,x+k*w*.86,b-hh,lw)
        for i in range(n+1):
            y=b-hh*i/n; L(g,x-w,y,x+w,y,lw*.8)
            if i<n: y2=b-hh*(i+1)/n; L(g,x-w,y,x-w*.33,y2,lw*.5); L(g,x-w*.33,y,x+w*.33,y2,lw*.5); L(g,x+w*.33,y,x+w,y2,lw*.5); L(g,x+w,y,x+w*.33,y2,lw*.5)
        for y,l in arms: L(g,x+w,b-hh*y,x+w+l,b-hh*y+3,lw*1.8); L(g,x+w,b-hh*(y-.05),x+w+l*.8,b-hh*y+3,lw*.7)
        L(g,x,b-hh,x,b-hh*1.22,lw); g.rectangle(x-w*1.5,b-hh*.08,w*3,hh*.09); g.fill()
    return fn
def pylon(xs,hh,lw):
    def fn(g):
        b=HZ+8; pts=[]
        for x,k in xs:
            q=hh*k; L(g,x-q*.12,b,x,b-q,lw*k); L(g,x+q*.12,b,x,b-q,lw*k)
            for i in range(6): y0,y1=b-q*i/6,b-q*(i+1)/6; a0,a1=q*.12*(1-i/6),q*.12*(1-(i+1)/6); L(g,x-a0,y0,x+a1,y1,lw*.45*k); L(g,x+a0,y0,x-a1,y1,lw*.45*k)
            for z,l in ((.95,.16),(.80,.22),(.66,.16)): L(g,x-q*l,b-q*z,x+q*l,b-q*z,lw*k*.9)
            pts.append((x,b,q))
        for (x0,b0,q0),(x1,b1,q1) in zip(pts[:-1],pts[1:]):
            for z,l in ((.95,.16),(.80,.22),(.66,.16)):
                for s in (-1,1): xa,ya,xb,yb=x0+s*q0*l,b0-q0*z,x1+s*q1*l,b1-q1*z; g.set_line_width(lw*.4); g.move_to(xa,ya); g.curve_to(xa+(xb-xa)*.33,ya+(yb-ya)*.33+abs(xb-xa)*.07,xa+(xb-xa)*.66,ya+(yb-ya)*.66+abs(xb-xa)*.07,xb,yb); g.stroke()
    return fn
def fardish(x,s):
    def fn(g):
        b=HZ+4; g.move_to(x-.5*s,b); g.line_to(x-.22*s,b-.75*s); g.line_to(x+.22*s,b-.75*s); g.line_to(x+.5*s,b); g.fill(); g.save(); g.translate(x,b-1.05*s); g.rotate(-.62); g.save(); g.scale(1,.42); g.arc(0,0,s,0,math.pi); g.fill(); g.restore(); L(g,-.6*s,0,0,-.62*s,s*.03); L(g,.6*s,0,0,-.62*s,s*.03); g.restore()
    return fn
layer(hill(HZ+4,74,5),.74); layer(gantry(2350,20,215,11,((.86,42),(.62,46),(.4,38)),2.2),.44); layer(gantry(2466,12,150,9,((.8,-0),),1.7),.52); layer(fardish(1030,62),.50); layer(fardish(735,38),.58); layer(hill(HZ+10,38,8),.58); layer(pylon(((60,1.25),(330,1.),(560,.80),(748,.64),(905,.5)),128,2.6),.36)
# small red lamps on the masts
for x,y in ((2350,HZ-256),(2466,HZ-177),(1030,HZ-116)): g=np.exp(-((X-x)**2+(Y-y)**2)/7.)*1.4+np.exp(-np.hypot(X-x,Y-y)/8)*.22; o+=g[...,None]*C(1.,.12,.05)
# --- the steppe
d=np.clip(Y-HZ,0,None); z=1.7*FO/np.maximum(d,1.); gx=(X-OX)*z/FO; near=np.clip(d/430,0,1)
def ground_tex(sx,sz,seed): r=np.random.default_rng(seed); t=r.random((512,512)).astype(np.float32); return cv2.remap(t,((gx/sx+20000.37)%511).astype(np.float32),((z/sz)%511).astype(np.float32),cv2.INTER_CUBIC)
t=.34*ground_tex(3.2,5,1)+.30*ground_tex(.8,1.2,2)+.36*ground_tex(.16,.30,4); t=np.clip((t-.5)*2.1+.5,0,1)*near**.35+.5*(1-near**.35); road=np.exp(-((gx-(-1.6)-(z-20)*-.035)/2.3)**2)*sm(170,40,z); puddle=sm(.50,.60,cv2.GaussianBlur(ground_tex(6,9,9),(0,0),2))*road*0
gc=(C(.020,.0125,.0085)*(.35+1.3*t)[...,None])+C(.36,.105,.022)*(np.clip(t-.40,0,1)*1.05*side)[...,None]*(.55-.25*road)[...,None]; gc=gc*(1-puddle[...,None]*.85)+(C(.030,.062,.080)+hz*.45)*puddle[...,None]*.85
fog=np.exp(-d/34.)*.90; gc=gc*(1-fog[...,None])+hz*.86*fog[...,None]; k=sm(-.7,.9,Y-HZ)[...,None]; o=o*(1-k)+gc*k
# shadow of the tower to the left
sh=np.exp(-((gx+3+(-7-(z-60))*0-(-(16))*0)/1e9)**2)*0
# --- the dish itself: haze lies deeper at the ground
hf=np.exp(-np.clip(hei,0,None)/7.5)*.34+.045; hf=np.where(dep<58,hf*.7,hf); cc=rgb*1.0; A=al[...,None]; o=o*(1-A)+(cc*(1-hf[...,None]*A)+hz*.95*hf[...,None]*A)
im=np.clip(o,0,8); gr=np.random.default_rng(8); S8=(np.clip(im,0,1)**.4545*255).astype(np.uint8); mk=np.zeros((H,W),np.uint8); cl_=np.zeros((H,W,3),np.uint8)
for _ in range(15000):
    y=HZ+14+150*gr.random()**1.1; x=gr.uniform(-20,W+20); 
    if abs(x-(OX-60-(y-HZ)*1.0))<30+(y-HZ)*1.3 and gr.random()<.8: continue
    q=(y-HZ)*gr.uniform(.10,.27)+3; ln_=gr.normal(-.25,.35); lit=gr.random()<.42*(.25+.75*min(1,max(0,(x-500)/1700))); c=(np.array([.10,.32,.95]) if lit else np.array([.09,.10,.13]))*gr.uniform(.45,1)*(255 if lit else 210); pts=(np.array([[x+ln_*q*t*t,y-q*t] for t in (0,.35,.7,1)])*16).astype(np.int32); w_=1 if y<HZ+120 else 2; cv2.polylines(cl_,[pts],False,c.tolist(),w_,cv2.LINE_AA,4); cv2.polylines(mk,[pts],False,255,w_,cv2.LINE_AA,4)
m_=(mk.astype(np.float32)/255)[...,None]; o=o*(1-m_)+m_*(cl_.astype(np.float32)/255/np.maximum(m_,.2))**2.2*.42
# --- the signal
i=np.load('/home/claude/art/sat/info.npz'); cam=np.array([-3,-66,1.7]); cz=np.array([.045,1,0]); cz/=np.linalg.norm(cz); cx=np.cross(cz,[0,0,1]); cx/=np.linalg.norm(cx); cy=np.cross(cx,cz)
def pr(p): q=p-cam; return np.array([OX+FO*q@cx/(q@cz),HZ-FO*q@cy/(q@cz)])
p0,p1=pr(i['Fp']+i['ax']*4.0),pr(i['Fp']+i['ax']*9); u=(p1-p0)/np.linalg.norm(p1-p0); end=p0+u*((p0[1]+60)/-u[1]); print('beam',p0/[W,H],end/[W,H])
s_=(X-p0[0])*u[0]+(Y-p0[1])*u[1]; e_=np.abs(-(X-p0[0])*u[1]+(Y-p0[1])*u[0]); ln=np.linalg.norm(end-p0); on=sm(-3,4,s_)*sm(ln+2,ln-2,s_); tt=np.clip(s_/ln,0,1); wd=1.8+2.8*(1-tt); bm=on*(np.exp(-(e_/wd)**2)*(.75+.5*(1-tt))+np.exp(-e_/(7+16*(1-tt)))*.17)
o+=bm[...,None]*C(.42,1.05,1.25);  g=np.exp(-np.hypot(X-p0[0],Y-p0[1])/20)*.55; o+=g[...,None]*C(.35,.9,1.1)
np.save('/tmp/w/sat-lin.npy',o.astype(np.float16))
# --- camera and paint
o=np.maximum(o,0); b=sum(cv2.GaussianBlur(np.minimum(cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA),6),(0,0),s/4)*k for s,k in ((8,.06),(30,.05),(90,.04))); o=o*.93+cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC)
o=o*(1-.70*sm(1480,700,X)[...,None]*(1-.0*v[...,None])); e=np.clip(aces(o*1.32),0,1)**(1/2.2); e=e.astype(np.float32); L=lum(e)[...,None]; e=np.clip(L+(e-L)*1.08,0,1)
np.save('/tmp/w/sat.npy',e); cv2.imwrite('/tmp/w/sat.png',(e*255).astype(np.uint8)); cv2.imwrite('/tmp/w/z.png',(cv2.resize(e,(1600,900),interpolation=cv2.INTER_AREA)*255).astype(np.uint8))
