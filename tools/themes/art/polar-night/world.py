# Lake, snowy banks, mountains and spruces. Own work. Metres; x right, y away, z up; the water is z=0.
from geo import *
import geo,cv2
from scipy.ndimage import map_coordinates
def N2(x,y,s,seed,o=5,g=.5):
    r=np.random.default_rng(seed); G=r.random((256,256)); a=0;k=1.;t=0
    for i in range(o): f=2**i/s; a=a+k*map_coordinates(G,[(y*f+i*37.3)%256,(x*f+i*91.7)%256],order=1 if s/2**i<.0 else 3,mode='wrap',prefilter=True); t+=k; k*=g
    return a/t
def land(x,y):
    r=x-(6.2+.16*y+7*(N2(x*0,y,26,3,3)-.5)*np.clip(y/20,.35,3)); l=-x-(7.6+.26*y+8*(N2(x*0+9,y,24,7,3)-.5)*np.clip(y/20,.4,3)); f=y-(104+26*(N2(x,y*0,60,11,3)-.5)); pr=4.5-np.hypot((x-22)/2.6,(y-52)/.8)*.35; return np.maximum(np.maximum(r,l),np.maximum(f,pr))
def H(x,y):
    s=land(x,y)+1.1*(N2(x,y,2.6,21,3)-.5); up=np.where(s>0,.10+.52*(1-np.exp(-np.clip(s,0,99)/.55))+.95*(1-np.exp(-np.clip(s,0,99)/6))+.035*np.clip(s,0,200),-.6); lum=.75*(N2(x,y,5.5,33,4)-.5)+.34*(N2(x,y,1.7,44,3)-.5); return np.where(s>0,up+lum*np.clip(s/1.5,0,1),-.6)
def mesh(x,y,Z,m):
    P=np.stack([np.broadcast_to(x[None],Z.shape),np.broadcast_to(y[:,None],Z.shape),Z],-1); gy,gx=np.gradient(Z,y,x); n=np.dstack([-gx,-gy,np.ones_like(Z)]); n/=np.linalg.norm(n,axis=2)[...,None]; a,b,c,d=(slice(None,-1),slice(None,-1)),(slice(None,-1),slice(1,None)),(slice(1,None),slice(1,None)),(slice(1,None),slice(None,-1)); keep=(np.maximum.reduce([Z[a],Z[b],Z[c],Z[d]])>-.55).ravel()
    A=np.stack([P[a],P[b],P[c]],2).reshape(-1,3,3)[keep]; B=np.stack([P[a],P[c],P[d]],2).reshape(-1,3,3)[keep]; nA=np.stack([n[a],n[b],n[c]],2).reshape(-1,3,3)[keep]; nB=np.stack([n[a],n[c],n[d]],2).reshape(-1,3,3)[keep]; tri(np.concatenate([A,B]),np.concatenate([nA,nB]),m)
def grid(x0,x1,y0,y1,s): x,y=np.arange(x0,x1+s,s),np.arange(y0,y1+s,s); X,Y=np.meshgrid(x,y); mesh(x,y,H(X,Y),1)
grid(-26,26,5,42,.14); grid(-70,-26,5,42,.6); grid(26,70,5,42,.6); grid(-110,130,42,240,.8)
# mountains: ridges with snow, rock where it is steep
x=np.arange(-1700,1701,5.); y=np.arange(240,2300,5.); X,Y=np.meshgrid(x,y); wx=X+150*(N2(X,Y,260,51,3)-.5); wy=Y+150*(N2(X,Y,260,52,3)-.5); rid=0;k=1.;w=1.
for i in range(8): n=1-np.abs(2*N2(wx,wy,520/2**i,260+i,3)-1); n=np.clip(n,0,1)**1.7; rid=rid+n*k*w; w=np.clip(n*1.5,0,1); k*=.5
big=np.exp(-((X+430)/520)**2)*.85+np.exp(-((X-700)/420)**2)*1.10+np.exp(-((X-60)/260)**2)*.42+.22; M_=8+np.clip((Y-260)/900,0,1)**1.1*150*big*(.14+.74*rid**1.2)*np.clip((2350-Y)/500,0,1); from scipy.ndimage import gaussian_filter as gf; M_=gf(M_,.6); mesh(x,y,M_,4)
base=len(geo.V); W=(np.concatenate(geo.V),np.concatenate(geo.N),np.concatenate(geo.M)); 
# ---- spruces, height 1
trees=[]
for v in range(6):
    geo.V.clear(); geo.N.clear(); geo.M.clear(); r=np.random.default_rng(100+v); tube((0,0,-.05),(0,0,.99),.0125,3,7,.0015); nl=int(r.integers(25,31)); full=r.uniform(.150,.195); snow=r.uniform(.75,1.)
    for i in range(nl):
        t=(i+.3*r.random())/nl; z0=.07+.90*t; R_=full*(1-t)**.80*(.86+.28*r.random())+.012; nb=int(9-5*t+r.integers(0,2))
        for b in range(nb):
            a=2*pi*(b+.55*r.random())/nb+i*2.4; l=R_*r.uniform(.78,1.12); e=np.array([cos(a),sin(a),0]); s=np.array([-sin(a),cos(a),0]); up=.10*l*(t*3-.2); dr=l*r.uniform(.42,.66)*(1-.55*t); U=np.linspace(0,1,7); sp=[np.array([0,0,z0])+e*l*u+np.array([0,0,up*u-dr*u**1.8]) for u in U]; wd=lambda u:l*.30*(sin(pi*min(1,u*.93+.07))**.7)*(1-.35*u)+.002
            L=[p-s*wd(u)-np.array([0,0,.10*l*sin(pi*u)]) for p,u in zip(sp,U)]; Q=[p+s*wd(u)-np.array([0,0,.10*l*sin(pi*u)]) for p,u in zip(sp,U)]
            for k in range(6):   # needles: a flat fan with hanging teeth
                for A_,B_,C_,D_ in ((sp[k],sp[k+1],Q[k+1],Q[k]),(sp[k+1],sp[k],L[k],L[k+1])): n=unit(np.cross(B_-A_,D_-A_)+1e-9); n=n if n[2]>0 else -n; tri([A_,B_,C_,A_,C_,D_],np.tile(n,(6,1)),2)
                for E_ in (L,Q):
                    for h in (.25,.75): c=E_[k]*(1-h)+E_[k+1]*h; q=l*r.uniform(.07,.15); tri([c-e*l*.045,c+e*l*.045,c+np.array([0,0,-q])+e*l*.02],np.tile(unit(s+np.array([0,0,.3])),(3,1)),2)
            if r.random()<snow:   # snow lies on it, thick in the middle, round at the edge
                nu,nv=7,5; ka=r.uniform(.72,.98); th=l*r.uniform(.10,.17); G=np.zeros((nu,nv,3)); 
                for iu in range(nu):
                    u=.10+(ka-.10)*iu/(nu-1); f=u*6; k=min(5,int(f)); f-=k; c=sp[k]*(1-f)+sp[k+1]*f; ww=wd(u)*1.03*(1 if 0<iu<nu-1 else .45)
                    for iv in range(nv): q=iv/(nv-1)*2-1; G[iu,iv]=c+s*ww*q+np.array([0,0,-.10*l*sin(pi*u)*q*q+th*(1-q**4)**.5*(sin(pi*(iu+.35)/(nu-.3))**.5)*(.8+.4*r.random())-.004])
                gu=np.gradient(G,axis=0); gv=np.gradient(G,axis=1); nn=np.cross(gu,gv); nn/=np.linalg.norm(nn,axis=2)[...,None]+1e-9; nn=nn*np.sign(nn[...,2:]+1e-9)
                A=np.stack([G[:-1,:-1],G[1:,:-1],G[1:,1:]],2).reshape(-1,3,3); B=np.stack([G[:-1,:-1],G[1:,1:],G[:-1,1:]],2).reshape(-1,3,3); nA=np.stack([nn[:-1,:-1],nn[1:,:-1],nn[1:,1:]],2).reshape(-1,3,3); nB=np.stack([nn[:-1,:-1],nn[1:,1:],nn[:-1,1:]],2).reshape(-1,3,3); tri(np.concatenate([A,B]),np.concatenate([nA,nB]),5)
    trees.append((np.concatenate(geo.V),np.concatenate(geo.N),np.concatenate(geo.M)))
sets=[W]+trees; f=open('mesh.bin','wb'); np.array([len(sets)]+[len(q[0]) for q in sets],np.int32).tofile(f)
for a,b,c in sets: np.concatenate([a.reshape(-1,9),b.reshape(-1,9),c[:,None]],1).astype(np.float32).tofile(f)
# where they stand
r=np.random.default_rng(6); I=[]
def put(x,y,h,k=None):
    z=float(H(np.array([[x]],float),np.array([[y]],float))[0,0]); 
    if z>.12: I.append((x,y,z-.12,h,r.uniform(0,6.28),(k if k is not None else r.integers(0,6))+1))
for x,y,h,k in ((11.6,20.5,11.8,0),(14.6,23.5,14.0,1),(17.6,20.0,12.2,3),(16.6,31,13.2,5),(20.5,27,14.2,0),(12.6,16.4,4.4,2),(9.4,21.5,2.4,4),(15.4,17.0,6.4,5),(-13.4,22.5,11.6,1),(-16.5,20.0,13.2,3),(-15.2,27.5,12.2,5),(-19.8,26.0,14.8,0),(-12.4,29.5,8.4,2),(-11.4,18.2,4.2,4),(-20.5,34,13.6,1),(-24,30,14.4,4)): put(x,y,h,k)
n=0
while n<1500:
    y=r.uniform(33,238)**1.; x=r.uniform(-1.15,1.15)*(20+y*.92); s=float(land(np.array([[x]],float),np.array([[y]],float))[0,0])
    if s<2.0 or r.random()>min(1,.25+s/16): continue
    put(x,y,r.uniform(6,13.5)*(.55 if s<5 else 1)); n+=1
np.array(I,np.float32).tofile('inst.bin'); print([len(q[0]) for q in sets],len(I))
