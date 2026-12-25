# The window itself: stone tracery and stained glass, own design. window.png: colour, alpha 255 = glass, 0 = stone
import numpy as np,cv2,math
S=2600; R=1.0; y,x=np.mgrid[0:S,0:S].astype(np.float32); x=(x+.5)/S*2-1; y=1-(y+.5)/S*2; r=np.hypot(x,y); th=np.arctan2(y,x)
rng=np.random.default_rng(12); out=np.zeros((S,S,3),np.float32); glass=np.zeros((S,S),bool); px=2./S
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],np.float32)**2.2
BLUE=['#0a2fd0','#0d49e8','#0a1f9a','#1a6af0','#0838b0']; RED=['#d80a20','#f01830','#a80618','#ff3a28']; GOLD=['#ffb000','#ffc93a','#ff8a10']; GREEN=['#0aa050','#12c070','#067a48']; VIO=['#7a18c8','#a030e0','#4a12a0']; TEAL=['#0ab0c0','#20d0d8']; WHITE=['#fff0c8','#ffe6b8']
def cells(u,v,k,seed):
    "small pieces: nearest point; gives a number per piece and the distance to the lead"
    r_=np.random.default_rng(seed); gu,gv=np.floor(u*k),np.floor(v*k); d1=np.full(u.shape,9.,np.float32); d2=d1.copy(); idd=np.zeros(u.shape,np.float32); J=r_.random((64,64,3)).astype(np.float32)
    for a in (-1,0,1):
        for b in (-1,0,1):
            i,j=(gu+a).astype(int)%64,(gv+b).astype(int)%64; q=J[i,j]; d=np.hypot(gu+a+.15+.7*q[...,0]-u*k,gv+b+.15+.7*q[...,1]-v*k); c=d<d1; d2=np.where(c,d1,np.minimum(d2,d)); idd=np.where(c,q[...,2],idd); d1=np.where(c,d,d1)
    return idd,(d2-d1)/k
def paint(m,pal,idd,lead,w=.0022,gain=1.):
    c=np.stack([hx(p) for p in pal])[(idd*len(pal)*.999).astype(int)]; c=c*(.72+.56*((idd*7.31)%1))[...,None]*gain; c=c*(np.clip(lead/w,0,1)**1.5)[...,None]; out[m]=c[m]
def opening(d,u,v,seed,cols,n,Rk):
    "d: distance to the edge of the opening (in units of the window), u v: its own coordinates, n petals, Rk its size"
    m=d>0; glass[m]=True; q=np.hypot(u,v); a=np.arctan2(v,u)
    i,l=cells(u+3,v+3,21/ (Rk*4.6),seed); paint(m,cols[0],i,l)
    # flower in the middle
    f=Rk*.60*(.70+.30*np.cos(a*n)); fl=(q<f)&m; pet=np.floor((a/(2*np.pi)*n+.5)%n)/n; lead=np.minimum(np.abs(((a/(2*np.pi)*n+.5)%1)-0)*2*np.pi/n*q,f-q); lead=np.minimum(lead,(1-((a/(2*np.pi)*n+.5)%1))*2*np.pi/n*q); paint(fl,cols[1],(pet*3.7)%1,lead,.0026,1.1)
    f2=Rk*.34*(.78+.22*np.cos(a*n+np.pi)); fl=(q<f2)&m; paint(fl,cols[2],(np.floor((a/(2*np.pi)*n)%n)/n*2.3)%1,np.minimum(f2-q,np.abs(((a/(2*np.pi)*n)%1)-.5)*0+f2-q),.0026,1.15)
    c=q<Rk*.13; paint(c&m,cols[3],np.zeros_like(q)+.4,Rk*.13-q,.003,1.3)
    # a row of beads along the edge
    b=(d<Rk*.105)&m; k=np.floor((a/(2*np.pi)*n*5)%(n*5)); e=((a/(2*np.pi)*n*5)%1); lead=np.minimum(np.minimum(e,1-e)*2*np.pi/(n*5)*q,np.minimum(d,Rk*.105-d)); paint(b,cols[4],(k*.5)%1*.98,lead,.0022,1.05)
N=12; step=2*np.pi/N; edges=[]
# middle: six round leaves
a6=((th+np.pi/6)%(np.pi/3))-np.pi/6; d=np.maximum(.105-np.hypot(r*np.cos(a6)-.105,r*np.sin(a6)),.112-r); opening(np.where(r<.215,d,-1),x,y,3,(BLUE,RED,GOLD,WHITE,RED+GOLD),6,.21)
# ring of long leaves
k=np.floor(th/step+.5); at=th-k*step; u,v=r*np.cos(at),r*np.sin(at); G=.013; k2=np.floor(th/step); a2=th-(k2+.5)*step; u2,v2=r*np.cos(a2),r*np.sin(a2); dc=.071-np.hypot(u2-.628,v2)
arch=np.minimum(.30-np.hypot(u-.44,np.abs(v)+.166),9.); lo=(u*.2588-np.abs(v)*.9659)-.0085; dl=np.minimum(np.minimum(lo,u-.234),np.minimum(np.where(u>.44,arch,9.),-dc-G)); dl=np.where(r<.72,dl,-1)
uo,vo=u-.822,v; q0=np.hypot(uo,vo); ao=np.arctan2(vo,uo); a4=((ao+np.pi/4)%(np.pi/2))-np.pi/4; dq=np.maximum(.073-np.hypot(q0*np.cos(a4)-.068,q0*np.sin(a4)),.072-q0)
odd=(k%2==0); cu=u-.475
for f,cols,sd in ((odd,(BLUE,RED,GOLD,WHITE,RED+GOLD),21),(~odd,(RED+['#8a0a30'],BLUE+TEAL,GOLD,WHITE,BLUE+GOLD),22)): opening(np.where(f&(r<.72),dl,-1),cu,v,sd,cols,8,.125)
# ring of circles between
opening(np.where(r<.72,dc,-1),u2-.628,v2,31,(GREEN+TEAL,VIO+RED,GOLD,WHITE,GOLD+GREEN),6,.066)
# big circles outside, each with four round leaves
d=dq
for f,cols,sd in ((odd,(BLUE+VIO,GOLD+RED,RED,WHITE,RED+GOLD),41),(~odd,(RED,BLUE+TEAL,GOLD,WHITE,BLUE+GREEN),42)): opening(np.where(f&(r>.67),d,-1),uo,vo,sd,cols,8,.138)
# small three-corner openings at the rim
d=np.minimum(np.minimum(.968-r,-dq-G),np.minimum(-dc-G,r-.655)); d=np.minimum(d,np.where(u>.44,-arch-G,np.where(r>.6,9,-1))); opening(d,(u2-.842)*1.,v2,51,(TEAL+BLUE,GOLD+RED,RED,WHITE,VIO+BLUE),6,.10)
# old glass: streaks, dirt, uneven light
def nz(s,seed): g=np.random.default_rng(seed).random((max(2,int(S/s)),)*2).astype(np.float32); return cv2.resize(g,(S,S),interpolation=cv2.INTER_CUBIC)
old=(.70+.6*nz(90,1))*(.82+.36*nz(14,2))*(.90+.2*nz(4,3)); out*=old[...,None]
im=np.dstack([(np.clip(out,0,1)**(1/2.2)*255)[...,::-1],glass*255.]).astype(np.uint8); cv2.imwrite('window.png',im); np.dstack([out,glass]).astype(np.float32).tofile('window.raw')
# outlines of the openings, for the mouldings
cs,_=cv2.findContours((cv2.resize(glass.astype(np.uint8)*255,(1300,1300),interpolation=cv2.INTER_AREA)>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); L=[c[:,0]/650.-1 for c in cs if len(c)>60]; print(len(L)); np.savez('outline.npz',*[np.stack([c[:,0],-c[:,1]],1) for c in L]); cv2.imwrite('/tmp/w/g.png',cv2.resize(np.where(glass[...,None],im[...,:3],70).astype(np.uint8),(1000,1000),interpolation=cv2.INTER_AREA))
