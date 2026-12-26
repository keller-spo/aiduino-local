"""Winter Recital, painted flat: few matte colours, dry brush, no glow."""
from layers import *
import subprocess,os
hx=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],'f4')/255
INK,CHAR,UMB,BRN,ROSE,DUST,CORAL,EMBER,HOT,CREAM,PEACH,TAN,SLATE,SLD,SLL=map(hx,'#232021 #2f2d2d #3d3534 #54413e #7b524b #9d5d52 #d85c49 #e8694a #f08a52 #efc08c #dd9f75 #a97a62 #55575f #3e4047 #72727a'.split())
yy,xx=np.mgrid[0:H,0:W].astype('f4');rng=np.random.default_rng(7)
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def grain(sx,sy,seed,o=3):
    """brush hair noise, 0..1 evenly spread; sx, sy: how long the marks are each way"""
    r=np.random.default_rng(seed);a=np.zeros((H,W),'f4');k=1
    for i in range(o):
        w,h=int(W/sx*2**i)+3,int(H/sy*2**i)+3;a+=k*cv2.resize(r.random((min(h,H),min(w,W)),dtype='f4'),(W,H),interpolation=cv2.INTER_CUBIC);k*=.6
    s=np.sort(a[::9,::9].ravel());return np.interp(a,s,np.linspace(0,1,len(s))).astype('f4')
NH=grain(110,5,1);NV=grain(5,120,2);NB=grain(38,30,3,5);NB2=grain(140,110,4,4);NF=grain(17,13,5,2);ND=grain(46,9,6,2)
def lay(o,m,col,dry=.3,n=None,soft=3.,a=1.,edge=.10):
    """one coat: the edge of the shape breaks up where the brush ran dry"""
    n=NF if n is None else n
    b=cv2.GaussianBlur(m.astype('f4'),(0,0),soft) if soft>0 else m
    k=(ss(.5-edge,.5+edge,b+(n-.5)*dry)*ss(.03,.22,b))[...,None]*a;return o*(1-k)+(col if col.ndim==3 else col)*k
def ramp(v,cols,n,dry=.16,edge=.04):
    """light to a few flat tones, with scumbled borders. cols: (threshold,colour)..."""
    o=np.broadcast_to(cols[0][1],(H,W,3)).astype('f4').copy();q=v+(n-.5)*dry
    for t,c in cols[1:]:k=ss(t-edge,t+edge,q)[...,None];o=o*(1-k)+c*k
    return o
def shape(f):
    A=L();f(A);return A.arr()
def outside():
    """sky and town: flat, upright strokes, ragged roofs"""
    y=yy+(NB2-.5)*120+(NV-.5)*70
    sky=ramp(y/700,[(0,hx('#6d4746')),(.19,hx('#87504b')),(.33,hx('#a9574c')),(.46,hx('#c95b4a')),(.60,CORAL),(.74,EMBER)],NV,.10,.035)
    sky=lay(sky,(NB2>.60)*(yy>330)*1.,HOT,.9,NV,8,.55);sky=lay(sky,(NB<.20)*(yy<520)*1.,hx('#6b4a4d'),.9,NV,7,.50);sky=lay(sky,(grain(260,26,31,3)>.80)*(yy<470)*1.,hx('#75504e'),.8,NH,5,.6)
    R=random.Random(11)
    def town(A,b,col,step,hs,w0):
        x=1150
        while x<2560:
            w=R.uniform(*w0);h=R.uniform(*hs);k=R.random()
            if k<.45:A.poly([(x,H),(x,b-h*.6),(x+w/2,b-h*1.12),(x+w,b-h*.6),(x+w,H)],col)
            elif k<.80:A.poly([(x,H),(x,b-h),(x+w,b-h),(x+w,H)],col);q=x+w*R.uniform(.2,.7);A.poly([(q,b-h),(q,b-h-22),(q+11,b-h-22),(q+11,b-h)],col)
            else:
                for i in range(4):A.poly([(x+i*w/4,b-h),(x+i*w/4,b-h-9),(x+i*w/4+w/8,b-h-9),(x+i*w/4+w/8,b-h)],col)
                A.poly([(x,H),(x,b-h),(x+w,b-h),(x+w,H)],col)
            x+=w*R.uniform(.72,1.05)
        A.poly([(1100,H),(1100,b+4),(2560,b+4),(2560,H)],col)
    w_=(1,1,1)
    _,a=shape(lambda A:town(A,592,w_,0,(18,54),(46,110)));sky=lay(sky,a[...,0],hx('#7c5a5a'),.34,NV,2.4)
    def church(A):
        x,b=1722,640;A.poly([(x,H),(x,b-170),(x+25,b-300),(x+50,b-170),(x+50,H)],w_);A.poly([(x+50,H),(x+50,b-64),(x+72,b-104),(x+150,b-104),(x+172,b-64),(x+172,H)],w_);A.line([(x+25,b-296),(x+25,b-322)],w_,3);A.line([(x+17,b-313),(x+33,b-313)],w_,3)
        x=2262;A.poly([(x,H),(x,b-120),(x+14,b-150),(x+28,b-120),(x+28,b-60),(x+110,b-60),(x+110,H)],w_)
        x=1258;A.poly([(x,H),(x,b-100),(x+60,b-100),(x+60,H)],w_);A.poly([(x+60,b-58),(x+90,b-86),(x+120,b-58),(x+120,H),(x+60,H)],w_)
    _,a=shape(church);sky=lay(sky,a[...,0],SLATE,.30,NV,2.2)
    _,a=shape(lambda A:town(A,650,w_,0,(24,58),(70,150)));sky=lay(sky,a[...,0],hx('#5d5f67'),.34,NV,2.4)
    sky=lay(sky,(NB>.72)*(yy>596)*(a[...,0]>.5),SLL,.9,NV,5,.55);sky=lay(sky,(NB2<.28)*(yy>596)*(a[...,0]>.5),SLD,.9,NV,6,.6)
    _,a=shape(lambda A:town(A,712,w_,0,(12,40),(90,170)));sky=lay(sky,a[...,0],hx('#45474f'),.34,NH,2.4)
    # snow along the roofs
    e=np.clip(a[...,0]-np.roll(a[...,0],5,0),0,1);sky=lay(sky,e,hx('#9a8f92'),.7,NH,1.6)
    def lit(A):
        for x,y,w,h in((1741,500,12,34),(1800,574,9,24),(1826,574,9,24),(1852,574,9,24),(1277,566,11,26),(1296,566,11,26),(2272,548,10,26),(2010,640,12,17),(1560,628,12,18),(1902,662,12,17),(2330,612,11,22)):
            A.c.new_path();A.c.move_to(x,y+h);A.c.line_to(x,y+w*.5);A.c.line_to(x+w/2,y);A.c.line_to(x+w,y+w*.5);A.c.line_to(x+w,y+h);A.c.close_path();A.c.set_source_rgba(1,1,1,1);A.c.fill()
    _,a=shape(lit);sky=lay(sky,cv2.GaussianBlur(a[...,0],(0,0),7)*2,DUST,.6,NF,0,.6);sky=lay(sky,a[...,0],HOT,.3,NF,.8);a2=np.roll(a[...,0],6,0)*a[...,0];sky=lay(sky,a2,CREAM,.8,NF,1,.8)
    return sky
def wobble(o,seed=6):
    """nobody rules these lines: a slow shake and a quick one"""
    r=np.random.default_rng(seed)
    def n(sc):
        a=cv2.resize(r.standard_normal((int(H/sc)+3,int(W/sc)+3),dtype='f4'),(W,H),interpolation=cv2.INTER_CUBIC);return a
    dx=n(120)*2.3+n(34)*1.25+n(13)*.55;dy=n(120)*2.3+n(34)*1.25+n(13)*.55
    return cv2.remap(o,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def flakes(o,m):
    A=L();R=random.Random(3)
    for _ in range(430):A.dot(R.uniform(1180,2420),R.uniform(100,725),R.choice([1.1,1.5,2.1,2.9]),(1,1,1),R.uniform(.35,.95),R.uniform(.8,1.2))
    return lay(o,A.arr()[1][...,0]*m,hx('#f0c8a4'),.2,NF,.5,.85)
