from painted import *
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def nz(sx,sy,seed): r=np.random.default_rng(seed); return cv2.resize(r.random((max(2,int(H/sy)),max(2,int(W/sx)))).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
def lum(e): return e@np.array([.14,.56,.30],np.float32)
def bg(h): return hexs(h)[None,None]
def tones(L,*stops): xs=[s[0] for s in stops]; cs=[hexs(s[1]) for s in stops]; return np.stack([np.interp(L,xs,[c[i] for c in cs]) for i in range(3)],-1).astype(np.float32)
def detail(e,sigma=150):
    "what is drawn, without what is bright: 0..1 everywhere in the picture"
    L=lum(e); q=lambda a:cv2.resize(cv2.GaussianBlur(cv2.resize(a,(W//8,H//8),interpolation=cv2.INTER_AREA),(0,0),sigma/8),(W,H)); m=q(L); s=np.sqrt(np.maximum(q((L-m)**2),0)); return np.clip(.42+(L-m)/(3.4*s+.012),0,1)
def under(e,lo,hi,x0=780,x1=1380,ghost=None,sigma=150,edge=None):
    "the same picture goes on under the code, in two colours that lie close together: no fade to black, no line"
    q=detail(e if ghost is None else ghost,sigma); g=bg(lo)*(1-q[...,None])+bg(hi)*q[...,None]; k=ramp(x0,x1) if edge is None else edge; return g*(1-k[...,None])+e*k[...,None]
def halfsee(p,n): cv2.imwrite(f'/tmp/w/h-{n}.png',(np.clip(cv2.resize(p,(1280,720),interpolation=cv2.INTER_AREA),0,1)*255).astype(np.uint8))
def warp(a,s,x,y,rot=0,border=cv2.BORDER_CONSTANT):
    M=cv2.getRotationMatrix2D((a.shape[1]/2,a.shape[0]/2),rot,s); M[0,2]+=x-a.shape[1]/2*(1-s); M[1,2]+=y-a.shape[0]/2*(1-s); q=int(1/s) if s<.6 else 1; a=cv2.blur(a,(q,q)) if q>1 else a; return cv2.warpAffine(a,M.astype(np.float32),(W,H),flags=cv2.INTER_LINEAR if s<1 else cv2.INTER_CUBIC,borderMode=border)
def rim(M,dx,dy,rs=(3,7,13)):
    e=np.zeros((H,W),np.float32)
    for r in rs: e+=np.clip(M-cv2.warpAffine(M,np.float32([[1,0,r*dx],[0,1,r*dy]]),(W,H)),0,1)*(.8 if r<5 else .45 if r<10 else .25)
    return np.clip(e,0,1)
