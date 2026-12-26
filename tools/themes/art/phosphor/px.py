"""px.py - a tiny pixel-art engine. Everything is drawn in whole cells with named palette colours.
No anti-aliasing, no blur, no alpha: a cell has one colour of PAL or it is empty."""
import numpy as np
from PIL import Image, ImageDraw
PAL = dict(
 # gingham ramp, palest to deepest
 r0='#FFFAFB', r1='#FFF5F8', r2='#FFEFF4', r3='#FFE7EF', r4='#FFDDE9', r5='#FFD0E1', r6='#FFC1D8', r7='#FFAFCD', r8='#FF9BC0', r9='#F985B0',
 # drawing colours
 plum='#4A1D3F', plum2='#7B3A68', hot='#F2438D', hotd='#C9246C', pink='#FF7DB0', white='#FFFFFF',
 cream='#FFF6E6', cream2='#FBE2C4', cream3='#E9B993',
 lav='#C8B6F6', lav2='#9C84E0', lavl='#E8E0FF',
 mint='#A6EACB', mint2='#58C29A', mint3='#2F8F72', mintl='#DDFaEC',
 red='#F0476A', redd='#B9264F', redl='#FF8A9C')
N = list(PAL); IX = {n:i for i,n in enumerate(N)}; E = 255
RGB = np.array([[int(h[i:i+2],16) for i in (1,3,5)] for h in PAL.values()], np.uint8)

def spline(pts, n=14):
    "closed, soft curve through the points"
    P=np.array(pts,float); out=[]
    for i in range(len(P)):
        a,b,c,d=P[i-1],P[i],P[(i+1)%len(P)],P[(i+2)%len(P)]
        for t in np.linspace(0,1,n,endpoint=False):
            out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return [tuple(p) for p in out]

class Cv:
    def __init__(s,w,h,fill=None): s.w,s.h=w,h; s.a=np.full((h,w),E if fill is None else IX[fill],np.uint8)
    def _put(s,m,c,only):
        if only is not None:
            only=[only] if isinstance(only,str) else only; m=m&np.isin(s.a,[IX[o] for o in only])
        s.a[m]=E if c is None else IX[c]; return s
    def mask_poly(s,pts):
        k=8; im=Image.new('L',(s.w*k,s.h*k)); ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in pts],fill=255)
        return np.asarray(im,float).reshape(s.h,k,s.w,k).mean((1,3))>=127
    def poly(s,pts,c,only=None): return s._put(s.mask_poly(pts),c,only)
    def blob(s,pts,c,only=None): return s.poly(spline(pts),c,only)
    def ell(s,cx,cy,rx,ry,c,only=None):
        y,x=np.mgrid[0:s.h,0:s.w]; return s._put(((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1,c,only)
    def rect(s,x,y,w,h,c,only=None):
        m=np.zeros(s.a.shape,bool); m[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True; return s._put(m,c,only)
    def rrect(s,x,y,w,h,c,r=1,only=None):
        "rectangle with stepped corners"
        cut={0:[],1:[1],2:[2,1],3:[3,2,1],4:[4,2,1,1],5:[5,3,2,1,1],6:[6,4,3,2,1,1]}[r]
        for j in range(h):
            k=min(j,h-1-j); q=cut[k] if k<len(cut) else 0; s.rect(x+q,y+j,w-2*q,1,c,only)
        return s
    def px(s,c,*pts):
        for x,y in pts:
            if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=E if c is None else IX[c]
        return s
    def line(s,x0,y0,x1,y1,c,only=None):
        n=int(np.ceil(max(abs(x1-x0),abs(y1-y0),1))); m=np.zeros(s.a.shape,bool)
        for i in range(n+1):
            x,y=int(np.floor(x0+(x1-x0)*i/n+.5)),int(np.floor(y0+(y1-y0)*i/n+.5))
            if 0<=x<s.w and 0<=y<s.h: m[y,x]=True
        return s._put(m,c,only)
    def art(s,x,y,rows,key):
        for j,r in enumerate(rows):
            for i,ch in enumerate(r):
                if ch in key: s.px(key[ch],(x+i,y+j))
        return s
    def grow(s,c,diag=False):
        "one-cell outline around everything drawn"
        f=s.a!=E; g=np.zeros_like(f); g[1:]|=f[:-1]; g[:-1]|=f[1:]; g[:,1:]|=f[:,:-1]; g[:,:-1]|=f[:,1:]
        if diag: g[1:,1:]|=f[:-1,:-1]; g[1:,:-1]|=f[:-1,1:]; g[:-1,1:]|=f[1:,:-1]; g[:-1,:-1]|=f[1:,1:]
        s.a[g&~f]=IX[c]; return s
    def blit(s,o,x,y):
        x0,y0=max(0,x),max(0,y); x1,y1=min(s.w,x+o.w),min(s.h,y+o.h)
        if x1<=x0 or y1<=y0: return s
        q=o.a[y0-y:y1-y,x0-x:x1-x]; d=s.a[y0:y1,x0:x1]; d[q!=E]=q[q!=E]; return s
    def pad(s,n):
        o=Cv(s.w+2*n,s.h+2*n); o.blit(s,n,n); return o
    def flip(s): o=Cv(s.w,s.h); o.a=s.a[:,::-1].copy(); return o
    def crop(s,x,y,w,h): o=Cv(w,h); o.a=s.a[y:y+h,x:x+w].copy(); return o
    def copy(s): o=Cv(s.w,s.h); o.a=s.a.copy(); return o
    def remap(s,d):
        o=s.copy()
        for k,v in d.items(): o.a[s.a==IX[k]]=IX[v]
        return o
    def trim(s):
        ys,xs=np.where(s.a!=E); return s.crop(xs.min(),ys.min(),xs.max()-xs.min()+1,ys.max()-ys.min()+1)
    def img(s,k=1):
        f=s.a!=E; o=np.zeros((s.h,s.w,4),np.uint8); o[f,:3]=RGB[s.a[f]]; o[f,3]=255
        return Image.fromarray(np.repeat(np.repeat(o,k,0),k,1),'RGBA')
