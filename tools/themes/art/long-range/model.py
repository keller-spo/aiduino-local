# The big dish as a 3D model: every beam, panel and railing. Own work. Metres, z is up, the camera looks along +y.
import numpy as np
from math import *
rng=np.random.default_rng(7); V=[];N=[];M=[]
def tri(P,n,m):
    V.append(np.asarray(P,np.float32).reshape(-1,3,3)); N.append(np.asarray(n,np.float32).reshape(-1,3,3)); k=len(V[-1]); m=np.broadcast_to(np.asarray(m,np.float32),(k,)) ; M.append(m)
unit=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def tube(a,b,r,m=1,k=7,r2=None):
    a,b=np.asarray(a,float),np.asarray(b,float); d=b-a; L=np.linalg.norm(d)
    if L<1e-4: return
    d/=L; u=unit(np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0])); w=np.cross(d,u); t=np.arange(k+1)/k*2*pi; n=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w; A=a+n*r; B=b+n*(r if r2 is None else r2)
    P=np.concatenate([np.stack([A[:-1],B[:-1],B[1:]],1),np.stack([A[:-1],B[1:],A[1:]],1)]); Q=np.concatenate([np.stack([n[:-1],n[:-1],n[1:]],1),np.stack([n[:-1],n[1:],n[1:]],1)]); tri(P,Q,m)
def box(c,X,Y,Z,m=1,taper=1.):
    c=np.asarray(c,float); X,Y,Z=[np.asarray(q,float) for q in (X,Y,Z)]; p=lambda i,j,k:c+(X*i+Y*j)*(taper if k>0 else 1)+Z*k
    for q in ([(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1)],[(1,1,-1),(-1,1,-1),(-1,1,1),(1,1,1)],[(1,-1,-1),(1,1,-1),(1,1,1),(1,-1,1)],[(-1,1,-1),(-1,-1,-1),(-1,-1,1),(-1,1,1)],[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)],[(-1,1,-1),(1,1,-1),(1,-1,-1),(-1,-1,-1)]):
        a,b,d,e=[p(*z) for z in q]; n=unit(np.cross(b-a,d-a)); 
        if np.dot(n,(a+d)/2-c)<0: n=-n
        tri([a,b,d,a,d,e],np.tile(n,(6,1)),m)
def lathe(prof,c,ax,m=1,k=72,smooth=True):
    ax=unit(ax); u=unit(np.cross(ax,[1,0,0] if abs(ax[0])<.9 else [0,1,0])); w=np.cross(ax,u); t=np.arange(k+1)/k*2*pi; e=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w; c=np.asarray(c,float)
    for (r0,z0),(r1,z1) in zip(prof[:-1],prof[1:]):
        A=c+e*r0+ax*z0; B=c+e*r1+ax*z1; q=np.array([z1-z0,-(r1-r0)]); q/=np.hypot(*q)+1e-9; n=e*q[0]+ax*q[1]
        if not smooth: n2=(n[:-1]+n[1:])/2; n2/=np.linalg.norm(n2,axis=1)[:,None]; Q=np.stack([n2,n2,n2],1); Q=np.concatenate([Q,Q])
        else: Q=np.concatenate([np.stack([n[:-1],n[:-1],n[1:]],1),np.stack([n[:-1],n[1:],n[1:]],1)])
        tri(np.concatenate([np.stack([A[:-1],B[:-1],B[1:]],1),np.stack([A[:-1],B[1:],A[1:]],1)]),Q,m)
def rail(pts,h=1.1,close=False,up=(0,0,1),step=1.3):
    up=np.asarray(up,float); P=[np.asarray(p,float) for p in pts]+([np.asarray(pts[0],float)] if close else [])
    for a,b in zip(P[:-1],P[1:]):
        for q in (.5,1.): tube(a+up*h*q,b+up*h*q,.035,3,5)
        n=max(1,int(np.linalg.norm(b-a)/step))
        for i in range(n+1): p=a+(b-a)*i/n; tube(p,p+up*h,.035,3,5)
def truss(a,b,w,h,X,Z,n,r=.07,m=1):
    "a box beam made of rods"
    a,b=np.asarray(a,float),np.asarray(b,float); X=unit(X)*w/2; Z=unit(Z)*h/2; c=[X+Z,X-Z,-X-Z,-X+Z]
    for q in c: tube(a+q,b+q,r,m)
    for i in range(n):
        p,q=a+(b-a)*i/n,a+(b-a)*(i+1)/n
        for j in range(4): tube(p+c[j],q+c[(j+1)%4],r*.6,m,5); tube(p+c[j],p+c[(j+1)%4],r*.6,m,5)
# ---- the dish
ax=unit((-.57,-.56,.60)); hub=np.array([0.,0.,23.]); side=unit(np.cross([0,0,1],ax)); upv=np.cross(ax,side); R=16.; F=12.4; C0=hub+ax*3.4
z=lambda r:r*r/(4*F)
D=lambda r,t,h=0.:C0+(side*cos(t)+upv*sin(t))*r+ax*(z(r)+h)
def dn(r,t): return unit(ax-(side*cos(t)+upv*sin(t))*(r/(2*F)))
rings=[1.6,4.8,8.0,11.0,13.6,16.0]; secs=[16,32,32,32,64]
for i,(r0,r1) in enumerate(zip(rings[:-1],rings[1:])):
    K=secs[i]
    for s in range(K):
        t0,t1=2*pi*s/K,2*pi*(s+1)/K; g=.035; lift=rng.normal(0,.012); tone=rng.random(); gone=rng.random()<(.022 if i>0 else 0); sr=np.linspace(r0+g,r1-g,5); 
        if gone: continue
        st=lambda r:np.linspace(t0+g/r,t1-g/r,7 if K<40 else 4)
        for a,b in zip(sr[:-1],sr[1:]):
            A,B=st(a),st(b)
            for j in range(len(A)-1):
                q=[(a,A[j]),(b,B[j]),(b,B[j+1]),(a,A[j+1])]; P=[D(r,t,lift) for r,t in q]; n=[dn(r,t) for r,t in q]; tri([P[0],P[1],P[2],P[0],P[2],P[3]],[n[0],n[1],n[2],n[0],n[2],n[3]],10+tone*.9); P=[D(r,t,lift-.07) for r,t in q]; n=[-x for x in n]; tri([P[0],P[1],P[2],P[0],P[2],P[3]],[n[0],n[1],n[2],n[0],n[2],n[3]],20+tone*.9)
# rim
for s in range(192):
    t0,t1=2*pi*s/192,2*pi*(s+1)/192; tube(D(R+.02,t0,.05),D(R+.02,t1,.05),.13,1,7)
# frame behind: ribs that get thin to the outside, rings, braces
back=lambda r:-.35-2.6*(1-(r/R)**1.35)-.5
rr=[2.2,4.8,8.0,11.0,13.6,15.9]
for s in range(32):
    t=2*pi*s/32; big=s%2==0; w=.075 if big else .055
    for a,b in zip(rr[:-1],rr[1:]):
        tube(D(a,t,-.22),D(b,t,-.22),w); tube(D(a,t,back(a)),D(b,t,back(b)),w); tube(D(a,t,back(a)),D(b,t,-.22),w*.7,1,5); tube(D(a,t,-.22),D(b,t,back(b)),w*.5,1,5); tube(D(b,t,-.22),D(b,t,back(b)),w*.8,1,5)
    t2=2*pi*(s+1)/32
    for r in rr[1:]:
        tube(D(r,t,back(r)),D(r,t2,back(r)),.055,1,6); tube(D(r,t,-.22),D(r,t2,-.22),.05,1,6); tube(D(r,t,-.22),D(r,t2,back(r)),.035,1,5)
    for a,b in zip(rr[1:-1],rr[2:]): tube(D(a,t,back(a)),D(b,t2,back(b)),.04,1,5); tube(D(a,t2,back(a)),D(b,t,back(b)),.03,1,5)
# hub, focus cabin on four legs, small mirror cone
lathe([(1.6,.0),(1.6,-2.9),(2.6,-3.3),(2.6,-4.2),(1.2,-4.6),(0,-4.6)],C0+ax*.1,ax,2); lathe([(0,2.1),(.35,2.05),(.55,1.6),(.8,.5),(1.2,.25),(1.55,.2),(1.6,-.1)],C0,ax,2)
Fp=C0+ax*(F-.4)
for s in range(4):
    t=pi/4+s*pi/2+.12; a,b=D(10.6,t,.05),Fp-ax*.9+(side*cos(t)+upv*sin(t))*.75; e=side*cos(t)+upv*sin(t); f=-side*sin(t)+upv*cos(t); truss(a,b,.42,.42,f,np.cross(unit(b-a),f),13,.045,1)
box(Fp,side*.95,upv*.95,ax*.95,2); box(Fp+ax*1.05,side*1.1,upv*1.1,ax*.09,1); lathe([(.75,-1.7),(.42,-.95)],Fp,ax,1,24); rail([Fp+ax*1.1+side*x+upv*y for x,y in ((-1.05,-1.05),(1.05,-1.05),(1.05,1.05),(-1.05,1.05))],.75,True,ax,.7); tube(Fp+ax*1.1,Fp+ax*3.0,.07,1); tube(Fp+ax*3.0,Fp+ax*4.0,.035,1); lathe([(0,.16),(.16,0),(0,-.16)],Fp+ax*1.95+side*1.05,ax,30,12)
# ---- the mount: elevation axis along `side` turned level
sd=unit((side[0],side[1],0)); fw=unit(np.cross(sd,[0,0,1])); fw=fw if np.dot(fw,ax)>0 else -fw; U=np.array([0,0,1.])
# cradle behind the dish: heavy box frame, gear arc, counterweights
b1=np.cross(sd,ax); b1=unit(b1)
for s in (-1,1):
    e=sd*s; q=lambda x,h:hub+e*4.3+ax*h+b1*x
    for a,b,r in (((-6.4,1.4),(6.4,1.4),.26),((-6.4,1.4),(0,-5.2),.26),((6.4,1.4),(0,-5.2),.26),((-3.2,1.4),(-1.6,-2.6),.15),((3.2,1.4),(1.6,-2.6),.15),((0,1.4),(0,-5.2),.2),((-3.2,-1.9),(3.2,-1.9),.15)): tube(q(*a),q(*b),r,1,9)
    for x in (-6.4,-3.2,0,3.2,6.4): tube(q(x,1.4),D(rr[2],atan2(np.dot(b1*x*1.1,upv),np.dot(e*4.3,side)),back(8.0)),.12,1,6)
    box(hub+e*4.3-ax*6.4,e*.85,b1*1.5,ax*1.5,2); lathe([(0,.8),(1.35,.8),(1.35,-.8),(0,-.8)],hub+e*5.6,e,2,40); lathe([(0,.2),(.5,.2),(.5,0)],hub+e*6.4,e,1,24)
for x,h in ((-6.4,1.4),(6.4,1.4),(0,-5.2),(3.2,-1.9),(-3.2,-1.9)): tube(hub-sd*4.3+ax*h+b1*x,hub+sd*4.3+ax*h+b1*x,.17,1,8)
for x in (-1,1): tube(hub-sd*4.3+ax*1.4+b1*6.4*x,hub+sd*4.3-ax*5.2,.1,1,6); tube(hub+sd*4.3+ax*1.4+b1*6.4*x,hub-sd*4.3-ax*5.2,.1,1,6)
for i in range(40):
    p=lambda i:hub+(ax*cos(-2.5+i*.062)+b1*sin(-2.5+i*.062))*7.3; 
    for o in (-.35,.35): tube(p(i)+sd*o,p(i+1)+sd*o,.16,1,6)
    tube(p(i)-sd*.35,p(i)+sd*.35,.06,1,5)
# yoke: two towers of plates and rods on a turning table
top=10.4
for s in (-1,1):
    e=sd*s; f0=[e*5.8+fw*3.6,e*5.8-fw*3.6,e*3.6-fw*3.0,e*3.6+fw*3.0]; f1=[e*6.1+fw*.9,e*6.1-fw*.9,e*4.9-fw*.9,e*4.9+fw*.9]; lv=lambda k,t:f0[k]*(1-t)+f1[k]*t+U*(top+.5+(22.6-top-.5)*t)
    for k in range(4): tube(lv(k,0),lv(k,1),.24,1,9)
    n=5
    for i in range(n):
        t0,t1=i/n,(i+1)/n
        for k in range(4): j=(k+1)%4; tube(lv(k,t0),lv(j,t1),.10,1,6); tube(lv(j,t0),lv(k,t1),.10,1,6); tube(lv(k,t1),lv(j,t1),.12,1,6)
    # plates close the lower part and carry the rust
    for i,k in ((0,0),(1,0),(0,3),(0,1)): j=(k+1)%4; t0,t1=i/n,(i+1)/n; a,b,c_,d=lv(k,t0),lv(j,t0),lv(j,t1),lv(k,t1); nn=unit(np.cross(b-a,d-a)); nn=nn*np.sign(np.dot(nn,(a+b)/2-U*a[2])+1e-9) if k==0 else nn*np.sign(np.dot(nn,(a+b)/2-(e*4.8+U*a[2]))+1e-9); tri([a,b,c_,a,c_,d],np.tile(nn,(6,1)),2)
    # a deck half way up with a cabin
    zc=17.6; box(e*6.6+U*zc,e*1.7,fw*2.6,U*.09,3); rail([e*8.3+fw*2.6+U*zc,e*8.3-fw*2.6+U*zc,e*5.6-fw*2.6+U*zc],1.1); rail([e*8.3+fw*2.6+U*zc,e*5.6+fw*2.6+U*zc],1.1)
    box(e*7.3+U*(zc+1.15)+fw*1.0,e*.8,fw*1.2,U*1.05,2)
    for x in (-2.2,0,2.2): tube(e*8.1+fw*x+U*zc,lv(0 if x>0 else 1,.35),.07,1,5)
    # ladder with a cage
    for o in (-.25,.25): tube(e*6.35+fw*(o-1.6)+U*top,e*6.35+fw*(o-1.6)+U*zc,.035,3,5)
    for h in np.arange(top,zc,.32): tube(e*6.35+fw*-1.85+U*h,e*6.35+fw*-1.35+U*h,.02,3,4)
lathe([(0,top+.5),(8.0,top+.5),(8.3,top+.2),(8.3,top-.5),(7.6,top-.7),(7.6,top-1.0),(8.6,top-1.1),(8.6,top-1.55),(7.0,top-1.75),(6.7,top-2.6),(7.3,top-2.8),(7.3,top-3.3),(6.9,top-3.5)],(0,0,0),U,2,120)
rail([(cos(t)*8.1,sin(t)*8.1,top+.5) for t in np.linspace(0,2*pi,33)[:-1]],1.1,True,step=1.6)
for i in range(60): t=i/60*2*pi; box((cos(t)*7.62,sin(t)*7.62,top-.85),(cos(t)*.1,sin(t)*.1,0),(-sin(t)*.12,cos(t)*.12,0),U*.16,1)
# machine rooms on the table
box(fw*4.6+U*(top+1.9),sd*2.4,fw*1.1,U*1.4,2); box(-fw*4.9+U*(top+1.6),sd*2.0,fw*1.0,U*1.1,2); box(U*(top+1.2),sd*2.6,fw*2.6,U*.75,2)
for x in (-1.5,-.5,.5,1.5): box(fw*5.72+sd*x+U*(top+2.2),sd*.28,fw*.02,U*.22,31 if x>0 else 4)
# base: eight sides, concrete, buttresses, door, windows
q0=top-3.5; lathe([(6.9,q0),(7.0,q0-.7),(9.6,1.2),(10.0,1.2),(10.0,0.),(10.2,-3)],(0,0,0),U,5,8,False); lathe([(10.6,.5),(11.6,.5),(11.6,-3)],(0,0,0),U,5,8,False); lathe([(10.0,.5),(11.6,.5)],(0,0,0),U,5,8,False)
for i in range(8):
    t=(i+.0)/8*2*pi; e=np.array([cos(t),sin(t),0]); f=np.array([-sin(t),cos(t),0]); box(e*9.2+U*2.6,e*1.25,f*.38,U*2.9,5,.72)
    t=(i+.5)/8*2*pi; e=np.array([cos(t),sin(t),0]); f=np.array([-sin(t),cos(t),0]); r=8.45*cos(pi/8)
    for x in (-1.4,1.4): box(e*(r-.02)+f*x+U*3.9,e*.2,f*.5,U*.5,4 if (i*2+(x>0))%5 else 31)
# front door, steps, pipes, boxes, lamp posts
for x in (-1,1): tube((x*3.2-2,-13.2,0),(x*3.2-2,-13.2,2.6),.05,1)
box((4.6,-11.9,1.3),(1.6,0,0),(0,.9,0),U*1.3,2); box((8.6,-10.6,.9),(1.,.2,0),(-.2,1.,0),U*.9,2); 
for i in range(3): lathe([(0,2.1),(.9,2.1),(1.0,1.9),(1.0,-.3)],(-10.8-i*2.3,-7.6+i*.5,0),U,2,28)
tube((-10.8,-7.6,2.0),(-7.4,-5.6,5.4),.16,1,9); tube((-15.4,-6.6,1.6),(-10.8,-7.6,1.6),.12,1,8)
# spiral of cables from the table to the ground
for i in range(5):
    P=[np.array([8.2+.5*sin(i+k*.5)+i*.12,-3.6+i*.35,top-1.2-k*.62]) for k in range(18)]; [tube(a,b,.05,4,5) for a,b in zip(P[:-1],P[1:])]
# signal lamps
for t in (0.6,2.2,4.0,5.6): lathe([(0,.22),(.22,0),(0,-.22)],D(R+.1,t,.3),ax,30,12)
# fence and poles around the site
gz=lambda x,y:0.
for i in range(46):
    x=-52+i*2.6; y=-15.5+.8*sin(i*.7)*0-(0 if i<30 else 0); lean=rng.normal(0,.22); 
    if 12<i<27 or i in (3,4,8): continue
    tube((x,y,-1),(x+lean,y+rng.normal(0,.04),2.0),.06,6,5)
    if i and i not in (5,9,27): [tube((x-2.6,y,h),(x,y,h+rng.normal(0,.04)),.016,6,4) for h in (.5,1.,1.5,1.95)]
V=np.concatenate(V); N=np.concatenate(N); M=np.concatenate(M); print(len(V)); np.concatenate([V.reshape(-1,9),N.reshape(-1,9),M[:,None]],1).astype(np.float32).tofile('mesh.bin'); np.savez('info.npz',Fp=Fp,ax=ax)
