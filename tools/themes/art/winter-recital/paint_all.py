from gouache import *
from lid import LIDPTS
D=np.fromfile('h.raw','f4').reshape(H,W,10);ID=D[...,0].astype('i4');S,A_,C_,AO,AX,Z,NX,NY,RF=[D[...,i] for i in range(1,10)]
S,A_,C_,RF=[cv2.GaussianBlur(np.minimum(q,4),(0,0),s) for q,s in((S,2.2),(A_,3.5),(C_,3.0),(RF,3.5))]
FLOOR,WALL,BLACK,IVORY,EBONY,GOLD,PAPER,SNOW,GA,GB,GC,RIB,WOOD,VELVET,BRASS,BOARD,BOOK=range(1,18)
is_=lambda *k:np.isin(ID,k).astype('f4')
w_=(1,1,1)
def base():
    sky=outside();sm=cv2.GaussianBlur(sky,(0,0),5);sky=sky*.62+sm*.38
    glass=is_(0)*(yy<760)*(xx>1100);sky=flakes(sky,glass)
    # stone: almost one black, with a few warm passes
    wall=ramp((C_*.36+A_*.16)*(1+.5*(xx<1000))+(NB2-.5)*.10,[(0,CHAR),(.13,UMB),(.30,hx('#483937')),(.52,BRN),(.85,hx('#66493f'))],NV,.10,.03)
    wood=ramp(C_*.50+A_*.30+(NB2-.5)*.10,[(0,hx('#2b2828')),(.15,hx('#372f2e')),(.32,hx('#463734')),(.55,hx('#5a423b'))],NV,.12,.03)
    o=wall
    o=lay(o,is_(WOOD),wood,0,soft=.7);o=lay(o,is_(BOARD),hx('#262324'),0,soft=.7)
    bl=(C_*.62+A_*.34+.05)*np.clip(AO*1.25-.1,0,1)*(.75+.5*NB2);h=AX%2
    pals=[((0,.26),'#2f2829 #4a3130 #683b36 #8a4a3f'),((.26,.46),'#2b2b2e #37393f #474a52 #5a5d66'),((.46,.66),'#2d2828 #3f3432 #584238 #775643'),((.66,.84),'#292627 #342e2e #443937 #594843'),((.84,1.01),'#352d2b #54433a #7b5f4b #a58263')]
    for (a,b),c in pals:
        m=is_(BOOK)*(h>=a)*(h<b);c=[hx(q) for q in c.split()];o=lay(o,m,ramp(bl,[(0,c[0]),(.10,c[1]),(.24,c[2]),(.48,c[3])],NV,.10,.03),0,soft=.6)
    o=lay(o,is_(BOOK)*(AX>=2)*(bl>.12),TAN,.2,NV,.6,.55)
    o=lay(o,glass,sky,.22,NF,1.4,edge=.14)
    # dark reveal round the glass, drawn with a loaded brush
    ring=np.clip(cv2.GaussianBlur(cv2.dilate(glass,np.ones((9,9),'u1'))-glass,(0,0),1),0,1);o=lay(o,ring*(is_(WALL)+is_(0)>0),INK,.35,NF,1.2)
    # a pale edge where the light catches a pier
    pe=is_(WALL)*(NX<-.25)*(xx>1100)*(Z>11.5);o=lay(o,pe*(NB2>.35),hx('#6d5350'),.7,NV,1.6,.8);pe=is_(WALL)*(NX>.35)*(xx>1100)*(Z>11.5);o=lay(o,pe*(NB2<.6),hx('#54454a'),.8,NV,1.6,.7)
    # the floor: matt boards, brown and rust over charcoal. Nothing shines here
    fm=is_(FLOOR)+is_(SNOW)*(yy>748);zz=F*EYE/np.maximum(yy-HY,40);wx=(xx-CX)/F*zz
    def fn(sx,sz,sd,o=4):
        r=np.random.default_rng(sd);a=np.zeros((H,W),'f4');k=1.;t=0
        for i in range(o):
            g=r.random((96,160),dtype='f4');u=(wx/sx*2**i+40)%158;v=(zz/sz*2**i)%94;a+=k*cv2.remap(g,u.astype('f4'),v.astype('f4'),cv2.INTER_CUBIC);t+=k;k*=.55
        return a/t
    n1,n2,n3=fn(1.25,1.0,3),fn(.50,.30,5,3),fn(2.6,1.9,8,3)
    right=ss(1000,1500,xx);v=(n1-.5)*1.1+(n2-.5)*.55+C_*.22+S*.16*right
    fl=ramp(v+.20,[(0,hx('#292526')),(.13,hx('#332c2b')),(.25,hx('#41332f')),(.40,hx('#553e38')),(.56,hx('#6e4a40')),(.74,hx('#8a5848'))],ND,.16,.025)
    o=lay(o,fm,fl,0,soft=.8)
    A=L();q=random.Random(4) # a few board lines, drawn and lost again
    for i in range(-14,12):
        X=i*.62;zs=np.linspace(4.3,11.6,30);seg=[]
        for z_ in zs:
            if q.random()<.22:
                if len(seg)>1:A.line(seg,w_,q.uniform(1.2,3.0),.9)
                seg=[]
            seg.append(P(X+q.uniform(-.01,.01),0,z_))
        if len(seg)>1:A.line(seg,w_,2,.9)
    o=lay(o,A.arr()[1][...,0]*is_(FLOOR),hx('#231f20'),.35,ND,.8,.85)
    # snow: thick cream in torn sheets, rust and ink showing through it
    core=1.10*np.exp(-((wx+.2)/4.9)**2)*ss(8.3,11.4,zz)+1.02*np.exp(-((wx-.75+.12*(zz-8))/1.75)**2)*ss(3.9,5.6,zz)+.55*np.exp(-((wx-3.1)/1.0)**2-((zz-6.2)/2.0)**2)+.34*np.exp(-((wx+1.6)/1.5)**2-((zz-6.3)/1.3)**2)
    m=core+(n3-.5)*1.5+(n1-.5)*1.55+(n2-.5)*1.05-.70-.9*ss(1080,960,xx)-2*ss(1110,1170,yy)-.55*ss(.60,.72,n3);sm=ss(-.035,.035,m)*fm
    o=lay(o,ss(-.20,-.06,m)*fm,hx('#7a4c40'),.95,ND,4,.75);o=lay(o,cv2.GaussianBlur(np.roll(sm,(7,3),(0,1)),(0,0),2),INK,.55,ND,2,.85)
    lv=.52+(n3-.5)*.9+(n2-.5)*.75+S*.22*right-.30*np.exp(-((xx-2125)/330)**2-((yy-925)/60)**2)-.22*(yy<800)
    sn=ramp(lv,[(0,hx('#6f6367')),(.10,hx('#927a74')),(.22,hx('#c0906f')),(.33,hx('#dcaa7c')),(.45,CREAM),(.80,hx('#f7d6a8'))],ND,.14,.02)
    o=lay(o,sm,sn,.80,ND,3.4,edge=.09)
    tears=ss(.655,.70,fn(1.0,.16,13,3))*ss(.42,.60,n1)*sm;o=lay(o,tears,hx('#3b2f2e'),.75,ND,2.0,.92);o=lay(o,ss(.60,.66,fn(.6,.22,17,3))*ss(.60,.40,n1)*sm,hx('#a8674f'),.8,ND,2.2,.75)
    hs=is_(SNOW)*(yy<=748);o=lay(o,hs,ramp(ND*.8,[(0,TAN),(.3,PEACH),(.55,CREAM)],NF,.3),.6,ND,1.5)
    # presents
    top=(NY>.7);g=S*.5+C_*.35+A_*.22+.35*top
    for k,c in((GA,'#3a2a2b #6b302e #9c3d35 #c04c3e'),(GB,'#232326 #303238 #42454d #5c6069')):
        c=[hx(q) for q in c.split()];o=lay(o,is_(k),ramp(g,[(0,c[0]),(.12,c[1]),(.33,c[2]),(.58,c[3])],NH,.18),.18,NF,1.2)
    for v,c in((0,'#4b3a36 #7d5d4c #b98767 #e0ab7c'),(1,'#3a2a2b #6b302e #9c3d35 #b8483b')):
        c=[hx(q) for q in c.split()];o=lay(o,is_(GC)*(AX==v),ramp(g,[(0,c[0]),(.12,c[1]),(.33,c[2]),(.58,c[3])],NH,.18),.18,NF,1.)
    o=lay(o,is_(RIB),ramp(g,[(0,hx('#5a4035')),(.14,TAN),(.36,PEACH),(.6,CREAM)],NF,.2),.2,NF,1.)
    return o,sky,glass
def silhouettes(o):
    # the piano: one big black
    pm=is_(BLACK,EBONY);o=lay(o,pm,INK,.16,NF,1.0)
    o=lay(o,pm*((C_*.6+A_*.5+S*.3)>.20)*(NY>.6),hx('#4d3f3e'),.7,NH,1.6,.8);
    e=np.clip(pm-np.roll(pm,4,0),0,1)*(NY>-.2)*(yy<840)*(xx>1100);o=lay(o,e*(NB2>.25),hx('#a5735c'),.7,NH,1.1,.85)
    o=lay(o,is_(GOLD),ramp(C_*.5+A_*.4+.12,[(0,BRN),(.3,TAN),(.6,PEACH)],NH,.4),.3,NF,1.,.9);o=lay(o,is_(BRASS),BRN,.2,NF,.8)
    o=lay(o,is_(IVORY),ramp((NY>.6)*.6+.2+C_*.2,[(0,TAN),(.35,PEACH),(.62,CREAM),(.9,hx('#f7d9ae'))],NH,.2),.1,NF,.6);o=lay(o,is_(EBONY),INK,.05,NF,.4)
    q=is_(PAPER);o=lay(o,q,ramp(.55+(NB-.5)*.7,[(0,PEACH),(.5,CREAM),(.85,hx('#f7dbb2'))],NH,.3),.3,NF,1.1);o=lay(o,q*(AX==1),hx('#4a3a38'),.5,NF,.55,.8)
    o=lay(o,is_(VELVET),ramp(C_*.5+S*.4+.3*(NY>.6),[(0,hx('#3b2626')),(.2,hx('#6b302e')),(.45,hx('#96403a')),(.7,CORAL)],NH,.25),.2,NF,1.)
    kx=np.where(is_(IVORY).any(0))[0];Q=L();x0,x1=kx.min(),kx.max();n=36
    for i in range(1,n):
        u=(i/n)**1.10;x=x0+(x1-x0)*u;c=np.where(ID[:,min(int(x),x1)]==IVORY)[0]
        if not len(c):continue
        t,b=c.min(),c.max()+1;Q.line([(x,t),(x-3,b)],w_,.9,.55)
        if i%7 not in(2,6):Q.line([(x+4.5,t-3.5),(x-.5,t+(b-t)*.52)],w_,3.1+1.2*u)
    return lay(o,Q.arr()[1][...,0],INK,.04,NF,.35)
R=random.Random(21)
def sprig(A,x,y,a,l,col,n=9,w=1.7,sp=.8):
    for i in range(n):
        u=i/(n-1);px=x+math.cos(a)*l*u;py=y+math.sin(a)*l*u+l*.10*u*u
        for s in(-1,1):
            b=a+s*R.uniform(.4,1.0)*sp;q=l*(.34-.16*u)*R.uniform(.7,1.2);A.line([(px,py),(px+math.cos(b)*q,py+math.sin(b)*q)],col,w)
    A.line([(x,y),(px,py)],col,w)
def leaf(A,x,y,a,l,col):
    c,s=math.cos(a),math.sin(a);A.poly([(x+c*u*l-s*v*l,y+s*u*l+c*v*l) for u,v in((0,0),(.2,.16),(.32,.09),(.5,.22),(.62,.10),(.8,.15),(1,0),(.8,-.15),(.62,-.10),(.5,-.22),(.32,-.09),(.2,-.16))],col)
def foliage(o,pts,size,dens,snow=.3,berry=.12,dust=.25):
    """a dark mass of fir and holly along a line, with cream and dusty dabs in it"""
    K,Q,B,E=L(),L(),L(),L()
    for x,y in pts:
        for _ in range(dens):
            X,Y=x+R.gauss(0,size*.42),y+R.gauss(0,size*.30);a=R.uniform(0,6.28);l=size*R.uniform(.35,.85)
            if R.random()<.55:sprig(K,X,Y,a,l,w_)
            else:leaf(K,X,Y,a,l*.62,w_)
            if R.random()<dust:leaf(E,X,Y-2,a+.3,l*.34,w_)
            if R.random()<snow:Q.dot(X,Y-size*.16,size*R.uniform(.05,.15),w_,1,R.uniform(.35,.6))
            if R.random()<berry:B.dot(X,Y,size*R.uniform(.045,.085),w_)
    o=lay(o,K.arr()[1][...,0],INK,.10,NF,.5);o=lay(o,E.arr()[1][...,0],hx('#6b4c48'),.5,NF,.7,.8);o=lay(o,Q.arr()[1][...,0],hx('#e9bb8b'),.6,NH,1.2);b=B.arr()[1][...,0];o=lay(o,b,hx('#b8483d'),.15,NF,.6);return lay(o,b*np.roll(b,(3,3),(0,1))*0+np.clip(b-np.roll(b,(3,2),(0,1)),0,1),hx('#ef9a78'),.2,NF,.5)
def tree_layer(o):
    bx,by=2125,886;top=128;hh=by-top;TR=262;K,E,SN,DT=L(),L(),L(),L();dots_=[]
    K.poly([(bx-15,by+16),(bx+15,by+16),(bx+5,top+60),(bx-5,top+60)],w_)
    def rad(t):return TR*(1-t)**.86*(.90+.10*math.sin(t*39))+5
    K.poly([(bx-rad(t)*.80,by-30-(hh-26)*t+rad(t)*.12) for t in np.linspace(0,1,60)]+[(bx+rad(t)*.80,by-30-(hh-26)*t+rad(t)*.12) for t in np.linspace(1,0,60)],w_)
    for i in range(1500):
        t=R.random()**1.3*.985;x=R.choice([-1,1])*R.random()**.55;r=rad(t);y0=by-34-(hh-34)*t;ex=bx+x*r*R.uniform(.86,1.10);ey=y0+r*R.uniform(.10,.30);l=(11+34*(1-t))*R.uniform(.6,1.1);a=math.atan2(.42,x*1.0)
        sprig(K,ex-math.cos(a)*l*.7,ey-math.sin(a)*l*.7,a,l,w_,6,1.8)
        if R.random()<.30 and abs(x)<.96:sprig(E,ex-math.cos(a)*l*.6,ey-math.sin(a)*l*.6-3,a,l*.55,w_,4,1.5)
        if R.random()<.10:SN.dot(ex-R.uniform(0,12)*x,ey-3,R.uniform(1.5,5)*(1.15-t),w_,1,.42)
    # the lamps: round dabs of paint, no two alike
    n=0;P_=[]
    while n<620:
        t=R.random()**1.32*.97;x=R.uniform(-1,1);y=by-30-(hh-30)*t+rad(t)*(.20-.12*x*x)+R.uniform(-5,5);X=bx+x*rad(t)*.98;q=R.random()**2.6*4.0+1.35
        if any(abs(X-a)<q+c+2.4 and abs(y-b)<q+c+2.4 for a,b,c,_ in P_[-260:]):continue
        P_.append((X,y,q*(1-.25*t),R.choices(range(5),[46,20,16,12,6])[0]));n+=1
    balls=[]
    for i in range(34):
        t=((i+.5)/34)**1.35*.88;x=math.sin(i*2.4)*.86;balls.append((bx+x*rad(t),by-34-(hh-34)*t+rad(t)*.24+8,R.uniform(6.5,11)*(1-.4*t)))
    k=K.arr()[1][...,0]*(1-((is_(GA,GB,GC,RIB)>0)).astype('f4'));o=lay(o,cv2.GaussianBlur(k,(0,0),7),CHAR,.9,NF,2,.35);o=lay(o,k,INK,.06,NF,.35)
    o=lay(o,E.arr()[1][...,0]*k,hx('#3b3636'),.4,NF,.5,.9);o=lay(o,SN.arr()[1][...,0]*k,hx('#8b7470'),.7,NH,1.,.75)
    BL,BH_=L(),L()
    for x,y,q in balls:BL.dot(x,y,q,w_);BH_.dot(x-q*.28,y-q*.30,q*.36,w_)
    b=BL.arr()[1][...,0]*k;o=lay(o,b,hx('#a33f37'),.18,NF,.8);o=lay(o,BH_.arr()[1][...,0]*k,hx('#ea8a68'),.2,NF,.6)
    off=o.copy();cols=[CREAM,PEACH,hx('#e0705a'),hx('#b8655a'),hx('#ffe6bd')]
    halo=L();[halo.dot(x,y,q*2.3,w_) for x,y,q,c in P_ if q>2.7];o=lay(o,halo.arr()[1][...,0]*np.maximum(k,.0),hx('#5b3d39'),.7,NF,1.5,.75)
    for c in range(5):
        A=L();[A.dot(x,y,q,w_,1,R.uniform(.85,1.15)) for x,y,q,g in P_ if g==c];o=lay(o,A.arr()[1][...,0]*np.clip(k*1.4,0,1),cols[c],.10,NF,.45)
    St=L();star(St,bx,top-2,30,w_,8,.27);h=L();h.dot(bx,top-2,34,w_);o=lay(o,h.arr()[1][...,0],hx('#a5604f'),.9,NB,9,.55);sa=St.arr()[1][...,0];off=lay(off,sa,hx('#6b4c40'),.1,NF,.5);o=lay(o,sa,hx('#f7cf98'),.1,NF,.5);s2=L();star(s2,bx,top-2,15,w_,8,.35,.39);o=lay(o,s2.arr()[1][...,0],hx('#fff0d2'),.05,NF,.4)
    return o,off
def candles(o,C):
    """thick cream wax. C: x, foot y, height, width"""
    hal,wx,sh,dr,fo,fi,wk=[L() for _ in range(7)]
    for x,y,h,w in C:
        le=R.uniform(-.018,.018)*h;X=x+le
        wx.poly([(x-w*.53,y),(X-w*.47,y-h+2),(X-w*.2,y-h-2),(X+w*.25,y-h+1),(X+w*.48,y-h-1),(x+w*.52,y)],w_)
        sh.poly([(x+w*.12,y),(X+w*.16,y-h+w*.7),(X+w*.48,y-h+w*.2),(x+w*.52,y)],w_)
        for _ in range(3):
            q=R.uniform(-.42,.3)*w;l=h*R.uniform(.15,.55);dr.line([(X+q,y-h+2),(X+q-le*.3,y-h+l)],w_,w*.17);dr.dot(X+q-le*.3,y-h+l,w*.13,w_)
        wk.line([(X,y-h),(X+1,y-h-w*.34)],w_,2.2);fy=y-h-w*.22;f=w*1.75;b=R.uniform(-.16,.16)*w
        for A,k in((fo,1.),(fi,.70)):
            A.c.new_path();A.c.move_to(X,fy);A.c.curve_to(X-w*.42*k,fy-f*.18,X-w*.30*k,fy-f*.55*k,X+b,fy-f*1.25*k);A.c.curve_to(X+w*.24*k,fy-f*.6*k,X+w*.42*k,fy-f*.2,X,fy);A.c.set_source_rgba(1,1,1,1);A.c.fill()
        hal.dot(X+b*.5,fy-f*.55,w*1.75,w_,1,1.45)
    g=lambda A:A.arr()[1][...,0]
    o=lay(o,g(hal),hx('#8a5548'),1.0,NV,w*.5,.42);o=lay(o,g(wx),hx('#eab981'),.12,NV,.6);o=lay(o,g(sh),hx('#b27f5c'),.8,NV,1.0,.85);o=lay(o,g(dr),hx('#f8d8a6'),.3,NV,.6);o=lay(o,g(wk),INK,0,NF,.4);o=lay(o,g(fo),hx('#f0935a'),.12,NF,.6);return lay(o,g(fi),hx('#fff1d3'),.08,NF,.5)
def chandelier2(o):
    x,y=1476,322;K,E=L(),L();C=[];K.line([(x,0),(x,y+40)],w_,13)
    for i in range(30):K.dot(x+R.uniform(-3,3),i*10,R.uniform(8,15),w_,1,1.2)
    arms=[(math.cos(i*math.pi/5+.24),math.sin(i*math.pi/5+.24)) for i in range(10)];arms.sort(key=lambda q:q[1])
    for c,s in arms:
        X,Y=x+c*196,y+s*24;K.curve([(x,y-10),(x+c*66,y+78),(X-c*10,y+72+s*16),(X,Y)],w_,9);K.curve([(x,y+34),(x+c*70,y-34),(x+c*120,y+8),(x+c*140,y+46)],w_,5)
        K.poly([(X-17,Y-5),(X+17,Y-5),(X+11,Y+7),(X+5,Y+20),(X-5,Y+20),(X-11,Y+7)],w_);[leaf(K,X+R.uniform(-12,12),Y+R.uniform(0,16),R.uniform(0,6.28),R.uniform(12,24),w_) for _ in range(6)]
        for g in(-12,0,11):
            l=R.uniform(16,54);K.line([(X+g,Y+4),(X+g+R.uniform(-3,3),Y+4+l)],w_,2.6);K.dot(X+g,Y+6+l,3.6,w_,1,1.6)
        C.append((X,Y-4,R.uniform(70,92)+s*12,15.5))
    pr=[(-190,9),(-150,24),(-112,17),(-80,30),(-40,25),(-6,38),(30,48),(52,34),(70,16),(92,20),(108,9),(124,3)];K.poly([(x-w,y+h) for h,w in pr]+[(x+w,y+h) for h,w in pr[::-1]],w_)
    for i in range(10): # swags of beads
        a,b=arms[i],arms[(i+3)%10]
        for d in(34,62):
            p=[(x+(a[0]*(1-t)+b[0]*t)*190,y+20+(a[1]*(1-t)+b[1]*t)*22+math.sin(t*math.pi)*d) for t in np.linspace(0,1,26)];K.line(p,w_,2.2);[K.dot(px,py,R.uniform(1.8,3.6),w_) for px,py in p]
            for px,py in p:
                if R.random()<.30:E.dot(px-1,py-1,R.uniform(1.0,2.5),w_)
        for t in np.linspace(0,1,22):
            px,py=x+a[0]*170*t,(y-178)*(1-t)+(y+4)*t+math.sin(t*math.pi)*34;K.dot(px,py,R.uniform(2,4),w_)
            if R.random()<.35:E.dot(px-1,py-1,R.uniform(1.1,2.6),w_)
    back=[q for q,(c,s) in zip(C,arms) if s<0];front=[q for q,(c,s) in zip(C,arms) if s>=0]
    o=candles(o,back);k=K.arr()[1][...,0];o=lay(o,k,INK,.10,NF,.5);o=foliage(o,[(x+R.gauss(0,34),R.uniform(20,y+60)) for _ in range(46)]+[(x+R.uniform(-165,165),y+34+R.gauss(0,12)) for _ in range(44)],34,2,.02,.10,.42)
    o=lay(o,E.arr()[1][...,0],hx('#b98268'),.2,NF,.45);return candles(o,front)
def stand2(o,x,yb,y,s,off):
    K=L();C=[]
    for g in(-1,0,1):K.curve([(x,yb-46*s),(x+g*20*s,yb-32*s),(x+g*26*s,yb-6*s),(x+g*46*s,yb+(3 if g else 12)*s)],w_,9*s)
    K.line([(x,yb-34*s),(x,y)],w_,10*s)
    for q in(.10,.34,.58,.80,.95):K.dot(x,yb+(y-yb)*q,12*s,w_,1,.65)
    for d,h in sorted(off,key=lambda v:-abs(v[0])):
        X=x+d*s;Y=y-26*s-(18*s if d==0 else 0)+abs(d)*.10*s
        if d:K.curve([(x,y+26*s),(x+d*.5*s,y+50*s),(X,y+38*s),(X,Y)],w_,8*s)
        else:K.line([(x,y),(x,Y)],w_,8*s)
        K.poly([(X-16*s,Y-3),(X+16*s,Y-3),(X+9*s,Y+9*s),(X-9*s,Y+9*s)],w_)
        for g in(-9,6):l=R.uniform(8,30)*s;K.line([(X+g*s,Y),(X+g*s,Y+l)],w_,3*s)
        C.append((X,Y-3,h*s,15.5*s))
    e=K.arr()[1][...,0];o=lay(o,e,INK,.08,NF,.5);o=lay(o,np.clip(e-np.roll(e,3,1),0,1)*(NB2>.3),hx('#8d6350'),.7,NV,.8,.8);return candles(o,C)
def branches(o):
    K=L()
    def br(x,y,a,l,w):
        if l<9 or w<.7:return
        p=[(x,y)]
        for i in range(5):a+=R.uniform(-.28,.28);x+=math.cos(a)*l/5;y+=math.sin(a)*l/5;p.append((x,y))
        K.line(p,w_,w)
        for _ in range(2):br(*p[R.randrange(2,6)],a+R.choice([-1,1])*R.uniform(.45,1.0),l*R.uniform(.50,.75),w*.62)
        if R.random()<.5:leaf(K,x,y,a,R.uniform(9,16),w_)
    for x,y,a,l,w in((1178,300,.9,120,7),(1172,470,-.3,86,5),(1382,180,.8,104,6),(1655,150,.95,120,6.5),(1668,360,.25,90,5),(1945,130,2.2,128,7),(1938,330,2.9,84,5),(1396,560,-.5,70,4.5),(2432,300,2.3,120,7),(2436,470,3.3,80,5),(1950,560,3.5,66,4)):br(x,y,a,l,w)
    return lay(o,K.arr()[1][...,0],hx('#2b2627'),.30,NF,.8)
def cord(o):
    p,q=cable();K,D_,E=L(),L(),L();f=lambda c:P(c[0],.012,c[1])
    for path in(p,q):K.line([f(c) for c in path],w_,4)
    d=0;off=0
    for path,k in((p,1),(q,.6)):
        for i in range(1,len(path)):
            d+=math.dist(path[i],path[i-1])
            if d>.23:d=0;x,y=f(path[i]);(D_ if x>960 else E).dot(x+R.uniform(-4,4),y-4,R.uniform(2.3,3.7),w_)
    bz=5.87;B=[P(-1.20,.03,bz-.12),P(-.90,.03,bz-.12),P(-.90,.03,bz+.10),P(-1.20,.03,bz+.10)];b=L();b.poly(B[:2]+[(B[1][0],B[1][1]+8),(B[0][0],B[0][1]+8)],w_);b2=L();b2.poly(B,w_)
    at=lambda u,v:((B[0][0]*(1-u)+B[1][0]*u)*(1-v)+(B[3][0]*(1-u)+B[2][0]*u)*v,B[0][1]*(1-v)+B[3][1]*v);c=L();c.poly([at(.46,.28),at(.92,.28),at(.92,.5),at(.46,.5)],w_);c.poly([at(.28,.86),at(.95,.86),at(.95,.96),at(.28,.96)],w_);c.poly([at(.1,.05),at(.95,.05),at(.95,.14),at(.1,.14)],w_);u=L();u.poly([at(-.07,.52),at(.17,.52),at(.17,.82),at(-.07,.82)],w_);le=L();le.dot(*at(.34,.68),3.4,w_)
    g=lambda A:A.arr()[1][...,0];o=lay(o,g(K),INK,.25,NF,.6);o=lay(o,g(E),hx('#8a5c4a'),.1,NF,.5);o=lay(o,cv2.GaussianBlur(g(D_),(0,0),2)*2.2,hx('#6a3f36'),.1,NF,.5);o=lay(o,g(D_),hx('#f6cf98'),.1,NF,.5);o=lay(o,g(b),INK,.1,NF,.5);o=lay(o,g(b2),hx('#5a6470'),.12,NF,.5);o=lay(o,g(c),INK,.05,NF,.4);o=lay(o,g(u),hx('#c9a083'),.1,NF,.4);return lay(o,g(le),hx('#ffb066'),0,NF,.3)
def field():
    """which way the brush goes, and how big it is"""
    a=np.full((H,W),math.pi/2,'f4')+(NB2-.5)*.35;fl=(is_(FLOOR)+is_(SNOW)*(yy>748))>0;a=np.where(fl,(NB2-.5)*.45+.10*(xx-CX)/F,a)
    sk=is_(0)*(yy<760)*(xx>1100)>0;a=np.where(sk,math.pi/2+(NB2-.5)*.9,a);a=np.where(is_(BLACK)>0,-.35+(NB2-.5)*1.0,a)
    t=np.exp(-(((xx-2125)/250)**4+((yy-560)/420)**4));a=np.where(t>.5,math.pi/2+(xx-2125)/330*.95*-1,a)
    st=np.where(fl|sk,.30,.20);sz=np.full((H,W),1.,'f4');d0=1;sz=np.where(is_(BOOK,IVORY,EBONY,PAPER,GA,GB,GC,RIB)>0,.25,sz);sz=np.where((t>.5)|((abs(xx-1476)<240)&(yy<440)),.3,sz)
    d=np.full((H,W),1.,'f4');d=np.where(is_(PAPER,IVORY,EBONY)>0,1.7,d);d=np.where(t>.5,1.25,d);d=np.where(is_(BOOK,BOARD)>0,1.7,d);return np.stack([a,st,sz,d],2).astype('f4')
def finish(o,q,wob=True):
    """painted at twice the size, so the marks stay sharp when it comes down"""
    o=np.clip(o,0,1).astype('f4')
    if wob:o=wobble(o)
    # settle ragged pixels into clean edges before the brush starts
    s=cv2.bilateralFilter(o,5,.10,1.6);W2,H2=W*2,H*2;b=cv2.resize(s,(W2,H2),interpolation=cv2.INTER_CUBIC);b=np.clip(b+.55*(b-cv2.GaussianBlur(b,(0,0),2.2)),0,1)
    f=field() if wob else np.dstack([np.full((H,W),math.pi/2),np.ones((H,W)),np.ones((H,W)),np.ones((H,W))]).astype('f4')
    np.ascontiguousarray(b).tofile('p.raw');np.ascontiguousarray(cv2.resize(f,(W2,H2),interpolation=cv2.INTER_NEAREST)).tofile('d.raw');subprocess.run(f'./brush p.raw d.raw q.raw {W2} {H2} 3',shell=True,check=True)
    t=np.fromfile('q.raw','f4').reshape(H2,W2,3)
    if wob:
        g=cv2.cvtColor(b,cv2.COLOR_RGB2GRAY);e=np.abs(g-cv2.GaussianBlur(g,(0,0),4))/(.10+cv2.GaussianBlur(g,(0,0),14));e=np.clip(cv2.GaussianBlur(e,(0,0),3)*1.7-.08,0,.60)[...,None];t=t*(1-e)+b*e
    t=cv2.resize(t,(W,H),interpolation=cv2.INTER_AREA)
    if wob: # clarity: big shapes apart, then a crisp edge
        l=t.mean(2);L1=cv2.GaussianBlur(l,(0,0),26);L2=cv2.GaussianBlur(l,(0,0),1.3);d=.20*(l-L1)+.75*np.clip(l-L2,-.10,.10);k=(l+d*ss(700,1100,xx)+d*.35*(1-ss(700,1100,xx)))/np.maximum(l,.02);t=t*np.clip(k,.55,1.6)[...,None]
    r=np.random.default_rng(1);n=cv2.GaussianBlur(r.standard_normal((H,W),dtype='f4'),(0,0),1.0)*1.8;wv=np.sin(yy*1.55)*.55*(.6+.4*np.sin(xx*.21))+np.sin(xx*1.55)*.45*(.6+.4*np.sin(yy*.17));l=t.mean(2)
    t=t*(1+(wv*.010+n*.014)*(.55+.6*l))[...,None]
    d=t.mean(2,keepdims=True);sat=t.max(2,keepdims=True)-t.min(2,keepdims=True);w=np.clip(1-sat/.055,0,1)*(d<.30)*(t[...,2:3]<=t[...,1:2]+.012);t=t*(1-w)+d*np.array([1.045,.985,.975],'f4')*w
    t=np.clip(t,0,1);return t*(1-.022)+np.array([.022,.019,.020],'f4')*(1-t)
def quiet(o):
    """behind the code the brightest marks are held back, the drawing stays"""
    m=1-ss(944,970,xx);l=(np.where(o<=.04045,o/12.92,((np.clip(o,0,1)+.055)/1.055)**2.4)*np.array([.2126,.7152,.0722],'f4')).sum(2);a,b=.031,.0075
    c=np.where(l>a,a+b*(1-np.exp(-(l-a)/b)),l);k=(c/np.maximum(l,1e-4))**(1/2.3);return o*(1+(k-1)*m)[...,None]
def picture(hole=False):
    global R
    o,sky,gl=base()
    if hole:o=o*(1-gl[...,None])+gl[...,None]*np.array([0,1,0],'f4')
    o=o;o=branches(o);cA=L();cat(cA,1752,741,1.2);o=lay(o,cA.arr()[1][...,0],INK,.05,NF,.4)
    o,off=tree_layer(o);out=[]
    st=R.getstate();import sys;fast=len(sys.argv)>1
    for v in((o,) if hole or fast else (o,off)):
        R.setstate(st);v=silhouettes(v)
        lid=[(x,y) for x,y in LIDPTS if x<1270 or x>1590]+[p for p in LIDPTS if 1440<p[0]<1530 or 1540<p[0]<1580];v=foliage(v,lid,30,2,.45,.16,.2)
        v=cord(v);v=chandelier2(v)
        v=stand2(v,1060,1010,700,1.0,[(-78,96),(-40,132),(0,150),(40,112),(78,84)]);v=stand2(v,2458,1040,700,1.12,[(-74,100),(-38,140),(0,122),(38,150),(74,92)])
        v=foliage(v,[(R.uniform(1330,1620),R.gauss(1088,10)) for _ in range(26)]+[(R.uniform(2230,2560),1092-R.random()*46*((x_-2230)/330)) for x_ in np.linspace(2230,2560,40)],58,3,.22,.16,.22)
        v=foliage(v,[(R.uniform(2290,2400),R.uniform(880,930)) for _ in range(5)]+[(R.uniform(1880,1935),R.uniform(905,935)) for _ in range(4)],40,3,.2,.2,.25)
        out.append(v if hole else quiet(finish(v,1)))
    return out
