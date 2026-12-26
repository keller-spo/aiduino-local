"""Small modelling kit: armour plates, rolled edges, rivets, mail rings. All shapes are made from numbers here, nothing is imported."""
import bpy, numpy as np, math
from mathutils import Vector
V=lambda *a: np.array(a,float)
def nrm(a): a=np.asarray(a,float); return a/(np.linalg.norm(a)+1e-12)
def lerp(a,b,t): return a+(b-a)*t
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
class Rig:
    "collects objects, applies one transform at the end"
    def __init__(s,name): s.col=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(s.col); s.M=None
    def add(s,name,verts,faces,mat,smooth=True,solid=0,bevel=0,sub=0,angle=35):
        verts=np.asarray(verts,float)
        me=bpy.data.meshes.new(name); me.from_pydata(verts.tolist(),[],[tuple(int(i) for i in f) for f in faces]); me.materials.append(mat)
        o=bpy.data.objects.new(name,me); s.col.objects.link(o)
        if smooth:
            me.shade_smooth()
            me.set_sharp_from_angle(angle=math.radians(angle))
        if sub: m=o.modifiers.new('s','SUBSURF'); m.levels=sub; m.render_levels=sub
        if solid: m=o.modifiers.new('t','SOLIDIFY'); m.thickness=solid; m.offset=1
        if bevel: m=o.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=2; m.limit_method='ANGLE'; m.angle_limit=math.radians(40)
        if s.M is not None: o.matrix_world=s.M
        return o
    def fast(s,name,verts,quads,mat,smooth=True):
        "big meshes through numpy"
        verts=np.asarray(verts,np.float32); quads=np.asarray(quads,np.int32); me=bpy.data.meshes.new(name); n=quads.shape[1]
        me.vertices.add(len(verts)); me.vertices.foreach_set('co',verts.ravel()); me.loops.add(quads.size); me.loops.foreach_set('vertex_index',quads.ravel())
        me.polygons.add(len(quads)); me.polygons.foreach_set('loop_start',np.arange(0,quads.size,n,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(len(quads),n,np.int32))
        me.update(calc_edges=True); me.materials.append(mat)
        if smooth: me.shade_smooth()
        o=bpy.data.objects.new(name,me); s.col.objects.link(o)
        if s.M is not None: o.matrix_world=s.M
        return o
def grid(P,closed_u=False,closed_v=False):
    "P[nv][nu][3] -> verts, faces"
    nv,nu=P.shape[:2]; f=[]
    for j in range(nv if closed_v else nv-1):
        for i in range(nu if closed_u else nu-1):
            a=j*nu+i; b=j*nu+(i+1)%nu; c=((j+1)%nv)*nu+(i+1)%nu; d=((j+1)%nv)*nu+i; f.append((a,b,c,d))
    return P.reshape(-1,3),f
def tube(path,r,closed=False,n=8):
    path=np.asarray(path,float); m=len(path); r=np.broadcast_to(r,(m,)); P=np.zeros((m,n,3)); prev=None
    for i in range(m):
        a=path[(i-1)%m] if closed or i>0 else path[0]; b=path[(i+1)%m] if closed or i<m-1 else path[-1]; t=nrm(b-a)
        u=prev-t*np.dot(prev,t) if prev is not None else np.cross(t,V(0,0,1) if abs(t[2])<.9 else V(1,0,0)); u=nrm(u); prev=u; w=np.cross(t,u); g=np.arange(n)*2*np.pi/n
        P[i]=path[i]+r[i]*(np.cos(g)[:,None]*u+np.sin(g)[:,None]*w)
    v,f=grid(P,True,closed)
    if not closed: f=f+[tuple(range(n))[::-1],tuple((m-1)*n+k for k in range(n))]
    return v,f
def frame(p0,p1,out):
    t=nrm(p1-p0); o=np.asarray(out,float); o=nrm(o-t*np.dot(o,t)); return t,o,np.cross(t,o)
def sphere(c,r,nu=10,nv=6,ax=None):
    c=np.asarray(c,float); r=np.broadcast_to(r,(3,)); th=np.arange(nu)*2*np.pi/nu; ph=np.linspace(-np.pi/2,np.pi/2,nv+1); P=np.stack([np.outer(np.cos(ph),np.cos(th)),np.outer(np.cos(ph),np.sin(th)),np.repeat(np.sin(ph)[:,None],nu,1)],-1)*r
    if ax is not None: P=P@np.asarray(ax)
    return grid(P+c,True)
def merge(parts):
    vs,fs,k=[],[],0
    for v,f in parts: vs.append(np.asarray(v)); fs+= [tuple(i+k for i in q) for q in f]; k+=len(v)
    return np.concatenate(vs),fs
class Plates(Rig):
    "plates with a rolled border and rivets"
    def __init__(s,name,mats): super().__init__(name); s.m=mats; s.riv=[]; s.edge=[]; s.edge2=[]
    def plate(s,name,f,nu=28,nv=10,thick=.0022,edges='uv',roll=.0026,trim=False,rivets=0,mat='steel',closed=False,sub=1):
        "f(u,v)->point. edges: which borders are rolled: a=v0 b=v1 c=u0 d=u1"
        us=np.arange(nu)/nu if closed else np.linspace(0,1,nu); vs=np.linspace(0,1,nv); P=np.array([[f(u,v) for u in us] for v in vs]); v,fc=grid(P,closed)
        c=P.reshape(-1,3).mean(0); o=s.add(name,v,fc,s.m[mat],solid=thick,sub=sub)
        lines={'a':P[0],'b':P[-1],'c':P[:,0],'d':P[:,-1]}; e=edges.replace('uv','abcd')
        for k in e:
            if closed and k in 'cd': continue
            (s.edge2 if trim else s.edge).append(tube(lines[k],roll,closed=closed and k in 'ab',n=8))
        for k,num,inset in (rivets or []):
            v0={'a':inset,'b':1-inset}.get(k)
            for q in (np.arange(num)+.5)/num:
                p=f(q,v0) if v0 is not None else f(inset if k=='c' else 1-inset,q); s.riv.append(sphere(p,.0042,10,6))
        return P
    def finish(s):
        for n,l,m in (('rolled',s.edge,'steel_edge'),('brass-trim',s.edge2,'brass'),('rivets',s.riv,'brass')):
            if l: v,f=merge(l); s.add(n,v,f,s.m[m])
def rings(f,nu,nv,mat,rig,name='mail',r=.0052,w=.00105,closed=False,jit=.12,seed=1,keep=None):
    "real 4-in-1 style mail: small rings on a surface f(u,v), rows lean the other way each time"
    rng=np.random.default_rng(seed); a=np.arange(12)*2*np.pi/12; b=np.arange(5)*2*np.pi/5
    tor=np.stack([np.outer(np.cos(a),r+w*np.cos(b)),np.outer(np.sin(a),r+w*np.cos(b)),np.outer(np.ones(12),w*np.sin(b))],-1).reshape(-1,3); q=np.array([[i*5+j,((i+1)%12)*5+j,((i+1)%12)*5+(j+1)%5,i*5+(j+1)%5] for i in range(12) for j in range(5)])
    vs=[];fs=[];k=0; e=1e-3
    for j in range(nv):
        for i in range(nu+(0 if closed else 1)):
            u=(i+.5*(j%2))/nu; v=(j+.5)/nv
            if u>1 or (keep is not None and not keep(u,v)): continue
            p=f(u,v); tu=nrm(f(min(u+e,1) if not closed else u+e,v)-f(max(u-e,0) if not closed else u-e,v)); tv=f(u,min(v+e,1))-f(u,max(v-e,0)); tv=nrm(tv-tu*np.dot(tu,tv)); n=np.cross(tu,tv)
            g=(.42 if j%2 else -.42)+rng.normal(0,jit); h=rng.normal(0,jit); x=tu*math.cos(g)+n*math.sin(g); z=n*math.cos(g)-tu*math.sin(g); y=tv*math.cos(h)+z*math.sin(h); z=np.cross(x,y)
            vs.append(tor@np.array([x,y,z])+p); fs.append(q+k); k+=60
    return rig.fast(name,np.concatenate(vs),np.concatenate(fs),mat)
