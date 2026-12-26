"""make.py - Afterglow. One heat field, one colour ramp, one glass ball, film grain. All calculated."""
import numpy as np,cv2,json,os
from PIL import Image
W,H=2560,1440; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def field(X,Y):
    wx=X+34*np.sin(Y/330+.6)+16*np.sin(X/410+Y/270); wy=Y+30*np.sin(X/460+1.1)
    # the disc that holds the code: cool inside, sharp hot rim, soft glow outside
    d=np.hypot(wx-380,wy-770)-1180; a=np.arctan2(wy-770,wx-380); hot=np.exp(-((a+.10)/.50)**2); wide=30+165*np.exp(-((a+.05)/.42)**2)
    rim=np.where(d<0,np.exp(-(d/(9+16*hot))**2),np.exp(-(np.maximum(d,0)/wide)**1.5)); A=rim*(.20+.70*hot)
    inner=np.where(d<0,.17*np.exp(d/230)*(.45+hot),0)
    # a second, burning body rising in the lower right: black at its edge, glowing towards its heart
    e=np.hypot(wx-2560,(wy-1590)*1.04)-780; q=np.clip(-e/620,0,1); B=np.where(e<0,1-.52*sm(0,.95,q)-.0*q,0); Bo=.80*np.exp(-np.maximum(e,0)/34)*.55+.50*np.exp(-(np.maximum(e,0)/125)**1.6)
    edge=sm(-120,0,e)**1.5; B=np.where(e<0,B*(1-edge)+.70*edge,.70*np.exp(-(np.maximum(e,0)/120)**1.35))
    # a ribbon that falls in from the top right and folds behind the ball
    u=(X-1720)/840; c=560-455*np.clip(u,0,1.2)**1.55+46*np.sin(u*5.2); g=(Y-c)/np.sqrt(1+(.75*np.clip(u,0,1.2))**2); w=18+105*np.clip(u,0,1.2)**1.3; R=np.where(g<0,np.exp(-(np.abs(g)/w)**2.2),np.exp(-(np.maximum(g,0)/(w*1.9))**1.35))*(.55+.42*sm(.25,1,u))*sm(.26,.42,u)
    n=8; return np.clip((np.maximum(A,0)**n+np.maximum(B,0)**n+np.maximum(R,0)**n+(inner+1e-4)**n)**(1/n)+.055+.05*np.sin(X/620+1)*np.cos(Y/480),0,1)
T=field(X,Y)
cx,cy,r=2052.,500.,168.; u,v=(X-cx)/r,(Y-cy)/r; q=np.hypot(u,v); z=np.sqrt(np.maximum(1-q*q,0)); k=1.9-1.15*z                       # glass: the world upside down inside
S=field(cx-u*r*k*1.75,cy-v*r*k*1.75); lit=np.clip(-.35*u+.80*v,0,1); S=S*(.60+.5*z)+.46*np.clip(q,0,1)**9*lit**.8; S=np.clip(S*(1-.75*np.clip(q,0,1)**14*(1-lit)),0,1); m=np.clip((1-q)*r+.5,0,1); T=T*(1-.55*np.exp(-np.maximum(q-1,0)*7)*(q>1)*.6)*(1-m)+S*m
P=[0,.10,.20,.31,.42,.52,.62,.72,.80,.90,1]; C=np.array([[17,19,27],[14,30,37],[17,58,62],[72,98,88],[186,138,82],[255,146,64],[255,98,40],[243,42,28],[186,18,30],[62,17,29],[20,12,20]],np.float32)
rng=np.random.default_rng(4); g=rng.normal(0,1,(H,W)).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),.62); g/=g.std()
right=sm(1190,1560,X); quiet=np.minimum(T,.17+.03*np.tanh((T-.17)*6)); T2=np.where(T>.17,quiet*(1-right)+T*right,T); t=np.clip(T2+g*(.005+.007*right),0,1)
I=np.stack([np.interp(t,P,C[:,i]) for i in range(3)],-1); I=I*(1+g[...,None]*(.045+.060*right[...,None]))+g[...,None]*(1.2+1.6*right[...,None]); im=Image.fromarray(np.clip(I,0,255).astype(np.uint8)); im.save('../art.png')
for ql in range(88,30,-4):
    im.save('../art.webp',quality=ql,method=6)
    if os.path.getsize('../art.webp')<900_000: break
print('webp quality',ql,os.path.getsize('../art.webp')//1024,'KB')
th=json.load(open('../theme.json')); lum=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722]); a=np.asarray(Image.open('../art.webp').convert('RGB'))/255.; w=float(cv2.blur(lum(a).astype(np.float32),(5,5))[:,:1180].max()); print({k:round(float((lum(np.array([int(h[i:i+2],16) for i in (1,3,5)])/255.)+.05)/(w+.05)),1) for k,h in th['code'].items()})
c=th['colours']; d={k:c[k] for k in('window','panel','line','accent','text')}; d.update({k:th['code'][k] for k in('comment','keyword','type','call','string','number')}); json.dump(d,open('mock-colours.json','w'))
