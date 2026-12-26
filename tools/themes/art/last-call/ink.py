"""Drawing kit: flat airbrushed planes, knife-edge shadows, inked contours, line-drawn city, grain. 2D only."""
import numpy as np,cv2,cairocffi as cairo
f=np.float32; W,H=3162,1655
def C(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],f)/255
BLK,WARM,SOOT=C('#050403'),C('#12100b'),C('#232030'); SKY0,SKY1=C('#26129a'),C('#3a24d2'); ULT,ULT2,ULTD=C('#3d55e6'),C('#5a7cff'),C('#2836a8'); NIGHT=C('#1a2068'); MAT=C('#467fd6'); YEL,YELH,YELD,OLV=C('#e2dc2e'),C('#f6f38a'),C('#a39f1f'),C('#5c5a12'); LIME,PALE,CYAN=C('#c6da48'),C('#e6f2a8'),C('#8ed2ee'); LINE=C('#5f86ff'); DRK,BRN,ORG=C('#160b05'),C('#4a2009'),C('#d2641c')
YY,XX=np.mgrid[0:H,0:W].astype(f)
img=np.zeros((H,W,3),f)
def new(c=BLK): img[:]=c
def mask(polys,eo=False):
    s=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(s)
    if eo: c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    for p in polys:
        c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path()
        if not eo: c.fill()
    if eo: c.fill()
    return np.ndarray((H,s.get_stride()),np.uint8,bytes(s.get_data()))[:,:W].astype(f)/255
def paint(m,col,a=1.):
    ys=np.flatnonzero(m.max(1)>0); xs=np.flatnonzero(m.max(0)>0)
    if not len(ys): return
    s=np.s_[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]; k=(m[s]*(a[s] if isinstance(a,np.ndarray) else a))[...,None]; c=col[s] if isinstance(col,np.ndarray) and col.ndim==3 else col; img[s]=img[s]*(1-k)+c*k
def ramp(t,*st):
    """colour stops (pos, colour)"""
    t=t[...,None]; o=np.broadcast_to(st[0][1],t.shape[:2]+(3,)).astype(f)
    for (a,c0),(b,c1) in zip(st[:-1],st[1:]): k=np.clip((t-a)/(b-a+1e-9),0,1); o=o*(1-k)+c1*k
    return o
def lin(p0,p1,*st): d=np.subtract(p1,p0).astype(f); return ramp(((XX-p0[0])*d[0]+(YY-p0[1])*d[1])/(d@d),*st)
def rad(c,r,*st,sy=1.): return ramp(np.hypot(XX-c[0],(YY-c[1])/sy)/r,*st)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def stroke(paths,w,col,a=1.,m=None,cap=1):
    s=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(s); c.set_line_width(w); c.set_line_cap(cap); c.set_line_join(1)
    for p in paths: c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.stroke()
    k=np.ndarray((H,s.get_stride()),np.uint8,bytes(s.get_data()))[:,:W].astype(f)/255; paint(k*m if m is not None else k,col,a)
def bez(*P,n=40):
    P=[np.array(p,float) for p in P]; o=[P[0][None]]; a=P[0]
    for i in range(1,len(P),3): b,c,d=P[i:i+3]; t=np.linspace(0,1,n)[1:,None]; o.append((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d); a=d
    return np.concatenate(o)
def smooth(P,n=12):
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(Q)-2): a,b,c,d=Q[i-1:i+3]; t=np.linspace(0,1,n,endpoint=False)[:,None]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    o=np.vstack(o+[P[-1:]]); o[:,0]=np.maximum(o[:,0],.001); return o
class Cam:
    """one-point view, verticals stay vertical"""
    def __init__(s,cx,hy,F,h): s.cx,s.hy,s.F,s.h=cx,hy,F,h
    def __call__(s,x,y,z): return (s.cx+s.F*x/z,s.hy+s.F*(s.h-y)/z)
    def at(s,sx,sy,y=0): z=s.F*(s.h-y)/(sy-s.hy); return (sx-s.cx)*z/s.F,z
    def poly(s,pts): return np.array([s(*p) for p in pts])
    def circ(s,x,y,z,r,n=90,a0=0,a1=2*np.pi): t=np.linspace(a0,a1,n); return np.array([s(x+r*np.cos(q),y,z+r*np.sin(q)) for q in t])
    def lathe(s,prof,x,z,flip=1,sh=None):
        cs=[s.circ(x+(sh[0]*y if sh is not None else 0),(0 if sh is not None else y*flip),z+(sh[1]*y if sh is not None else 0),max(r,.001),48) for r,y in prof]
        return mask([cv2.convexHull(np.vstack([a,b]).astype(f))[:,0] for a,b in zip(cs[:-1],cs[1:])])
def uv(m):
    """across the shape: -1 left edge .. 1 right edge, row by row"""
    b=m>.5; any_=b.any(1); l=np.where(any_,b.argmax(1),0).astype(f); r=np.where(any_,W-1-b[:,::-1].argmax(1),1).astype(f); c=((l+r)/2)[:,None]; h=((r-l)/2+1)[:,None]; return (XX-c)/h,h
def edge(m): return cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)
def band(d,a,b,s=.8): return np.clip((d-a)/s+.5,0,1)*np.clip((b-d)/s+.5,0,1)
def ink(m,k=1.,left=LIME,right=CYAN,glow=1.):
    """the contour: dark line, bright line, dark line, thin second line"""
    d=edge(m); u,_=uv(m); t=sm(-.55,.75,u); col=left*(1-t[...,None])+right*t[...,None]; paint(m*band(d,0,2.2*k),BLK,.92); paint(m*band(d,2.0*k,6.0*k),col,glow); paint(m*band(d,3.*k,4.6*k),PALE,.55*glow*(1-t*.6)); paint(m*band(d,6.0*k,8.2*k),BLK,.55); paint(m*band(d,8.4*k,10.2*k),col,.40*glow)
def chrome(m,soft=0.,seed=0,warm=1.):
    """black metal: hard bands of yellow-green and cyan that follow the form"""
    if m.max()<.5: return
    u,h=uv(m); y0=np.flatnonzero(m.max(1)>.5); v=(YY-y0[0])/(y0[-1]-y0[0]+1); paint(m,BLK)
    s=2.2/h; b=lambda a,c:np.clip((u-a)/s+.5,0,1)*np.clip((c-u)/s+.5,0,1)
    g=ramp((u+.93)/.27,(0,PALE),(.30,LIME),(.62,C('#5f8f6c')),(1,C('#0d1c26'))); paint(m*b(-.93,-.66),g,warm)
    paint(m*b(-.60,-.565),CYAN,.55*sm(0,.2,v)); g=ramp((u-.52)/.42,(0,C('#0b1424')),(.25,C('#2c57a8')),(.62,CYAN),(.82,PALE),(1,LIME)); paint(m*b(.56,.93),g*(.75+.25*(1-v))[...,None]); paint(m*b(.40,.44),LIME,.65*(1-sm(.45,.62,v))*sm(.02,.08,v)); paint(m*b(-.985,-.95),BLK); paint(m*b(.95,.99),BLK)
    d=edge(m); paint(m*band(d,0,1.8),BLK,.9)
def shadow(m,c0=WARM,c1=SOOT,p0=None,p1=None,a=.97): paint(m,lin(p0,p1,(0,c0),(1,c1)) if p0 else c0,a)
def caustic(m,p,rx,ry,seed=2):
    """the drink throws a scratchy amber light into its own shadow"""
    r=np.random.default_rng(seed); g=np.exp(-(((XX-p[0])/rx)**2+((YY-p[1])/ry)**2)); paint(m,ORG,(.42*g).astype(f)); L=[]
    for _ in range(150): a,b=r.normal(0,.55,2); x,y=p[0]+a*rx,p[1]+b*ry; l=r.uniform(12,60); L.append([(x,y),(x+l*.95,y-l*r.uniform(.05,.35))])
    stroke(L,2.2,C('#ff8a2e'),(.75*g).astype(f),m)
def glass(cam,out,inn,lev,x,z,k=1.,streaks=((-.80,.05,LIME,.95),(-.70,.018,PALE,.8),(.62,.035,CYAN,.8),(.74,.07,LIME,.85)),liquid=(DRK,BRN,ORG),clear=.16):
    out,inn=np.array(out,float),np.array(inn,float); M=cam.lathe(out,x,z); ty=cam(x,out[-1,1],z)[1]; by=cam(x,0,z)[1]
    paint(M,lin((0,ty),(0,by),(0,C('#6fa0ff')),(.5,C('#2b49c8')),(1,C('#4d78e8'))),clear)
    y=np.linspace(inn[0,1],lev,40); L=np.stack([np.interp(y,inn[:,1],inn[:,0]),y],1); ML=cam.lathe(L,x,z); u,_=uv(ML); u=np.clip(u,-1,1); ly=cam(x,lev,z)[1]; ry=cam(x,inn[0,1],z)[1]; v=np.clip((YY-ly)/(ry-ly+1),0,1); D,B,O=liquid
    col=ramp(np.clip(v*.75+.25*np.abs(u),0,1),(0,B*.75+D*.25),(.35,D),(.72,D*.6+B*.4),(1,B)); paint(ML,col,.97); paint(ML,O,(.62*np.exp(-((u+.72)/.11)**2)*sm(.10,.85,v)+.42*np.exp(-((u-.66)/.09)**2)*sm(.2,.9,v)+.55*np.exp(-((v-.93)/.09)**2)*(1-np.abs(u)*.6)).astype(f))
    r=np.interp(lev,inn[:,1],inn[:,0]); top=mask([cam.circ(x,lev,z,r)]); cx,cy=cam(x,lev,z); rr=cam.F*r/z; paint(top,lin((cx-rr,0),(cx+rr,0),(0,O*.55+B*.45),(.35,B),(.7,D),(1,B*.7+O*.3)),.97)
    stroke([cam.circ(x,lev,z,r)],2.6*k,O,.8); stroke([cam.circ(x,lev,z,r*.985,60,np.pi*1.06,np.pi*1.94)],2.0*k,YEL,.9)
    uo,ho=uv(M); s=1.8/ho; 
    for c,w,cl_,a in streaks: b=np.clip((uo-c+w/2)/s+.5,0,1)*np.clip((c+w/2-uo)/s+.5,0,1); vv=(YY-ty)/(by-ty); paint(M*b,cl_,(a*sm(.05,.10,vv)*(1-sm(.86,.93,vv))).astype(f))
    ink(M,k); R=out[-1,0]; t=out[-1,1]
    stroke([cam.circ(x,t,z,R)],6.0*k,BLK,.75); stroke([cam.circ(x,t,z,R*.985)],3.6*k,LIME); stroke([cam.circ(x,t,z,R*.985,50,np.pi*1.1,np.pi*1.9)],2.*k,PALE); stroke([cam.circ(x,t,z,R*.93,50,np.pi*.05,np.pi*.95)],2.2*k,CYAN,.75); return M
def city(clip,base,x0,x1,seed,dens=1.,tall=1.,a=1.):
    """pale blue line drawing on indigo"""
    r=np.random.default_rng(seed); s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s)
    for lay,(n,hh,ww) in enumerate(((13,(260,520),(60,130)),(17,(170,430),(60,120)),(15,(60,260),(70,150)))):
        for x in r.permutation(np.linspace(x0-60,x1,int(n*dens*(x1-x0)/1100)+2)+r.uniform(-18,18,int(n*dens*(x1-x0)/1100)+2)):
            w,h=r.uniform(*ww),r.uniform(*hh)*tall; y=base-h; st=int(r.integers(1,4)); body=((.20,.13,.66),(.13,.095,.50),(.045,.042,.17))[lay]; ln=((.27,.30,.90),(.33,.47,1.),(.42,.60,1.))[lay]; lv=[(x,y,w)]; yy,wd=y,w
            for _ in range(st-1): wd*=r.uniform(.5,.8); yy-=h*r.uniform(.07,.2); lv.append((x+(w-wd)/2,yy,wd))
            for X,Y,V in lv[::-1]:
                g=cairo.LinearGradient(0,Y,0,base); g.add_color_stop_rgba(0,*body,.97); g.add_color_stop_rgba(1,*[q*(.55 if lay else .9) for q in body],1); c.set_source(g); c.rectangle(X,Y,V,base-Y+400); c.fill()
                if lay==0 and r.random()<.45: continue
                c.set_source_rgba(*ln,(.55,.85,.95)[lay]); c.set_line_width((1.5,2.,2.4)[lay]); c.rectangle(X,Y,V,base-Y+400); c.stroke(); sx,sy=r.uniform(8,15),r.uniform(11,20); mode=r.integers(0,3); c.set_line_width((1.,1.5,2.)[lay]); c.set_source_rgba(*ln,(.38,.60,.75)[lay])
                m_=V*.09
                if mode<2:
                    for q in np.arange(X+m_,X+V-m_+1,sx): c.move_to(q,Y+sy*.8); c.line_to(q,base+400); c.stroke()
                if mode!=1:
                    for q in np.arange(Y+sy*.8,base+400,sy): c.move_to(X+m_,q); c.line_to(X+V-m_,q); c.stroke()
                if mode==2 and lay:
                    for q in np.arange(Y+sy*.8,base+400,sy):
                        for p in np.arange(X+m_,X+V-m_-6,sx):
                            if r.random()<.55: c.rectangle(p,q+3,sx*.55,sy*.55); c.fill()
            if r.random()<.4: X,Y,V=lv[-1]; c.set_source_rgba(*ln,.8); c.set_line_width(2); c.move_to(X+V/2,Y); c.line_to(X+V/2,Y-r.uniform(30,90)); c.stroke()
    q=np.ndarray((H,W,4),np.uint8,bytes(s.get_data())).astype(f)/255; al=q[...,3]; paint(clip*al,q[...,2::-1]/np.maximum(al,1e-3)[...,None],a)
def quiet(x0=760,x1=1420,k=.50): t=sm(x0,x1,XX); img[:]*=np.stack([(k*.92)+(1-k*.92)*t,(k*.92)+(1-k*.92)*t,(k*1.10)+(1-k*1.10)*t],-1)
def save(name,seed=1):
    o=cv2.GaussianBlur(img,(0,0),.75); r=np.random.default_rng(seed); n=cv2.GaussianBlur(r.standard_normal((H,W)).astype(f),(0,0),.85); n/=n.std(); n2=cv2.GaussianBlur(r.standard_normal((H,W)).astype(f),(0,0),2.2); n2/=n2.std(); l=o.max(-1); g=(.72*n+.45*n2)*(.008+.027*np.sqrt(np.clip(l,0,1)))
    o=np.clip(o+g[...,None]*np.array([.95,.95,1.1],f),0,1); cv2.imwrite(name,(o*255+.5).astype(np.uint8)[...,::-1])
