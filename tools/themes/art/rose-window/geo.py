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
