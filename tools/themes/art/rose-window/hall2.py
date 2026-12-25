# The cathedral around the window. Own work. x right, y away from the camera, z up. The wall with the window is y=0.
from geo import *
import geo
WX=5.6
STONE,FLOOR,WOOD,IRON,WAX,GOLD,BLACK,SILVER=1,5,6,3,7,8,9,10
def arc(c,r,a0,a1,rad,m=STONE,n=26,X=(1,0,0),Z=(0,0,1),k=8):
    X,Z=np.array(X,float),np.array(Z,float); c=np.array(c,float); p=[c+(X*cos(a)+Z*sin(a))*r for a in np.linspace(a0,a1,n)]
    for a,b in zip(p[:-1],p[1:]): tube(a,b,rad,m,k)
def pointed(A,B,h0,rads,m=STONE,k=1.0,off=(0,0,0),rise=None):
    "pointed arch between two points at height h0"
    A,B=np.array([*A,h0],float),np.array([*B,h0],float); w=np.linalg.norm(B-A); X=(B-A)/w; R=w*k; o=np.array(off,float); am=acos((R-w/2)/R)
    for rad,sh in rads:
        arc(A+X*(R)+o,R-sh,pi,pi-am,rad,m,18,X); arc(B-X*(R)+o,R-sh,0,am,rad,m,18,X)
    return h0+R*sin(am)
def column(x,y,h,r=.62,m=STONE):
    c=(x,y,0); lathe([(r*1.75,0),(r*1.75,.5),(r*1.6,.62),(r*1.6,.95),(r*1.35,1.05),(r*1.42,1.2),(r*1.2,1.32),(r*.92,1.42)],c,(0,0,1),m,8,False); lathe([(r*.86,1.3),(r*.86,h-.9)],c,(0,0,1),m,40)
    for i in range(8): a=i*pi/4+pi/8; q=(x+cos(a)*r*.98,y+sin(a)*r*.98,0); lathe([(r*.34,1.05),(r*.30,1.25),(r*.24,1.35),(r*.24,h-.85),(r*.32,h-.75),(r*.27,h-.6)],q,(0,0,1),m,14)
    lathe([(r*.95,h-.9),(r*1.05,h-.8),(r*.95,h-.7),(r*1.05,h-.45),(r*1.45,h-.12),(r*1.75,h-.05),(r*1.75,h+.12)],c,(0,0,1),m,16)
    for i in range(16): a=i*pi/8; tube((x+cos(a)*r*1.0,y+sin(a)*r*1.0,h-.68),(x+cos(a)*r*1.5,y+sin(a)*r*1.5,h-.16),.075*r/.62,m,6,.12*r/.62)

rs=np.random.default_rng(5); cand=[]
def candle(x,y,z,h,r=.055,fl=1.): lathe([(r,0),(r,h),(r*.6,h),(0,h-.02)],(x,y,z),(0,0,1),WAX,10); lathe([(0,.17*fl),(.035*fl,.05*fl),(0,0)],(x,y,z+h+.03),(0,0,1),30,8); cand.append((x,y,z+h+.12))
box((0,-20,-.5),(40,0,0),(0,24,0),(0,0,.5),FLOOR); box((0,.6,15),(40,0,0),(0,.5,0),(0,0,16),2)
O=np.load('outline.npz')
for n in O.files:
    p=O[n]; k=max(1,len(p)//120); p=p[::k]; q=np.stack([WX+p[:,0],np.full(len(p),-.03),p[:,1]],1)
    for i in range(len(q)):
        if np.linalg.norm(q[i]-q[i-1])<1.6: tube(q[i-1],q[i],.040,STONE,6)
# mullions, rings round the rose, the great arch over everything, gilded
RC,RR=12.6,4.95
for y,R_,r_ in ((-.06,RR*1.012,.085),): arc((WX,y,RC),R_,0,2*pi,r_,STONE,110,k=9)
for cx in (-3.455,-1.728,0,1.728,3.455):
    zt=RC-sqrt(RR**2-min(abs(cx),RR-.1)**2)-.05; lathe([(.15,1.4),(.15,1.6),(.075,1.75),(.075,zt-.25),(.12,zt-.12),(.12,zt)],(WX+cx,-.10,0),(0,0,1),STONE,10); lathe([(.10,zt-.95),(.15,zt-.88),(.10,zt-.8)],(WX+cx,-.10,0),(0,0,1),GOLD,10)
for s in (-1,1):
    for x,r_,m in ((5.32,.11,STONE),(5.62,.16,BLACK),(5.98,.13,STONE)): lathe([(r_*1.6,1.2),(r_*1.6,1.6),(r_,1.75),(r_,11.9),(r_*1.5,12.1)],(WX+s*x,-.16,0),(0,0,1),m,14); lathe([(r_*1.15,11.35),(r_*1.75,11.65),(r_*1.25,11.75),(r_*2.0,12.15)],(WX+s*x,-.16,0),(0,0,1),GOLD,14)
for x,r_,m in ((5.32,.11,STONE),(5.62,.16,GOLD),(5.98,.13,STONE)): pointed((WX-x,-.16),(WX+x,-.16),12.1,((r_,0),),m,k=.545)
# ledge with gold edge, dark panels below, candles on it
zl=1.12; box((WX,-.45,zl),(8.6,0,0),(0,.55,0),(0,0,.09),STONE); tube((WX-8.6,-1.0,zl),(WX+8.6,-1.0,zl),.05,GOLD,8); box((WX,-.3,.52),(8.4,0,0),(0,.42,0),(0,0,.52),BLACK)
for i in range(12): x=WX-7.7+i*1.4; box((x,-.74,.55),(.52,0,0),(0,.012,0),(0,0,.33),SILVER if i%2 else GOLD); box((x,-.755,.55),(.46,0,0),(0,.012,0),(0,0,.27),BLACK)
for i in range(30): candle(WX-8.1+i*.56+rs.normal(0,.06),-.72+rs.normal(0,.08),zl+.09,rs.uniform(.14,.5))
for i in range(3): box((WX,-2.6+i*.35,.11+i*.22),(6.6-i*.5,0,0),(0,1.5-i*.35,0),(0,0,.11),STONE)
for x0 in (WX-3.9,WX+3.9):
    y0=-2.6; lathe([(.55,.44),(.55,.50),(.16,.62),(.10,.8),(.16,1.0),(.07,1.2),(.06,2.2),(.13,2.3),(.05,2.5)],(x0,y0,0),(0,0,1),GOLD,16)
    for R_,z_,n_ in ((1.05,2.95,9),(.55,3.4,5)):
        for j in range(n_): a=pi*1.02+j/(n_-1)*pi*.96; x=x0+cos(a)*R_; tube((x0,y0,z_-R_*.55),(x,y0,z_-.05),.028,GOLD,6); lathe([(.03,-.08),(.12,0),(.12,.03)],(x,y0,z_),(0,0,1),GOLD,10); candle(x,y0,z_+.03,.34,.042)
    tube((x0,y0,2.4),(x0,y0,3.4),.05,GOLD,8)
# ---- side walls: plaster, black marble half columns with gold capitals, ledge, round arches, offerings
XL,XR=-6.6,15.8
def capital(x,y,z,r):
    lathe([(r*.98,0),(r*1.1,.08),(r*.98,.14)],(x,y,z),(0,0,1),GOLD,24); lathe([(r*.95,.1),(r*1.05,.5),(r*1.5,.98)],(x,y,z),(0,0,1),GOLD,24)
    for row,(n_,h0,h1,o) in enumerate(((10,.12,.52,.0),(10,.40,.86,pi/10))):
        for i in range(n_): a=i/n_*2*pi+o; c,s=cos(a),sin(a); tube((x+c*r*1.02,y+s*r*1.02,z+h0),(x+c*r*1.2,y+s*r*1.2,z+h1),.085*r/.5,GOLD,7,.06*r/.5); lathe([(0,.09*r/.5),(.09*r/.5,0),(0,-.09*r/.5)],(x+c*r*1.36,y+s*r*1.36,z+h1-.01),(0,0,1),GOLD,8)
    box((x,y,z+1.04),(r*1.6,0,0),(0,r*1.6,0),(0,0,.07),STONE)
def bigcol(x,y,r,h): 
    box((x,y,.55),(r*1.5,0,0),(0,r*1.5,0),(0,0,.55),STONE); box((x,y,1.14),(r*1.6,0,0),(0,r*1.6,0),(0,0,.06),GOLD); lathe([(r*1.4,1.2),(r*1.45,1.32),(r*1.2,1.42),(r*1.28,1.54),(r*1.02,1.64)],(x,y,0),(0,0,1),STONE,32); lathe([(r,1.6),(r*1.03,3.4),(r*.9,h-1.1)],(x,y,0),(0,0,1),BLACK,44); capital(x,y,h-1.1,r*.92)
Hc=8.2
def heart(c,X,Z,s,m):
    P=[]; 
    for t in np.linspace(0,2*pi,19)[:-1]: P.append(np.array(c)+X*(16*sin(t)**3)*s/17+Z*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))*s/17)
    n=np.cross(X,Z); top=np.array(c)+n*s*.28
    for a,b in zip(P,P[1:]+P[:1]): q=unit(np.cross(b-a,top-a)); q=q if np.dot(q,n)>0 else -q; tri([a,b,top],np.tile(q,(3,1)),m)
for X_ in (XL,XR):
    s=1 if X_<0 else -1; box((X_-s*.5,-14,14),(.5,0,0),(0,16,0),(0,0,14),STONE)
    ys=[-1.1,-14.6,-24.0] if X_<0 else [-1.1,-8.6,-16.1]
    for y in ys: bigcol(X_+s*.42,y,.50,Hc); box((X_+s*.3,y,Hc+.75),(.75,0,0),(0,.95,0),(0,0,.62),STONE)
    # ledge all along with rows of gold
    for z,d,h_,m in ((Hc+.10,.42,.07,GOLD),(Hc+1.40,.80,.10,STONE),(Hc+1.55,.95,.06,GOLD),(Hc+.62,.30,.42,STONE)): box((X_+s*d/2,-14,z),(d/2,0,0),(0,16,0),(0,0,h_),m)
    for i in range(110): y=-.6-i*.24; box((X_+s*.70,y,Hc+1.22),(.10,0,0),(0,.055,0),(0,0,.07),STONE)
    box((X_+s*.1,-14,.5),(.14,0,0),(0,16,0),(0,0,.5),BLACK); box((X_+s*.12,-14,1.04),(.17,0,0),(0,16,0),(0,0,.045),GOLD)
    for a,b in zip(ys[:-1],ys[1:]):
        m_=(a+b)/2; w=abs(b-a)/2-1.35
        # gold frame of a panel; in it the offerings
        for (y0,z0),(y1,z1) in (((m_-w,1.5),(m_+w,1.5)),((m_-w,1.5),(m_-w,3.55)),((m_+w,1.5),(m_+w,3.55)),((m_-w,3.55),(m_+w,3.55))): tube((X_+s*.06,y0,z0),(X_+s*.06,y1,z1),.06,GOLD,8)
        box((X_+s*.02,m_,2.52),(.03,0,0),(0,w,0),(0,0,1.02),BLACK)
        for r_ in range(6):
            for c_ in range(int(w*2/.36)):
                y=m_-w+.25+c_*.36+rs.normal(0,.03); z=1.72+r_*.33+rs.normal(0,.02); 
                if rs.random()<.10: continue
                k=rs.random(); mt=GOLD if rs.random()<.55 else SILVER; Yv=np.array([0,-1.*s,0])*1.; 
                if k<.55: heart((X_+s*.06,y,z),np.array([0,s*1.,0]),np.array([0,0,1.]),rs.uniform(.10,.15),mt)
                elif k<.8: lathe([(0,.05),(.06,.045),(.10,.0)],(X_+s*.06,y,z),(s,0,0),mt,14)
                else: box((X_+s*.07,y,z),(.012,0,0),(0,.075,0),(0,0,.115),mt)
# ---- vault: wide pointed arches with gold bosses
zs=Hc+1.6; YS=[-1.1,-10.6,-20.1]
for y in YS:
    for o,r_,m in ((-.35,.12,GOLD),(0,.34,STONE),(.35,.12,GOLD)): pointed((XL+.5,y+o),(XR-.5,y+o),zs,((r_,0),),m,k=.60)
for a,b in zip(YS[:-1],YS[1:]):
    m_=(a+b)/2; top=zs+sqrt((10.7*1.2)**2-(10.7*.2)**2)
    for (x0,y0) in ((XL+.6,a),(XR-.6,a),(XL+.6,b),(XR-.6,b)): 
        p=[np.array([x0+((XL+XR)/2-x0)*(1-cos(t)),y0+(m_-y0)*(1-cos(t)),zs+(top-zs)*sin(t)]) for t in np.linspace(0,pi/2,24)]; [tube(u,v,.15,STONE,8) for u,v in zip(p[:-1],p[1:])]; [tube(u+np.array([0,0,-.16]),v+np.array([0,0,-.16]),.05,GOLD,6) for u,v in zip(p[:-1],p[1:])]
    lathe([(0,-.5),(.4,-.3),(.6,0),(.6,.3)],((XL+XR)/2,m_,top),(0,0,1),GOLD,20)
box((4.6,-14,25),(26,0,0),(0,16,0),(0,0,.4),STONE)
# ---- chandeliers: gold arms, drops of glass, candles
def chandelier(x,y,z,k=1.):
    tube((x,y,z+1.2*k),(x,y,25),.03,IRON,6); lathe([(.05,-1.25),(.22,-1.05),(.08,-.85),(.20,-.5),(.34,-.25),(.12,.05),(.2,.4),(.07,.8),(.12,1.2)],(x,y,z),(0,0,1),GOLD,18)
    for R_,h_,n_ in ((1.75*k,-.1,12),(1.05*k,.55,8)):
        for i in range(n_):
            a=i/n_*2*pi+.1; e=np.array([cos(a),sin(a),0]); c=np.array([x,y,z]); p=[c+e*R_*t+np.array([0,0,h_-.42*sin(t*pi)*k+.05]) for t in np.linspace(.08,1,11)]; [tube(u,v,.028,GOLD,6) for u,v in zip(p[:-1],p[1:])]
            q=c+e*R_+np.array([0,0,h_+.05]); lathe([(.03,-.06),(.12,.02),(.12,.05)],q,(0,0,1),GOLD,10); candle(*q,.30,.038,.9)
            for j in range(4): tube(q+np.array([0,0,-.08-j*.11]),q+np.array([0,0,-.16-j*.11]),.030-.004*j,11,6,.012)
        for i in range(n_*5):
            a=i/(n_*5)*2*pi; b=(i+1)/(n_*5)*2*pi; sg=lambda a:-.22*k*abs(sin(a*n_/2)); P0=np.array([x+cos(a)*R_*.98,y+sin(a)*R_*.98,z+h_+sg(a)]); lathe([(0,.035),(.03,0),(0,-.05)],P0,(0,0,1),11,6)
chandelier(11.6,-5.0,9.0,.95); chandelier(-1.7,-4.2,10.2,.85)
# ---- the pews: dark wood, carved ends
for i in range(5):
    y=-6.4-i*1.9
    for x0,l in ((10.4,3.7),):
        box((x0,y,.62),(l,0,0),(0,.28,0),(0,0,.045),WOOD); box((x0,y-.32,.98),(l,0,0),(0,.04,0),(0,0,.40),WOOD); box((x0,y-.32,1.41),(l+.05,0,0),(0,.075,0),(0,0,.04),WOOD)
        for s in (-1,1): box((x0+l*s,y-.05,.62),(.07,0,0),(0,.40,0),(0,0,.62),WOOD); lathe([(0,-.09),(.26,-.09),(.26,.09),(0,.09)],(x0+l*s,y-.12,1.26),(1,0,0),WOOD,20); lathe([(0,.115),(.10,.10),(.12,.09)],(x0+l*s,y-.12,1.26),(-1 if s<0 else 1,0,0),GOLD,14)
        for j in range(5): box((x0-l*.8+j*l*.4,y-.365,.98),(l*.16,0,0),(0,.012,0),(0,0,.28),WOOD)
V=np.concatenate(geo.V); N=np.concatenate(geo.N); M=np.concatenate(geo.M); print(len(V),len(cand)); np.concatenate([V.reshape(-1,9),N.reshape(-1,9),M[:,None]],1).astype(np.float32).tofile('mesh.bin'); np.array(cand,np.float32).tofile('candles.bin')
