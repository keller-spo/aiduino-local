from paint_all import *
from PIL import Image
u8=lambda t:(np.clip(t,0,1)*255+np.random.default_rng(2).random(t.shape)*.9).clip(0,255).astype('u1')
def sprite(f,box,name,size=None):
    b=f(np.zeros((H,W,3),'f4'));w=f(np.ones((H,W,3),'f4'));a=np.clip(1-(w-b).mean(2,keepdims=True),0,1);c=np.where(a>.01,b/np.maximum(a,.01),0);n=1+(NF[...,None]-.5)*.10
    x0,y0,x1,y1=box;im=Image.fromarray(u8(np.concatenate([c*n,a],2))[y0:y1,x0:x1],'RGBA')
    if size:im=im.resize(size,Image.LANCZOS)
    im.save('site/'+name+'.webp',quality=92,method=6)
os.makedirs('site',exist_ok=True)
import random as rd
st=R.getstate()
a,b=picture();m=np.zeros((H,W),'f4');cv2.fillPoly(m,[np.array([[2125,30],[2230,120],[2420,860],[2300,905],[1950,905],[1840,860],[2020,120]],'i4')],1.);m=cv2.GaussianBlur(m,(0,0),10)[...,None];b=a*(1-m)+b*m
for n,t in(('art',a),('art-lights-off',b)):
    im=Image.fromarray(u8(t));im.save(n+'.png');im.save('site/'+n+'.webp',quality=88,method=6);print(n,os.path.getsize('site/'+n+'.webp')//1024,'KB')
R.setstate(st);g=picture(True)[0];k=np.clip(g[...,1]-np.maximum(g[...,0],g[...,2])*1.2,0,1);k=cv2.resize(np.where(k>.5,1,0).astype('f4'),(1280,720),interpolation=cv2.INTER_AREA);q=(k*255).astype('u1');Image.merge('RGBA',[Image.fromarray(np.full_like(q,255))]*3+[Image.fromarray(q)]).save('site/window-mask.webp',quality=80)
# ---- pieces of the window frame, same brush
rr=rd.Random(5)
def blob(x,y,rad,sd,k=1.):
    q=rd.Random(sd);p=[q.random()*7 for _ in range(4)];return [(x+math.cos(t)*rad*k*(1+.035*math.sin(3*t+p[0])+.022*math.sin(7*t+p[1])+.012*math.sin(13*t+p[2])),y+math.sin(t)*rad*k*(1+.035*math.sin(3*t+p[0])+.022*math.sin(7*t+p[1])+.012*math.sin(13*t+p[2]))) for t in np.linspace(0,6.283,90)]
def seal(cols,sd):
    def f(o):
        g=lambda p:shape(lambda A:A.poly(p,w_))[1][...,0]
        c=[hx(q) for q in cols.split()];o=lay(o,g(blob(400,400,150,sd)),c[0],.10,NF,1.2);o=lay(o,g(blob(396,395,139,sd)),c[1],.25,ND,2);o=lay(o,g(blob(380,366,104,sd+1)),c[2],.9,NH,16,.9)
        rg=L();rg.c.arc(400,400,104,0,7);rg.c.set_source_rgba(1,1,1,1);rg.c.set_line_width(9);rg.c.stroke();o=lay(o,rg.arr()[1][...,0],c[0],.45,NF,1.);h=L();h.c.arc(397,396,138,3.5,5.0);h.c.set_source_rgba(1,1,1,1);h.c.set_line_width(8);h.c.stroke();return lay(o,h.arr()[1][...,0],c[3],.7,NF,1.4)
    return f
sprite(seal('#5b2a28 #a8433a #c9574a #ee9273',3),(230,230,570,570),'seal-red',(128,128));sprite(seal('#1d1b1c #453a39 #574846 #a5755f',9),(230,230,570,570),'seal-dark',(128,128))
def tab(o):
    g=lambda p:shape(lambda A:A.poly(p,w_))[1][...,0];p=[(300,300),(520,296),(760,301),(764,400),(766,424),(296,424),(299,360)]
    o=lay(o,g(p),hx('#e6b684'),.22,ND,2.2);o=lay(o,g([(306,304),(756,305),(756,372),(306,380)]),hx('#f0c795'),.9,NH,9);l=L();[l.line([(306,y),(758,y+rr.uniform(-1,1))],w_,1.6) for y in(330,346,362,378,394)];return lay(o,l.arr()[1][...,0],hx('#c08e68'),.6,NH,.6,.8)
sprite(tab,(288,288,776,424),'tab',(244,68))
def gar(o):
    import paint_all as p_;q=p_.R=rd.Random(12);pt=[(40+2380*i/210,92+7*math.sin(i/9)+4*math.sin(i/3.1)) for i in range(211)]
    for col,n in((INK,7),(hx('#3f4644'),5),(hx('#5a615c'),2)):
        A=L()
        for x,y in pt:
            for _ in range(n):sprig(A,x+q.uniform(-8,8),y+q.gauss(0,7),q.choice([0,math.pi])+q.uniform(-.9,.9),q.uniform(20,42),w_,8,1.9)
        o=lay(o,A.arr()[1][...,0],col,.12,NF,.5)
    return foliage(o,pt,40,1,.75,.34,.10)
sprite(gar,(0,30,2460,170),'garland',(1640*3//2,140))
def row(o):return lay(o,shape(lambda A:A.poly([(300,300),(1190,296),(1200,352),(296,356)],w_))[1][...,0],ramp(NB2*.6+NH*.4,[(0,hx('#7a312c')),(.45,hx('#93403a'))],NF,.2),.35,NH,2.6)
sprite(row,(290,288,1210,364),'row',(460,38))
def wall_():return ramp(NB2*.5+NB*.3+NV*.2,[(0,hx('#262324')),(.38,hx('#2b2828')),(.62,hx('#322d2c')),(.80,hx('#38302f'))],NV,.25,.10)
def fr(o):
    q=rd.Random(3);A=L();x0,y0,x1,y1=300,300,1200,800
    for a,b in(((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))):
        for k in range(2):
            n=60;p=[(a[0]+(b[0]-a[0])*i/n+q.gauss(0,.45),a[1]+(b[1]-a[1])*i/n+q.gauss(0,.45)) for i in range(n+1)]
            for i in range(n):A.line(p[i:i+2],w_,q.uniform(2.6,5.2))
    return lay(o,A.arr()[1][...,0],ramp(NB*.7+NF*.3,[(0,hx('#54393333'[:7])),(.35,hx('#74504a')),(.75,hx('#93645a'))],NF,.2),.55,NF,.7)
sprite(fr,(292,292,1208,808),'frame')
t=finish(wall_(),1,False);Image.fromarray(u8(t)[:1005,:1920]).save('site/ground.webp',quality=82,method=6)
