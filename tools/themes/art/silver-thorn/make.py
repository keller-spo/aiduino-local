"""make.py - Silver Thorn, "star holes". 2560 x 1440"""
import numpy as np,cv2
from PIL import Image
W,H=2560,1440; g=np.asarray(Image.open('grown.png').convert('L')).astype(np.float32)/255; a=cv2.resize(g,(W+2,H),interpolation=cv2.INTER_LANCZOS4)[:,-W:]; a=np.clip(a+.8*(a-cv2.GaussianBlur(a,(0,0),1.5)),0,1); a=a*.6+.4/(1+np.exp(-(a-.46)*11)); SKY=np.clip((a-.03)/.94,0,1); PX=W-736*H/940
X=np.arange(W)[None].astype(np.float32); sm=lambda p,q,x:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1)); k=H/940; ox=W-1672*k; P=lambda x,y:(ox+x*k,y*k)
def star(cn,tips,s,n=70):
    cn=np.array(cn,float); T=[np.array(t,float) for t in tips]; o=[]
    for i,(p,q) in enumerate(zip(T,T[1:]+T[:1])):
        p1,p2=cn+(p-cn)*s,cn+(q-cn)*s
        for t in np.linspace(0,1,n,endpoint=False): o.append((1-t)**3*p+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*q)
    return np.array(o)
def ring(cn,R,n,a0,seed,j=.3): q=np.random.default_rng(seed); return [(cn[0]+R*(1+q.uniform(-j,j))*np.cos(a0+2*np.pi*i/n+q.uniform(-.13,.13)),cn[1]+R*(1+q.uniform(-j,j))*np.sin(a0+2*np.pi*i/n+q.uniform(-.13,.13))) for i in range(n)]
def mask(p): m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
def rim(m,w=3.4): # chrome line just inside the shape
    d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); b=cv2.GaussianBlur(d,(0,0),2.5); gx,gy=cv2.Sobel(b,cv2.CV_32F,1,0),cv2.Sobel(b,cv2.CV_32F,0,1); n=np.hypot(gx,gy)+1e-4; f=(gx*.55+gy*.83)/n; f2=(gx*.8-gy*.6)/n; sh=np.clip(.32+.85*np.clip(f,0,1)**1.5+.75*np.clip(-f2,0,1)**5,0,1); return np.clip(w*(.55+.7*np.clip(f,0,1))+.5-d,0,1)*m*sh
def thorn(I,p,only=None,w=3.4):
    m=mask(p); r=rim(m,w); 
    if only is not None: z=(X<only).astype(np.float32); m=m*z; r=r*z
    return np.maximum(I*(1-m),r)
def ends(I): # finish the two thorns that the picture's left edge cuts off
    I=thorn(I,star(P(985,92),[P(1300,-40),P(1300,240),P(1010,420),P(800,335),P(640,120),P(800,-130)],.24),PX+12); return thorn(I,star(P(975,1035),[P(1200,900),P(1200,1200),P(800,1200),P(690,985),P(800,790)],.22),PX+12)
def save(I,n): Image.fromarray(np.clip(np.clip(I,0,1)[...,None]*np.array([240,244,249.]),0,255).astype(np.uint8)).save(f'../option-{n}-art.png')
# black room, the sky shows through star-shaped holes
def hole(N,p,v,at=None,src=None,w=3.4,edge=None):
    "at/src: which spot of the sky lands in the middle of the hole"
    S=SKY if at is None else np.roll(SKY,(int(at[1]-src[1]),int(at[0]-src[0])),(0,1)); m=mask(p); return np.maximum(N*(1-m)+S*m*v,rim(m,w)*(edge or max(v,.3)))
def bright(N,c,R,n,a0,sd,src,s=.24,j=.16): return hole(N,star(c,ring(c,R,n,a0,sd,j),s),1.,c,src,3.8)
def spark(N,x,y,R): return np.maximum(N,mask(star((x,y),[(x+R*.72,y),(x,y+R),(x-R*.72,y),(x,y-R)],.05)))
N=np.zeros((H,W),np.float32)
N=hole(N,star((760,690),[(1190,-120),(1290,600),(1235,1190),(800,1560),(395,1215),(-260,900),(-260,420),(420,-160)],.66),.115,edge=.17)
big=mask(star((2250,700),[(2900,-700),(3300,700),(2900,2100),(1660,1640),(1335,1105),(1262,655),(1395,215),(1640,-240)],.735)); N=N*(1-big)+ends(SKY)*big; N=np.maximum(N,rim(big,5.))
N=bright(N,(185,1215),265,6,.38,12,(880,420)); N=bright(N,(1168,1262),170,5,.62,4,(1640,480)); N=bright(N,(1075,104),98,6,.15,6,(2130,600),.22,.12)
for x,y,R in ((1372,378,46),(1345,888,30),(1392,1330,40),(405,1330,26),(905,96,24),(1290,190,20)): N=spark(N,x,y,R)
Image.fromarray(np.clip(np.clip(N,0,1)[...,None]*np.array([240,244,249.]),0,255).astype(np.uint8)).save('../art.png')
import os,json
im=Image.open('../art.png')
for q in range(88,30,-4):
    im.save('../art.webp',quality=q,method=6)
    if os.path.getsize('../art.webp')<900_000: break
lum=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722]); A=lum(np.asarray(Image.open('../art.webp').convert('RGB'))/255.).astype(np.float32); th=json.load(open('../theme.json')); m=float(cv2.blur(A,(5,5))[225:1040,440:1215].max())
print('quality',q,os.path.getsize('../art.webp')//1024,'KB',{n:round(float((lum(np.array([int(c[i:i+2],16) for i in (1,3,5)])/255.)+.05)/(m+.05)),1) for n,c in th['code'].items()})
