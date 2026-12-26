import numpy as np,cv2,math,random,cairocffi as C
W,H=2560,1440;F,CX,HY,EYE=1500,1800,560,1.8
def P(x,y,z):return CX+F*x/z,HY-F*(y-EYE)/z
def blur(a,s):
    k=max(1,int(s/2.5))
    if k==1:return cv2.GaussianBlur(a,(0,0),s)
    b=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(b,(0,0),s/k),(W,H),interpolation=cv2.INTER_LINEAR)
class L:
    def __init__(s):s.f=C.ImageSurface(C.FORMAT_ARGB32,W,H);s.c=C.Context(s.f);s.c.set_line_cap(C.LINE_CAP_ROUND);s.c.set_line_join(C.LINE_JOIN_ROUND)
    def line(s,p,col,w,a=1):
        c=s.c;c.new_path();[c.line_to(*q) for q in p];c.set_source_rgba(*col,a);c.set_line_width(w);c.stroke()
    def poly(s,p,col,a=1):
        c=s.c;c.new_path();[c.line_to(*q) for q in p];c.close_path();c.set_source_rgba(*col,a);c.fill()
    def dot(s,x,y,r,col,a=1,sy=1):
        c=s.c;c.save();c.translate(x,y);c.scale(1,sy);c.new_path();c.arc(0,0,r,0,7);c.restore();c.set_source_rgba(*col,a);c.fill()
    def curve(s,p,col,w,a=1):
        c=s.c;c.new_path();c.move_to(*p[0]);c.curve_to(*p[1],*p[2],*p[3]);c.set_source_rgba(*col,a);c.set_line_width(w);c.stroke()
    def arr(s):
        s.f.flush();a=np.frombuffer(bytes(s.f.get_data()),'u1').reshape(H,W,4).astype('f4')/255;return a[...,2::-1].copy(),a[...,3:].copy()
def dots(pts,r=1.0): # light sources as a float map
    m=np.zeros((H,W,3),'f4')
    for x,y,rr,col in pts:cv2.circle(m,(int(x*8),int(y*8)),int(rr*8*r),tuple(float(c) for c in col),-1,cv2.LINE_AA,3)
    return m
TX,TZ,TH,TR=1.95,9.0,4.42,1.27;Sx=F/TZ
def tree(seed=12):
    R=random.Random(seed);A=L();bx,by=P(TX,0,TZ);top=P(TX,TH,TZ)[1];hh=by-top
    A.poly([(bx-11,by-4),(bx+11,by-4),(bx+4,top+90),(bx-4,top+90)],(.32,.20,.15))
    B=[]
    for i in range(1050):
        t=R.random()**1.35*.985;ph=R.uniform(-1.25,1.25)*math.pi/2 if R.random()<.70 else R.uniform(0,2*math.pi)
        x=math.sin(ph);dep=math.cos(ph);r=TR*Sx*((1-t)**.92)*(R.uniform(.80,1.05)+.13*math.sin(t*46))+5;B.append((dep*(1-t)*1.0+t*.35,t,x,dep,r))
    B.sort(key=lambda b:b[0]*.75+b[1]*.55)
    for _,t,x,dep,r in B:
        y0=by-34-(hh-40)*t;ex=bx+x*r;ey=y0+r*(.30+.20*dep)*(1-.45*t)+R.uniform(-4,4);mxp=(bx+x*r*.5,y0+r*.06)
        n=max(7,int(r/4.6));sh=.50+.50*max(0,dep)
        for i in range(n+1):
            u=(i/n);u=.16+.84*u;px=(1-u)**2*bx+2*u*(1-u)*mxp[0]+u*u*ex;py=(1-u)**2*y0+2*u*(1-u)*mxp[1]+u*u*ey-7*u**3*(1-t)
            dx=ex-bx;dy=(ey-y0)*.8+14*(1-abs(x));m=math.hypot(dx,dy)+1e-6;dx/=m;dy/=m;ln=(5+13*(1-t)**.6)*(1.12-.55*u)
            for s in(-1,1):
                for k in range(3):
                    a=math.atan2(dy,dx)+s*(.45+.34*k)+R.uniform(-.16,.16);l=ln*R.uniform(.65,1.12)
                    g=sh*R.uniform(.55,1.1)*(1 if k<2 else .8);A.line([(px,py),(px+math.cos(a)*l,py+math.sin(a)*l*.92+1.4)],(.15*g,.20*g,.18*g),1.25)
        if R.random()<.36 and dep>-.1: # snow that settled on the boughs
            for i in range(7):
                u=.55+.45*i/6;px=(1-u)**2*bx+2*u*(1-u)*mxp[0]+u*u*ex;py=(1-u)**2*y0+2*u*(1-u)*mxp[1]+u*u*ey-7*u**3*(1-t);A.dot(px,py-1.5,R.uniform(1.0,3.3)*(1-.4*t),(.62,.58,.62),.75,.6)
    lights=[];balls=[]
    for k in range(10): # the string winds round and round
        t0=k/10
        for i in range(74):
            ph=i/74*2*math.pi;t=(t0+(i/74)/10)*.965+.012+.014*math.sin(ph*3+k*1.7);dep=math.cos(ph)
            if dep<-.05 or R.random()>.62*(1-t)+.10:continue
            r=TR*Sx*((1-t)**.92)*.97+3;lights.append((bx+math.sin(ph)*r+R.uniform(-7,7),by-34-(hh-40)*t+r*.26*(1-.4*t)*(.8+.5*dep)+R.uniform(-8,8),t,R.uniform(.55,1.25)))
    for _ in range(330):
        t=R.random()**1.5*.96;ph=R.uniform(-1.35,1.35);r=TR*Sx*((1-t)**.92)*R.uniform(.80,1.0);lights.append((bx+math.sin(ph)*r,by-34-(hh-40)*t+r*.28*(.7+.5*math.cos(ph)),t,R.uniform(.22,.62)))
    for i in range(64):
        t=((i+.5)/64)**1.4*.90;ph=(i*2.39996)%(2*math.pi)
        if math.cos(ph)<.05:continue
        r=TR*Sx*((1-t)**.92)*.92;x,y=bx+math.sin(ph)*r,by-34-(hh-40)*t+r*.34*(.8+.4*math.cos(ph))+7;q=R.uniform(5.6,8.4)*(1-.45*t);col=R.choice([(.80,.075,.045),(.80,.075,.045),(.72,.33,.10),(.26,.30,.42)])
        A.line([(x,y-q-4),(x,y-q)],(.6,.35,.15),1);A.dot(x,y,q,tuple(c*.42 for c in col));A.dot(x-q*.12,y-q*.12,q*.80,tuple(c*.78 for c in col));A.dot(x-q*.22,y-q*.24,q*.45,col);balls.append((x-q*.32,y-q*.36,q*.17,(1,.72,.45)))
    return A,lights,balls,(bx,top)
def star(A,x,y,r,col,n=8,q=.30,rot=0):
    A.poly([(x+math.sin(math.pi*i/n+rot)*(r*(1 if i%4==0 else .62) if i%2==0 else r*q),y-math.cos(math.pi*i/n+rot)*(r*(1 if i%4==0 else .62) if i%2==0 else r*q)) for i in range(2*n)],col)
def candle(A,fl,x,y,h,w,R,lit=1.):
    """wax with drips, glowing near the flame"""
    c=A.c;g=C.LinearGradient(0,y-h,0,y);g.add_color_stop_rgba(0,1.0,.70,.38,1);g.add_color_stop_rgba(.28,.86,.52,.27,1);g.add_color_stop_rgba(1,.42,.23,.14,1)
    c.set_source(g);c.rectangle(x-w/2,y-h,w,h);c.fill();c.set_source_rgba(.16,.07,.05,.50);c.rectangle(x+w*.16,y-h+w*.5,w*.34,h-w*.5);c.fill()
    for _ in range(3):
        q=R.uniform(-.45,.45)*w;l=h*R.uniform(.12,.45);A.line([(x+q,y-h),(x+q,y-h+l)],(1,.66,.36),w*.24);A.dot(x+q,y-h+l,w*.17,(1,.66,.36))
    A.line([(x,y-h),(x+.6,y-h-w*.55)],(.10,.05,.03),max(1,w*.13));fl.append((x+R.uniform(-.5,.5),y-h-w*.45,w*1.0*lit))
def flames(fl):
    A=L();c=A.c
    for x,y,s in fl:
        for k,col in((1,(1,.34,.06)),(.74,(1,.62,.18)),(.46,(1,.92,.62))):
            hh=s*3.1*k;ww=s*.62*k;yb=y+s*.1;c.new_path();c.move_to(x,yb);c.curve_to(x-ww*1.25,yb-hh*.18,x-ww*.72,yb-hh*.55,x+s*.05,yb-hh);c.curve_to(x+ww*.62,yb-hh*.56,x+ww*1.25,yb-hh*.18,x,yb);c.set_source_rgba(*col,1);c.fill()
    return A
BR=(.23,.115,.050);BD=(.095,.045,.026);BH=(.95,.50,.18)
def chandelier(A,fl,R):
    x,y=P(-3.36,2.86,8.3);rx,ry=134,25
    A.line([(x,0),(x,y-215)],BD,5)
    for i in range(26):A.dot(x,i*9-60+y-215-170,4.2,BR,1,1.4);A.dot(x-1.2,i*9-61+y-215-170,1.2,BH,.6)
    arms=[(math.cos(a),math.sin(a)) for a in [i*2*math.pi/10+.31 for i in range(10)]];arms.sort(key=lambda q:q[1])
    for pas in(0,1):
        for cx,s in arms:
            if (s>0)!=(pas==1):continue
            X,Y=x+cx*rx,y+s*ry;d=.72+.28*s
            for col,w,o in((BD,8*d,0),(BR,5*d,0),(BH,1.3*d,-1.6)):A.curve([(x+cx*8,y-34+o),(x+cx*rx*.36,y+62*d+o),(X-cx*6,y+66*d+s*ry+o),(X,Y+o)],col,w,1 if o==0 else .55)
            for g in(-1,1): # little scrolls
                q=[(x+cx*rx*(.52)+math.cos(t)*t*2.1*g,y+43*d+s*ry*.5-9+math.sin(t)*t*2.1) for t in np.linspace(0,7,26)];A.line(q,BR,2.4*d);A.line([(a,b-.8) for a,b in q[10:]],BH,.7,.45)
            A.poly([(X-13*d,Y-2),(X+13*d,Y-2),(X+7*d,Y+6*d),(X-7*d,Y+6*d)],BR);A.line([(X-13*d,Y-2),(X+13*d,Y-2)],BH,1.5,.8)
            for g in(-9,0,9):
                l=R.uniform(8,20)*d;A.line([(X+g*d,Y+4),(X+g*d,Y+4+l)],(.5,.24,.12),.8);A.poly([(X+g*d,Y+2+l),(X+g*d+2.6,Y+8+l),(X+g*d,Y+17+l),(X+g*d-2.6,Y+8+l)],(.85,.42,.22));A.line([(X+g*d-.8,Y+5+l),(X+g*d-.8,Y+11+l)],(1,.85,.62),1)
            candle(A,fl,X,Y-2,(56+R.uniform(-9,8))*d,9.5*d,R)
        if pas==0:
            pr=[(-215,3),(-200,9),(-188,6),(-170,13),(-150,18),(-132,9),(-110,7),(-85,12),(-60,22),(-36,26),(-14,20),(8,11),(24,15),(40,9),(54,3),(66,5),(76,1)]
            A.poly([(x-w,y+h) for h,w in pr]+[(x+w,y+h) for h,w in pr[::-1]],BR);A.poly([(x+w*.15,y+h) for h,w in pr]+[(x+w,y+h) for h,w in pr[::-1]],BD);A.line([(x-w*.62,y+h) for h,w in pr],BH,1.6,.55)
            for i in range(10): # bead strings from crown to arms
                a=i*2*math.pi/10+.31;X,Y=x+math.cos(a)*rx,y+math.sin(a)*ry
                for t in np.linspace(0,1,24):
                    X1=x+(X-x)*t;Y1=(y-172)*(1-t)+(Y-20)*t+math.sin(t*math.pi)*50;A.dot(X1,Y1,1.9,(.62,.30,.16));A.dot(X1-.6,Y1-.6,.8,(1,.78,.52),.9)
    for i in range(10):
        a,b=arms_xy(i,x,y,rx,ry),arms_xy(i+1,x,y,rx,ry)
        if math.sin(i*2*math.pi/10+.6)<-.2:continue
        for t in np.linspace(0,1,15):X1=a[0]+(b[0]-a[0])*t;Y1=a[1]+(b[1]-a[1])*t+math.sin(t*math.pi)*25+4;A.dot(X1,Y1,1.8,(.70,.34,.18));A.dot(X1-.5,Y1-.5,.7,(1,.82,.55))
def arms_xy(i,x,y,rx,ry):a=i*2*math.pi/10+.31;return x+math.cos(a)*rx,y+math.sin(a)*ry
def stand(A,fl,R,wx,z,h,s,n=5):
    x,yb=P(wx,0,z);k=F/z;y=yb-h*k
    for g in(-1,0,1):A.curve([(x,yb-40*s),(x+g*18*s,yb-28*s),(x+g*24*s,yb-6*s),(x+g*40*s,yb+(3 if g else 10)*s)],BD,8*s);A.curve([(x,yb-42*s),(x+g*16*s,yb-30*s),(x+g*22*s,yb-8*s),(x+g*38*s,yb+(1 if g else 8)*s)],BR,3.5*s)
    A.line([(x,yb-34*s),(x,y)],BD,9*s);A.line([(x-1.5*s,yb-34*s),(x-1.5*s,y)],BR,4.5*s);A.line([(x-3*s,yb-40*s),(x-3*s,y)],BH,1.1*s,.6)
    for q in(.12,.42,.70,.92):Y=yb+(y-yb)*q;A.dot(x,Y,10*s,BD,1,.62);A.dot(x-1.5*s,Y-1.5*s,7*s,BR,1,.62);A.dot(x-3*s,Y-3*s,2*s,BH,.8)
    o=[(i-(n-1)/2) for i in range(n)]
    for i in sorted(o,key=lambda v:-abs(v)):
        X=x+i*34*s;Y=y-(14 if i==0 else 0)*s+abs(i)*3*s-26*s
        if i:
            for col,w,q in((BD,8*s,0),(BR,4.6*s,-1),(BH,1.2*s,-2.6*s)):A.curve([(x,y+26*s+q),(x+i*18*s,y+44*s+q),(X,y+34*s+q),(X,Y+q)],col,w,1 if q>-1.5 else .6)
        else:A.line([(x,y),(x,Y)],BR,6*s)
        A.poly([(X-12*s,Y-2),(X+12*s,Y-2),(X+6*s,Y+7*s),(X-6*s,Y+7*s)],BR);A.line([(X-12*s,Y-2),(X+12*s,Y-2)],BH,1.5,.8);candle(A,fl,X,Y-2,(62+R.uniform(-22,12))*s,10.5*s,R)
def cable():
    """the string of lights runs over the floor, to a little board, and on to the code"""
    p=[(1.45,8.55),(.75,8.15),(.35,7.3),(.55,6.55),(.10,6.05),(-.50,6.12),(-.92,5.86)];q=[(-1.18,5.88),(-1.7,6.12),(-2.4,5.72),(-3.2,5.85),(-3.9,6.15),(-4.7,5.75),(-5.6,5.8),(-6.8,6.1)]
    def spl(p):
        o=[]
        for i in range(len(p)-1):
            a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
            for t in np.linspace(0,1,24,endpoint=False):o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
        return o+[p[-1]]
    return spl(p),spl(q)
def cat(A,x,y,s,col=(.018,.012,.016)):
    c=A.c;c.save();c.translate(x,y);c.scale(s,s);c.new_path();c.move_to(-13,0);c.curve_to(-17,-14,-13,-26,-7,-33);c.curve_to(-9,-37,-9.5,-41,-8.5,-44);c.line_to(-8.8,-52);c.line_to(-4.6,-48.2);c.curve_to(-2,-49.2,1,-49.2,3.2,-48.2);c.line_to(7.2,-52);c.line_to(7.4,-44);c.curve_to(8.2,-40,7.4,-36,5.6,-33);c.curve_to(12,-25,15,-13,12.6,0);c.close_path();c.set_source_rgba(*col,1);c.fill()
    c.new_path();c.move_to(10,-3);c.curve_to(24,-1,27,9,21,20);c.curve_to(18.5,25,14,25,14.5,21);c.set_line_width(4.4);c.stroke();c.restore()
