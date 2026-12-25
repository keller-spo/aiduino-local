"""A jeweller's frame: aged brass wire with enamel leaves, buds and almond blossoms, drawn as curves and lit as metal. All own drawing."""
import numpy as np,cv2,cairocffi as cairo,os
from PIL import Image
f=np.float32; O='../out/ui/'; SS=6; OUTS=2                                             # 6 px per screen px while drawing, 2 in the file
SAGE,SAGE2,IVORY,BLUSH,GARNET,GOLD=[np.array(c,f) for c in ((.055,.115,.060),(.095,.135,.045),(.70,.62,.47),(.62,.34,.27),(.19,.008,.018),(.62,.36,.06))]
EBONY=np.array([.0036,.0056,.0044],f)
def tos(x): x=np.clip(x,0,1); return np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def bez(P,n=60):
    """P: start, then triples of control points -> polyline"""
    P=[np.array(p,float) for p in P]; out=[P[0][None]]; a=P[0]
    for i in range(1,len(P),3): b,c,d=P[i:i+3]; t=np.linspace(0,1,n)[1:,None]; out.append((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d); a=d
    return np.concatenate(out)
def curl(c,r,a0,turns,sgn=1,n=70): t=np.linspace(0,1,n); a=a0+sgn*turns*2*np.pi*t; q=r*(1-t)**.85+.6; return np.stack([c[0]+q*np.cos(a),c[1]+q*np.sin(a)],1)
class Piece:
    def __init__(s,W,H):
        s.W,s.H=W,H; s.w,s.h=int(W*SS),int(H*SS); s.metal=np.zeros((s.h,s.w),f); s.en=np.zeros((s.h,s.w,3),f); s.ena=np.zeros((s.h,s.w),f); s.base=np.zeros((s.h,s.w),f); s.col=None
    def mask(s,polys,holes=False):
        sf=cairo.ImageSurface(cairo.FORMAT_A8,s.w,s.h); c=cairo.Context(sf); c.scale(SS,SS)
        for p in polys: c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path()
        if holes: c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
        c.fill(); return np.ndarray((s.h,sf.get_stride()),np.uint8,bytes(sf.get_data()))[:,:s.w].astype(f)/255
    def ribbon(s,C,w):
        C=np.asarray(C,float); T=np.gradient(C,axis=0); T/=np.hypot(*T.T)[:,None]+1e-9; N=np.stack([-T[:,1],T[:,0]],1); w=(np.zeros(len(C))+w)[:,None]/2; return np.concatenate([C+N*w,(C-N*w)[::-1]])
    def wire(s,C,w,dim=1.): s.metal=np.maximum(s.metal,s.mask([s.ribbon(C,w)])*dim)
    def whip(s,C,w0,w1=.7,swell=.35): t=np.linspace(0,1,len(C)); s.wire(C,(w0+(w1-w0)*t**.8)*(1+swell*np.sin(np.pi*np.clip(t*1.5,0,1))))
    def dot(s,c,r): a=np.linspace(0,2*np.pi,40); s.metal=np.maximum(s.metal,s.mask([np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a)],1)]))
    def cell(s,poly,col,tip=None,wall=1.,grad=None):
        """one enamel cell inside a brass wall; grad = (point, colour) the enamel melts towards"""
        m=s.mask([poly]); d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)/SS; c=np.zeros_like(s.en)+col
        if grad is not None: g=np.exp(-((np.mgrid[0:s.h,0:s.w][1]/SS-grad[0][0])**2+(np.mgrid[0:s.h,0:s.w][0]/SS-grad[0][1])**2)/(2*grad[2]**2)).astype(f)[...,None]; c=c*(1-g)+grad[1]*g
        c=c*(.45+.75*np.clip(d/3.2,0,1))[...,None]; k=m[...,None]; s.en=s.en*(1-k)+c*k; s.ena=np.maximum(s.ena*(1-m)+m,m); s.metal=s.metal*(1-m); s.metal=np.maximum(s.metal,s.mask([s.ribbon(np.concatenate([poly,poly[:2]]),wall)]))
    def leaf(s,p,ang,L,wd=.30,col=SAGE,bend=.35,wall=1.):
        t=np.linspace(0,1,40); th=np.radians(ang)+bend*(t-.2); C=np.array(p)+np.cumsum(np.stack([np.cos(th),np.sin(th)],1),0)*L/40; w=L*wd*np.sin(np.pi*t**.72)**1.05; q=s.ribbon(C,w); s.cell(q,col,wall=wall,grad=(C[-1],SAGE2*1.5,L*.33)); s.wire(C[:32],np.linspace(.9,.4,32),.8)
    def bud(s,p,ang,L,wall=1.):
        t=np.linspace(0,1,40); a=np.radians(ang); d=np.array([np.cos(a),np.sin(a)]); n=np.array([-d[1],d[0]]); C=np.array(p)+d*L*t[:,None]; w=L*.56*np.sin(np.pi*t**.80)**.95; s.cell(s.ribbon(C,w),IVORY*.92,wall=wall,grad=(C[-1],BLUSH,L*.42)); s.wire(np.array(p)+d*L*t[8:,None]+n*(L*.10*np.sin(np.pi*t[8:]))[:,None],.6,.8)
        for k in (-1,1): c0=np.array(p)-d*L*.05; th=a+k*(.55-1.0*t*.55); Q=c0+np.cumsum(np.stack([np.cos(th),np.sin(th)],1),0)*L*.50/40; s.cell(s.ribbon(Q,L*.22*np.sin(np.pi*t**.8)),GARNET*1.25,wall=wall*.8)
    def blossom(s,c,R,rot=0,wall=1.,sq=1.):
        t=np.linspace(0,1,70)
        for k in range(5):
            a=np.radians(rot)+k*2*np.pi/5; h=np.linspace(-1,1,90); y=R*(1-.40*np.abs(h)**2.4-.17*np.exp(-(h/.15)**2)); x=R*.555*h
            top=np.stack([x,y],1); b=np.linspace(1,0,24)[1:-1]; sd=lambda g:np.stack([g*R*.555*np.sin(b*np.pi/2)**1.35+g*.3,R*(.12+.52*b)],1); q=np.concatenate([top,sd(1),sd(-1)[::-1]])
            ca,sa=np.cos(a),np.sin(a); q=np.stack([c[0]+q[:,0]*ca-q[:,1]*sa,c[1]+(q[:,0]*sa+q[:,1]*ca)*sq],1); s.cell(q,IVORY,wall=wall,grad=(c,BLUSH*.9,R*.36))
            for g in (-.22,.0,.22): e=a+np.pi/2+g; C=np.array(c)+np.linspace(.30,.72 if g==0 else .60,12)[:,None]*R*np.array([np.cos(e),np.sin(e)*sq]); s.wire(C,max(.45,R*.022),.55)
        for k in range(10):
            e=np.radians(rot)+k*2*np.pi/10+.3; r=R*(.40 if k%2 else .30); s.wire(np.linspace(0,1,8)[:,None]*r*np.array([np.cos(e),np.sin(e)*sq])+np.array(c),max(.6,R*.038)); s.dot((c[0]+r*np.cos(e),c[1]+r*np.sin(e)*sq),max(1.05,R*.072))
        a=np.linspace(0,2*np.pi,40); s.cell(np.stack([c[0]+R*.12*np.cos(a),c[1]+R*.12*np.sin(a)*sq],1),GARNET*1.6,wall=wall*.8)
    def gem(s,c,r,col=GARNET,sides=0):
        a=np.linspace(0,2*np.pi,60 if not sides else sides+1)[:-1]; s.cell(np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a)],1),col*1.3,wall=1.1,grad=((c[0]+r*.25,c[1]-r*.3),col*3.2,r*.45))
    def lacquer(s,poly,a=1.): s.base=np.maximum(s.base,s.mask([poly])*a)
    def render(s,name,bright=1.,shadow=True):
        rs=np.random.default_rng(3); m=np.clip(s.metal,0,1); d=cv2.distanceTransform((m>.45).astype(np.uint8),cv2.DIST_L2,5)/SS; H=np.sqrt(np.clip(1-(1-np.clip(d/.85,0,1))**2,0,1)); H=cv2.GaussianBlur(H.astype(f),(0,0),SS*.16)*SS*.8
        gx=-cv2.Sobel(H,cv2.CV_32F,1,0)/8; gy=-cv2.Sobel(H,cv2.CV_32F,0,1)/8; q=np.sqrt(gx*gx+gy*gy+1); l=np.clip((.50*gx-.72*gy+.52)/q,0,1); sp=np.clip((.42*gx-.60*gy+.70)/q,0,1)**16
        g=cv2.resize(rs.standard_normal((max(2,s.h//26),max(2,s.w//60))).astype(f),(s.w,s.h),interpolation=cv2.INTER_CUBIC); pat=np.clip(.92+.16*g,.55,1.35)     # patina: brass is never one colour
        br=(np.array([.175,.112,.044],f)*(.25+1.25*l)[...,None]*pat[...,None]+np.array([.62,.46,.24],f)*(sp*.75)[...,None])*bright
        E=s.en; yy=np.mgrid[0:s.h,0:s.w][0]/SS; gl=cv2.GaussianBlur(s.ena,(0,0),SS*1.1); ex=cv2.Sobel(gl,cv2.CV_32F,1,0); ey=cv2.Sobel(gl,cv2.CV_32F,0,1); E=E*(1+np.clip((-ex*.5+ey*.8)*2.2,-.45,.8))[...,None]
        b=s.base; n=cv2.resize(rs.standard_normal((max(2,s.h//3),max(2,s.w//3))).astype(f),(s.w,s.h)); C=(EBONY*(1+.05*n)[...,None])*b[...,None]; A=b.copy()
        if shadow: sh=cv2.GaussianBlur(np.maximum(m,s.ena),(0,0),SS*1.5); sh=np.roll(sh,(int(SS*1.1),-int(SS*.6)),(0,1))*.62; C*=(1-sh)[...,None]; A=A+(1-A)*sh
        e=s.ena[...,None]; C=C*(1-e)+E*e; A=A+(1-A)*s.ena; k=m[...,None]; C=C*(1-k)+br*k; A=A+(1-A)*m
        sz=(int(s.W*OUTS),int(s.H*OUTS)); C=cv2.resize(C,sz,interpolation=cv2.INTER_AREA); A=cv2.resize(A,sz,interpolation=cv2.INTER_AREA); im=Image.fromarray((np.dstack([tos(C/np.maximum(A,1e-3)[...,None]),A])*255+.5).clip(0,255).astype(np.uint8)); im.save(O+name,quality=95,method=6,exact=True); return im
def offset(C,o): T=np.gradient(C,axis=0); T/=np.hypot(*T.T)[:,None]+1e-9; return C+np.stack([-T[:,1],T[:,0]],1)*o
mir=lambda C,W:np.stack([W-C[:,0],C[:,1]],1)
class Mirror:
    """draws everything twice, left and right"""
    def __init__(s,p): s.p=p
    def whip(s,C,*a): s.p.whip(C,*a); s.p.whip(mir(C,s.p.W),*a)
    def wire(s,C,*a): s.p.wire(C,*a); s.p.wire(mir(C,s.p.W),*a)
    def leaf(s,q,ang,L,wd=.30,col=SAGE,bend=.35): s.p.leaf(q,ang,L,wd,col,bend); s.p.leaf((s.p.W-q[0],q[1]),180-ang,L,wd,col,-bend)
    def bud(s,q,ang,L): s.p.bud(q,ang,L); s.p.bud((s.p.W-q[0],q[1]),180-ang,L)
    def dot(s,c,r): s.p.dot(c,r); s.p.dot((s.p.W-c[0],c[1]),r)
def crest():
    p=Piece(660,104); M=Mirror(p); Y=90; half=bez([(118,Y),(172,Y),(182,74),(194,54),(206,33),(232,22),(270,17),(292,14.5),(312,14),(330,14)])
    full=np.concatenate([half,mir(half,660)[::-1]]); p.lacquer(np.concatenate([full,[[542,Y+2],[118,Y+2]]])); M.wire(half,2.3); h2=offset(half,5.2); h2=h2[(h2[:,0]>150)&(h2[:,0]<=330)]; M.wire(h2,.9,.75)
    # whiplash stem that leaves the arch and runs out along the frame
    a=bez([(190,61),(178,38),(150,33),(120,42),(92,50),(66,66),(38,63)]); M.whip(a,2.5,1.1); c=curl((37,53.5),9.6,np.pi/2,1.15); M.whip(c,1.15,.6,0)
    M.leaf((146,37),-158,30,.30,SAGE,-.5); M.leaf((112,45),118,22,.30,SAGE,.5); M.leaf((84,56),-150,22,.30,SAGE,-.4)
    b=bez([(166,42),(160,26),(146,18),(132,17)]); M.whip(b,1.5,.8); M.bud((133,17),183,17)
    e=bez([(160,83),(140,72),(112,74),(92,79)]); M.whip(e,1.5,.7); M.dot((90,79.5),1.7)
    # foot of the arch, and the blossom that holds it together
    M.leaf((316,13),-172,30,.27,SAGE,.28); M.leaf((312,16),168,20,.27,SAGE,-.3); p.blossom((330,18),16,180); p.render('crest.webp'); p.base*=0; p.render('crest-wire.webp',shadow=False)
def corner(name,kind):
    W,H=236,190; p=Piece(W,H); arc=bez([(0,0),(118,3),(226,62),(W,H)]); p.wire(arc,2.1); h=offset(arc,-5.0); p.wire(h[(h[:,0]>34)&(h[:,1]<H-26)],.85,.75)
    if kind=='open':
        a=bez([(190,34),(160,8),(120,20),(74,9)]); p.whip(a,2.2,.8); b=bez([(200,42),(228,66),(214,104),(227,142)]); p.whip(b,2.2,.8)
        p.leaf((158,17),158,26,.30,SAGE,.45); p.leaf((134,15),205,20,.30,SAGE,-.4); p.leaf((108,14),165,17,.30,SAGE,.3); p.bud((76,9),184,15)
        p.leaf((217,72),112,24,.30,SAGE,-.45); p.leaf((219,94),62,20,.30,SAGE,.5); p.leaf((220,118),105,16,.30,SAGE,-.3); p.bud((227,140),82,15); p.blossom((196,37),21,200)
    else:
        a=bez([(228,8),(200,10),(178,34),(150,24),(120,13),(100,10),(76,9)]); p.whip(a,2.3,.8); b=bez([(226,10),(222,40),(204,64),(218,100),(224,118),(226,130),(227,144)]); p.whip(b,2.3,.8)
        q=bez([(192,20),(186,26),(182,32),(178,38)]); p.whip(q,1.5,1.0); q=bez([(214,48),(208,52),(204,57),(199,63)]); p.whip(q,1.5,1.0); p.bud((179,37),128,22); p.bud((200,62),136,18); p.leaf((150,24),215,22,.30,SAGE,-.4); p.leaf((196,18),200,20,.28,SAGE,.4); p.leaf((214,88),112,24,.30,SAGE,-.45); p.leaf((222,116),62,17,.30,SAGE,.4); p.leaf((116,13),162,17,.30,SAGE,.3); p.bud((78,9),183,13); p.bud((227,142),85,13); p.gem((226,10),4.4)
    im=p.render(name); return im
def frame(name,bw,notch,outer=2.0,inner=.85,gap=5.2,bead=True):
    """9-slice frame: one strong wire, one hair-line, corners that step in"""
    N=120; p=Piece(N,N); a=1.6
    def loop(o,r):
        q=[]; t=np.linspace(0,np.pi/2,24); cs=((o,o,0),(N-o,o,1),(N-o,N-o,2),(o,N-o,3))
        for cx,cy,k in cs: ang=[np.pi/2-t,np.pi-t,3*np.pi/2-t,2*np.pi-t][k]; q.append(np.stack([cx+r*np.cos(ang),cy+r*np.sin(ang)],1))
        return np.concatenate(q+[q[0][:1]])
    p.wire(loop(a,notch),outer); p.wire(loop(a+gap,max(notch-gap*.0,1)),inner,.75)
    if bead: [p.gem((x,y),2.5) for x in (a+1.8,N-a-1.8) for y in (a+1.8,N-a-1.8)]
    p.render(name,shadow=False)
def tab():
    p=Piece(140,36); h=bez([(0,33.6),(13,33.6),(14,27),(16,17),(18,7),(22,3),(34,3),(44,3),(58,3),(70,3)]); full=np.concatenate([h,mir(h,140)[::-1]]); p.lacquer(np.concatenate([full,[[140,36],[0,36]]]),1); p.wire(full,1.7); i=offset(full,3.6); p.wire(i[(i[:,1]<29)],.7,.55); p.render('tab.webp',shadow=False)
def divider():
    p=Piece(260,22); M=Mirror(p); t=np.linspace(0,1,50); C=np.stack([112-104*t,11+0*t],1); M.whip(C,1.5,.4,0); M.leaf((119,11),180-14,21,.32,SAGE,.22); M.leaf((119,11),180+14,21,.32,SAGE,-.22); M.dot((90,11),1.5); p.gem((130,11),6.2,GARNET,4); p.render('divider.webp')
def flourish():
    p=Piece(196,20); C=bez([(4,11),(50,11),(92,15),(128,9),(146,6),(158,6),(166,9)]); p.whip(C[::-1],.6,1.4,0); p.leaf((128,9),-28,17,.30,SAGE,.5); p.leaf((112,11.5),24,14,.30,SAGE,-.4); p.bud((165,9),14,16); p.render('flourish.webp')
def button(name,col,K=1.):
    n=56; p=Piece(n,n); c=n/2; a=np.linspace(0,2*np.pi,160); ring=lambda r:np.stack([c+r*np.cos(a),c+r*np.sin(a)],1); m=p.mask([ring(21)]); yy,xx=(np.mgrid[0:p.h,0:p.w]/SS).astype(f); r=np.hypot(xx-c,yy-c); th=np.arctan2(yy-c,xx-c)
    # engine-turned metal under clear enamel
    gu=np.cos(36*th+7.5*np.sin(r*.30))*.5+np.cos(36*th-7.5*np.sin(r*.30))*.5; lit=.62+.85*np.exp(-(((xx-c-5)/17)**2+((yy-c+8)/13)**2)); vig=np.clip((21-r)/4,.25,1)
    p.en=(col*K*(lit*vig*(1+.30*gu*np.clip(r/7,0,1)))[...,None]).astype(f); p.ena=m; p.lacquer(ring(25)); p.wire(ring(24.6),2.0); p.wire(ring(21),1.0,.9)
    for k in range(44): q=k*2*np.pi/44; p.dot((c+22.75*np.cos(q),c+22.75*np.sin(q)),.62)
    p.render(name)
def active():
    p=Piece(46,46); y=np.linspace(4,42,60); C=np.stack([3+2.6*np.sin((y-4)/38*np.pi),y],1); p.wire(C,.5+2.*np.sin((y-4)/38*np.pi)); p.gem((5.6,23),3.6,GARNET,4); p.render('active.webp')
if __name__=='__main__':
    crest(); corner('corner-top.webp','open'); c=corner('_c.webp','buds'); os.remove(O+'_c.webp'); c.transpose(Image.FLIP_TOP_BOTTOM).save(O+'corner-bottom.webp',quality=95,method=6,exact=True)
    frame('frame.webp',10,9); frame('hairline.webp',6,7,.95,.0,3,False); tab(); divider(); flourish(); active()
    button('button-sage.webp',np.array([.036,.080,.044],f),1.); button('button-garnet.webp',np.array([.170,.008,.018],f),1.); button('button-ebony.webp',np.array([.018,.026,.021],f)); 
    o=Image.new('RGB',(1500,900),(24,32,28)); 
    for n,p in (('crest',(20,10)),('corner-top',(1000,240)),('corner-bottom',(1000,460)),('frame',(20,250)),('tab',(300,250)),('divider',(300,350)),('flourish',(300,420)),('button-sage',(300,500)),('button-garnet',(430,500)),('button-ebony',(560,500)),('active',(700,500)),('hairline',(700,250))): i=Image.open(O+n+'.webp').convert('RGBA'); o.paste(i,p,i)
    o.save('../work/t.png')
