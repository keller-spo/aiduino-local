from photos3 import *
import cairocffi as cairo, math
def chip(a):
    "sets an ATmega128A (64 pins, like the pads of the photo) onto the empty gold pads of the photo"
    ox,oy=1664,1792; C=a[oy:oy+1088,ox:ox+1504].copy(); h,w=C.shape[:2]; f=C.astype(np.float32); gold=((f[...,2]>f[...,0]+28)&(f[...,2]>120)).astype(np.uint8); n,l,st,ce=cv2.connectedComponentsWithStats(cv2.morphologyEx(gold,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)))
    T,R,B,L=[np.array(p,float) for p in ((778,207),(1272,567),(709,927),(219,545))]; mid=(T+R+B+L)/4
    src=np.float32([[0,0],[1,0],[1,1],[0,1]]); M=cv2.getPerspectiveTransform(src,np.float32([L,T,R,B]))      # u from L to T, v from L to B
    P=lambda u,v: (lambda q:(q[0]/q[2],q[1]/q[2]))(M@np.array([u,v,1.])); I=np.linalg.inv(M); feet=[]
    for i in range(1,n):
        if not 700<st[i,4]<9000: continue
        q=I@np.array([ce[i][0],ce[i][1],1.]); u,v=q[0]/q[2],q[1]/q[2]
        if -.02<u<1.02 and -.20<v<-.02: feet.append((u,v,'v0'))
        elif -.02<u<1.02 and 1.02<v<1.20: feet.append((u,v,'v1'))
        elif -.02<v<1.02 and -.20<u<-.02: feet.append((u,v,'u0'))
        elif -.02<v<1.02 and 1.02<u<1.20: feet.append((u,v,'u1'))
    print('pads',{k:sum(1 for x in feet if x[2]==k) for k in ('u0','u1','v0','v1')})
    # rows as even combs, so that pads that grew together still get their pins
    pins=[]
    for k in ('u0','u1','v0','v1'):
        t=sorted((x[1] if k[0]=='u' else x[0]) for x in feet if x[2]==k); d=np.median(np.diff(t)); off=np.median([(x[0] if k[0]=='u' else x[1]) for x in feet if x[2]==k]); m=int(round((t[-1]-t[0])/d)); pins+=[(k,t[0]+(t[-1]-t[0])*i/m,off) for i in range(m+1)]; print(k,m+1,round(d,4))
    S=2; s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w*S,h*S); c=cairo.Context(s); c.scale(S,S); up=36
    def poly(pts,col): c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.set_source(col) if not isinstance(col,tuple) else c.set_source_rgba(*col); c.fill()
    def g(p,q,*st): z=cairo.LinearGradient(*p,*q); [z.add_color_stop_rgba(t,*k) for t,k in st]; return z
    e0,e1=.075,.925; shadow=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); d=cairo.Context(shadow); q=[P(.0,.0),P(1.,.0),P(1.03,1.03),P(.02,1.04)]; d.move_to(*q[0]); [d.line_to(*z) for z in q[1:]]; d.close_path(); d.set_source_rgba(0,0,0,.92); d.fill()
    order=sorted(pins,key=lambda z:{'u1':0,'v0':1,'u0':2,'v1':3}[z[0]])
    def draw(pin):
        k,t,off=pin; W=.0135; side=k[1]=='1'; e=e1 if side else e0; sg=1 if side else -1; uv=(lambda a,b:(a,b)) if k[0]=='u' else (lambda a,b:(b,a))
        A=e; K=e+sg*.055; F0=e+sg*.085; F1=off+sg*.055
        def pt(a,b,z): x,y=P(*uv(a,b)); return (x,y-z)
        q0=[pt(A,t-W,up*.55),pt(K,t-W,up*.55),pt(K,t+W,up*.55),pt(A,t+W,up*.55)]; q1=[pt(K,t-W,up*.55),pt(F0,t-W,3),pt(F0,t+W,3),pt(K,t+W,up*.55)]; q2=[pt(F0,t-W,3),pt(F1,t-W,3),pt(F1,t+W,3),pt(F0,t+W,3)]
        lit={'u1':.62,'v0':.95,'u0':.80,'v1':.70}[k]; poly(q0,(.86*lit,.85*lit,.83*lit,1)); poly(q1,(.52*lit,.50*lit,.47*lit,1)); poly(q2,g(q2[0],q2[1],(0,(.95*lit,.93*lit,.88*lit,1)),(1,(.72*lit,.68*lit,.60*lit,1)))); x=q0[0],q0[1]; c.move_to(*q0[0]); c.line_to(*q0[1]); c.line_to(*q1[1]); c.line_to(*q2[1]); c.set_source_rgba(1,1,1,.55); c.set_line_width(1.1); c.stroke()
    for p in order: 
        if p[0] in('u1','v0'): draw(p)
    def top(u,v,z=up): x,y=P(u,v); return (x,y-z)
    # body: two visible sides and the top
    b=[(e0,e0),(e1,e0),(e1,e1),(e0,e1)]; lo=lambda u,v: top(u,v,7)
    poly([lo(e0,e0),lo(e0,e1),top(e0+.012,e1-.012),top(e0+.012,e0+.012)],g(top(e0,e0),lo(e0,e1),(0,(.115,.118,.128,1)),(1,(.055,.056,.062,1)))); poly([lo(e0,e1),lo(e1,e1),top(e1-.012,e1-.012),top(e0+.012,e1-.012)],g(lo(e0,e1),lo(e1,e1),(0,(.075,.076,.084,1)),(1,(.035,.036,.040,1))))
    i=.012; Q=[top(e0+i,e0+i),top(e1-i,e0+i),top(e1-i,e1-i),top(e0+i,e1-i)]; poly(Q,g(top(.5,0),top(.4,1.),(0,(.150,.156,.175,1)),(.45,(.098,.100,.110,1)),(1,(.060,.061,.068,1)))); c.move_to(*Q[3]); [c.line_to(*z) for z in (Q[0],Q[1])]; c.set_source_rgba(.62,.66,.76,.55); c.set_line_width(1.4); c.stroke(); c.move_to(*Q[1]); [c.line_to(*z) for z in (Q[2],Q[3])]; c.set_source_rgba(.5,.5,.55,.22); c.stroke()
    for p in order:
        if p[0] in('u0','v1'): draw(p)
    # letters, burnt in by laser: drawn flat, then laid into the perspective
    D=900; t=np.zeros((D,D),np.uint8); ts=cairo.ImageSurface(cairo.FORMAT_A8,D,D); tc=cairo.Context(ts); tc.select_font_face('Liberation Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD)
    for words,size,y in (('ATMEGA',118,330),('128A-AU',118,452),('2612 A7',74,560)): tc.set_font_size(size); tc.move_to(170,y); tc.show_text(words)
    tc.new_path(); tc.arc(200,710,30,0,7); tc.fill(); ts.flush(); buf=np.frombuffer(ts.get_data(),np.uint8).reshape(D,ts.get_stride())[:,:D]
    # the letters run from left to top in the photo, like the board is printed
    H=cv2.getPerspectiveTransform(np.float32([[0,0],[D,0],[D,D],[0,D]]),np.float32([[x*S,y*S] for x,y in (top(e0,e0),top(e1,e0),top(e1,e1),top(e0,e1))])); let=cv2.warpPerspective(buf,H,(w*S,h*S),flags=cv2.INTER_AREA)
    s.flush(); o=np.frombuffer(s.get_data(),np.uint8).reshape(h*S,s.get_stride()//4,4)[:,:w*S].copy(); body=np.zeros((h*S,w*S),np.uint8); cv2.fillPoly(body,[np.int32([[x*S,y*S] for x,y in Q])],255); nz=np.random.default_rng(2).normal(0,1,(h*S,w*S)).astype(np.float32); nz=cv2.GaussianBlur(nz,(0,0),1.1)*2.6; oo=o[...,:3].astype(np.float32); oo+=((body>0)*nz*3.2)[...,None]; k=(let.astype(np.float32)/255*.74)[...,None]; oo=oo*(1-k)+np.array([158,160,162],np.float32)*k; al=o[...,3:].astype(np.float32)/255
    oo=cv2.resize(oo,(w,h),interpolation=cv2.INTER_AREA); al=cv2.resize(al,(w,h),interpolation=cv2.INTER_AREA)[...,None]; shadow.flush(); sh=np.frombuffer(shadow.get_data(),np.uint8).reshape(h,shadow.get_stride()//4,4)[:,:w,3].astype(np.float32)/255; sh=cv2.GaussianBlur(sh,(0,0),16)[...,None]
    r=C.astype(np.float32)*(1-.80*sh); r=r*(1-al)+np.clip(oo,0,255); a[oy:oy+1088,ox:ox+1504]=np.clip(r,0,255).astype(np.uint8); return a
def black():
    a=chip(load('blackpcb')); s=.62; b=lin(place(a,s,300,-735)); 
    # blue solder mask becomes matte black, the gold stays
    cool=np.clip((b[...,0]-b[...,2]*.9)/(b.max(2)+.004)*2.2+.35,0,1); cool=cv2.GaussianBlur(cool,(0,0),1.2)[...,None]; g=b.mean(2,keepdims=True); b=b*(1-cool)+cool*(g*np.array([1.06,1.0,.98],np.float32)*.62); warm=1-cool; b=b*(1+warm*np.array([-.16,.03,.12],np.float32)*.9)
    k=ramp(620,1420)[...,None]; b=b*(.085+1.10*k); b=np.clip(b*1.18,0,None); out(grain(enc(b),.004),'green-gold',q=86)
def joy():
    s=.62; X=W-int(3200*s)+40; a=place(load('joystick'),s,X,-150,soft=60); b=lin(a); k=ramp(X-20,X+300)[...,None]; base=np.array([.040,.017,.007],np.float32); Y,XX=np.mgrid[0:H,0:W].astype(np.float32); fall=np.exp(-((XX-X-200)/900)**2*.9-((Y-820)/900)**2)[...,None]; b=b*k+base*(1-k)*(.10+.55*fall); v=ramp(560,1330)[...,None]; b=(b-base*.5)*(.10+.90*v)+base*.5*(.45+.55*v); out(grain(enc(np.clip(b,0,None)*1.12),.004),'insert-coin')
def tv():
    s=.62; X=W-int(3200*s); a=load('tv'); a[3080:3150,1390:1590]=cv2.GaussianBlur(a[3080:3150,1390:1590],(0,0),25); b=lin(place(a,s,X,-880,soft=50)); k=ramp(X-10,X+260)[...,None]; b=np.maximum(b*k,np.array([.0026,.0012,.0018],np.float32)); sc=[(x*s+X,y*s-880) for x,y in ((1447,1965),(2885,1990),(2880,3108),(1450,3055))]; print([(round(x/W,4),round(y/H,4)) for x,y in sc]); out(grain(enc(b*1.5),.004),'level-one')
def shell():
    a=load('pcb'); a=cv2.resize(a,None,fx=.80,fy=.80,interpolation=cv2.INTER_AREA)
    f=1200/1500*3200/1500/ .80/ (3200/1500)*.80   # places are written in the 1500 points of my look at the photo
    z=3200*.80/1500
    for x0,y0,x1,y1 in ((545,140,795,370),(925,760,1165,920),(300,735,400,960),(85,140,200,205),(1385,285,1450,430),(1385,470,1450,615),(1010,560,1105,618),(1360,700,1450,758),(1295,930,1415,1000)):
        q=a[int(y0*z):int(y1*z),int(x0*z):int(x1*z)]; m=cv2.GaussianBlur(q,(0,0),22); n=np.random.default_rng(1).normal(0,2.2,q.shape[:2]).astype(np.float32); q[:]=np.clip(m.astype(np.float32)*.92+n[...,None],0,255)
    a=place(a,1.,0,-130); b=lin(cv2.GaussianBlur(a,(0,0),.9)); g=b.mean(2,keepdims=True); b=g+(b-g)*.80
    # the shell from the inside: posts for screws, ribs, moulded letters. White is thick.
    S=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(S); c.set_line_cap(cairo.LINE_CAP_ROUND)
    posts=[(1215,300),(2360,262),(2330,1150),(1190,1175)]
    def line(w,*p): c.set_line_width(w); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.stroke()
    line(9,(1215,300),(1215,-20)); line(9,(1190,1175),(1190,1460)); line(9,(2360,262),(2580,262)); line(9,(2330,1150),(2580,1150)); line(9,(1215,300),(1300,400),(1300,1080),(1190,1175)); line(9,(2360,262),(2230,392),(2230,1010),(2330,1150)); line(7,(-20,300),(1215,300)); line(7,(-20,1175),(1190,1175))
    c.set_line_width(12); c.arc(1765,705,300,0,7); c.stroke(); c.set_line_width(7); c.arc(1765,705,262,0,7); c.stroke()
    for i in range(24):
        t=i/24*2*math.pi; line(5,(1765+math.cos(t)*262,705+math.sin(t)*262),(1765+math.cos(t)*300,705+math.sin(t)*300))
    for x,y in posts:
        c.arc(x,y,58,0,7); c.fill()
        for i in range(4): t=math.pi/4+i*math.pi/2; line(10,(x+math.cos(t)*50,y+math.sin(t)*50),(x+math.cos(t)*120,y+math.sin(t)*120))
    c.select_font_face('Liberation Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_source_rgba(0,0,0,.42)
    c.set_font_size(54); c.move_to(1985,1262); c.show_text('>PC<'); c.set_font_size(26); c.move_to(1985,1300); c.show_text('CLEAR  VIOLET  No. 05'); c.set_font_size(26); c.move_to(1380,232); c.show_text('NO SECRETS INSIDE')
    c.set_operator(cairo.OPERATOR_CLEAR); [ (c.new_path(),c.arc(x,y,25,0,7),c.fill()) for x,y in posts]; S.flush(); h=np.frombuffer(S.get_data(),np.uint8).reshape(H,S.get_stride())[:,:W].astype(np.float32)/255
    h=cv2.GaussianBlur(h,(0,0),2.6)*.8+cv2.GaussianBlur(h,(0,0),5)*.2; gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)*1.0; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)*1.0
    Y,X=np.mgrid[0:H,0:W].astype(np.float32); b=cv2.remap(b,X+gx*26,Y+gy*26,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    T=np.array([.96,.30,.60],np.float32); o=b*(T**(1+.55*h[...,None]))*2.35                                   # BGR: violet lets blue and red pass
    lit=gx*-.62+gy*-.78; hi=np.clip(lit*2.1-.10,0,None)**1.5; lo=np.clip(-lit*1.5,0,None); o=o*(1-np.clip(lo*.55,0,.75)[...,None])+hi[...,None]*np.array([1.25,1.0,1.12],np.float32)*1.35+np.clip(lo-.12,0,None)[...,None]*np.array([.85,.22,.52],np.float32)*.9
    haze=np.array([.115,.026,.058],np.float32); o=o+haze*(.75+.8*h[...,None])
    # the room mirrors in the outside: a window, bent over the round corners
    u=(X*.92+Y*.38-1890+60*np.sin(Y/500))/1.; win=np.clip(1-np.abs(u)/150,0,1); win=np.clip(win*14,0,1)*(1-.0*u); bar=np.clip(np.abs(u+10)-9,0,1); v=win*bar*np.clip((1260-Y)/900,0,1); u2=np.clip(np.clip(1-np.abs(u-235)/34,0,1)*14,0,1); v+=u2*.7*np.clip((1100-Y)/900,0,1); o+=cv2.GaussianBlur(v.astype(np.float32),(0,0),2.2)[...,None]*np.array([.118,.100,.112],np.float32)
    # screws
    for i,(x,y) in enumerate(posts):
        d=np.hypot(X-x,Y-y); R=24; m=np.clip(R-d,0,1)[...,None]; an=np.arctan2(Y-y,X-x); br=(.42+.58*np.abs(np.cos(an*1.-.8))**3)*(.62+.38*np.clip(1-(d/R)**6,0,1)); t=i*.7+.3; p=np.abs(np.cos(t)*(X-x)+np.sin(t)*(Y-y)); q=np.abs(-np.sin(t)*(X-x)+np.cos(t)*(Y-y)); cross=((np.minimum(p,q)<3.4)&(np.maximum(p,q)<14)); br=np.where(cross,.05,br); o=o*(1-m)+m*br[...,None]*np.array([.33,.62,.90],np.float32)*.85
    k=ramp(880,1520)[...,None]; o=o*(.030+.97*k)+(1-k)*np.array([.0085,.0030,.0052],np.float32); o=o/(1+.18*o); out(grain(enc(o),.003),'see-through')
def case():
    a=load('pcb')[::-1,::-1]; a=cv2.resize(a,(1920,1280),interpolation=cv2.INTER_AREA)[100:1180]; a=cv2.GaussianBlur(a,(0,0),2.2); b=lin(a); g=b.mean(2,keepdims=True); b=(g*.6+b*.4)*np.array([1.5,.62,1.0],np.float32)*1.5+np.array([.05,.012,.026],np.float32); save(enc(b),T+'/installer/look/themes/see-through/case.webp',72); print(os.path.getsize(T+'/installer/look/themes/see-through/case.webp')//1024)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
