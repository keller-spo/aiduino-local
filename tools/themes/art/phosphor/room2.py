"""room2.py - Phosphor "Night Control": grid room with clouds on the big screen, a bench of monitors and a console below. Full width."""
from world import *
from font import G as GL, width as tw
r=np.random.default_rng(33)
RY0,RY1=150,914                                                     # the big screen
def label(L,x,y,t,v,s=2):
    "own pixel letters, only plain names of what a screen shows"
    for ch in t:
        if ch==' ': x+=4*s; continue
        for j,row in enumerate(GL[ch]):
            for i,q in enumerate(row):
                if q=='#': L[y+j*s:y+j*s+s-(s>2),x+i*s:x+i*s+s-(s>2)]=v
        x+=(len(GL[ch][0])+1)*s
    return x
def bigroom(P):
    vx,vy,f=640,470,1000.; Rm=dict(l=-5.8,r=5.8,t=1.75,b=-2.05); Z1=10.; Q=lambda x,y,z:(vx+f*x/z,vy-f*y/z); G=L_(); zn=1.4
    br=lambda z:.40+.66*np.clip((Z1-z)/5.6,0,1); wd=lambda z:1 if z>8 else 2 if z>3.6 else 3
    def rail(x,y):
        z=np.geomspace(Z1,zn,34)
        for a,b in zip(z,z[1:]): seg(G,Q(x,y,a),Q(x,y,b),br((a+b)/2),wd(a))
    nx,ny=30,10; xs=np.linspace(Rm['l'],Rm['r'],nx+1); ys=np.linspace(Rm['b'],Rm['t'],ny+1); zs=[]; z=Z1
    while z>zn: zs.append(z); z-=.385
    for x in xs: rail(x,Rm['t'])
    for y in ys: rail(Rm['r'],y); rail(Rm['l'],y)
    for z in zs:
        seg(G,Q(Rm['l'],Rm['t'],z),Q(Rm['r'],Rm['t'],z),br(z),wd(z)); seg(G,Q(Rm['r'],Rm['t'],z),Q(Rm['r'],Rm['b'],z),br(z),wd(z)); seg(G,Q(Rm['l'],Rm['t'],z),Q(Rm['l'],Rm['b'],z),br(z),wd(z))
    # space in the opening and between the lines
    S=L_(); ml,mm=moon(1010,318,0.01) if 0 else (None,None)
    for _ in range(760):
        x,y,s=r.integers(0,W),r.integers(RY0,720),r.random()**4; cv2.circle(S,(int(x),int(y)),1 if s<.6 else 2,float(.25+1.0*s),-1,cv2.LINE_AA)
    x0,y0=Q(Rm['l'],Rm['t'],Z1); x1,y1=Q(Rm['r'],Rm['b'],Z1)
    # floor: still water that carries the sky. Tone in dots, then a net that is whole near us and torn in the distance
    fy=y1; d=np.maximum(Y-fy,.5); z=f*-Rm['b']/np.maximum(Y-vy,1); xw=(X-vx)*z/f; floor=(Y>fy)&(np.abs(xw)<5.8); n1=noise(900,61,(5,10,20,40),.6); u=((xw+6)/12*899).astype(np.float32); v=((np.log(z)-np.log(1.4))/(np.log(10/1.4))*899).astype(np.float32); u,v=[np.broadcast_to(q,(H,W)).astype(np.float32).copy() for q in (u,v)]; nn=cv2.remap(n1.astype(np.float32),u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    glow=np.exp(-((X-1330)/520)**2)*np.exp(-d/150)*.30+.055+.09*np.clip(nn,0,2)*np.exp(-d/260); P.tone(np.where(floor,glow,0),floor)
    F_=L_(); keep=lambda x,z:(.62+.38*np.sin(x*1.9+1.1*np.sin(z*1.3)+z*.8))                 # where the net holds
    for x in np.linspace(Rm['l'],Rm['r'],nx*2+1):
        zz=np.geomspace(Z1,zn,170); hh=.10*np.sin(x*2.3+zz*2.1)*np.sin(zz*1.7+x)*np.clip((zz-3.0)/2.6,0,1)
        for a,b,h0,h1 in zip(zz,zz[1:],hh,hh[1:]):
            q=np.clip((a-3.2)/2.4,0,1); torn=q>0 and keep(x,a)<.42+.42*q*r.random(); major=abs((x-Rm['l'])/(xs[1]-xs[0])%1)<.01 or abs((x-Rm['l'])/(xs[1]-xs[0])%1-1)<.01
            if torn or (not major and q<.35): continue
            seg(F_,Q(x,Rm['b']+h0,a),Q(x,Rm['b']+h1,b),br(a)*(.95 if major else .6),wd(a) if major else 1)
    for z in zs+[z-.19 for z in zs]:
        xx=np.linspace(Rm['l'],Rm['r'],190); hh=.10*np.sin(xx*2.3+z*2.1)*np.sin(z*1.7+xx)*np.clip((z-3.0)/2.6,0,1); q=np.clip((z-3.2)/2.4,0,1); major=z in zs
        if not major and q<.35: continue
        for a,b,h0,h1 in zip(xx,xx[1:],hh,hh[1:]):
            if q>0 and keep(a,z)<.42+.42*q*r.random(): continue
            seg(F_,Q(a,Rm['b']+h0,z),Q(b,Rm['b']+h1,z),br(z)*(.95 if major else .6),wd(z) if major else 1)
    P.ink(np.where(floor,0,S)); P.ink(G); P.ink(F_)
    # clouds, each with its mirror image broken into strokes on the water
    for fn,line_y,gain,ref in (('l2',672,.95,.35),('m2',676,1.,.45),('r2',900,1.,0)):
        c=np.load(f'/tmp/{fn}.npy'); bs=np.clip((line_y+6*np.sin(X*.021)+5*np.sin(X*.057)-Y)/(26 if fn!='r2' else 90),0,1); al=(1-c[...,1])*bs; e=np.clip(c[...,0],0,1.5)*bs
        if ref:
            yy=np.clip(2*(line_y-8)-Y,0,H-1); wob=5*np.sin(Y*.5+2*np.sin(Y*.11)); mr=cv2.remap(e.astype(np.float32),(X+wob).astype(np.float32),np.broadcast_to(yy,(H,W)).astype(np.float32),cv2.INTER_LINEAR); P.T=np.where(floor&(Y>line_y-8),np.maximum(P.T,mr*ref*(np.sin(Y*1.05+1.2*np.sin(X*.02))>-.35)*np.exp(-(Y-line_y)/120)),P.T)
        P.T=P.T*(1-al)+e*gain+al*.055; P.I*=(1-al)**2.2
    # mist that lies on the floor in front of the big cloud
    mist=np.clip(nn+.5,0,2)*np.exp(-((Y-880)/70)**2)*sm(1250,1750,X)*.16; P.T=np.where(Y<RY1,np.maximum(P.T,mist),P.T)
def bars(w=280,h=200):
    a=np.zeros((h,w),np.float32); 
    for i,v in enumerate((.95,.72,.52,.86,.36,.22,.12,.60,.30)): a[int(i*h/9):int((i+1)*h/9)]=v
    a[:,::14]*=.25; a[::11]*=.45; return a
def streaks(w=280,h=200): n=noise(400,77,(3,40),.5); y,x=np.mgrid[0:h,0:w]; q=np.sin(y*.16+2.2*np.sin(x*.012+y*.02)+n[np.clip(y,0,399),np.clip(x//3,0,399)]*.5); return np.clip(q*.6+.42,0,1).astype(np.float32)**1.6
def starmap(w=280,h=200):
    a=np.zeros((h,w),np.float32); q=np.random.default_rng(4); p=[(q.integers(12,w-12),q.integers(12,h-12)) for _ in range(120)]
    for i,(x,y) in enumerate(p): cv2.circle(a,(int(x),int(y)),1 if i>22 else 2,float(.4+.7*q.random()),-1,cv2.LINE_AA)
    for i in range(0,20): j=min(range(22),key=lambda k:(k==i)*9e9+(p[k][0]-p[i][0])**2+(p[k][1]-p[i][1])**2); cv2.line(a,tuple(map(int,p[i])),tuple(map(int,p[j])),.45,1,cv2.LINE_AA)
    for R_ in (50,95,140,190): cv2.circle(a,(w//2,h+30),R_+20,.22,1,cv2.LINE_AA)
    return a
def bench(P):
    "monitors and console: the same furniture from the far left to the far right"
    ybar=RY1; m=Y>=ybar; P.T=np.where(m,0,P.T); P.I=np.where(m,0,P.I); I=L_(); hl=np.load('/tmp/hole.npy'); hd=np.load('/tmp/head.npz')['lum']; hn=np.load('/tmp/hand.npz')['lum']; ld=np.maximum(np.load('/tmp/land.npy')[...,0],0); mo,_=moon(1280,720,560); g=globe(); pr=np.load('/tmp/probe.npz')['lum']
    scr=[('STAR MAP',starmap(),None),('WAVES',wave()*1.2,None),('BARS',bars(),None),('GLOBE',g,(40,0,600,500)),('BLACK HOLE',hl*1.2,(600,130,1240,560)),('AURORA',streaks(),None),('MOON',mo,(290,60,990,660)),('ROBOT',hd,(640,90,1140,480)),('RIDGE',ld,(760,190,1280,560)),('CHIP',hn,(560,120,1080,500)),('PROBE',np.clip(pr,0,1)*1.2,(40,10,480,330))]
    I+=np.where(m,.020+.012*np.random.default_rng(2).random((H//2,W//2)).repeat(2,0).repeat(2,1),0); w,h,gp=200,146,29; x=10; y=ybar+44
    seg(I,(0,ybar+2),(W,ybar+2),.95,2); seg(I,(0,ybar+10),(W,ybar+10),.35,1)
    for k,(name,im,box) in enumerate(scr):
        d=rr(x,y,w,h,24); pic=fit(im,w,h,box,.12); full=L_(); xa,xb=x,min(W,x+w); full[y:y+h,xa:xb]=pic[:,:xb-xa]; u=(X-x-w/2)/(w/2); v=(Y-y-h/2)/(h/2); face=.05+.05*np.clip(1-(u*u+v*v)*.5,0,1)+.07*np.clip(1-((u+.45)**2*5+(v+.95)**2*9),0,1); mean=float(pic.mean())
        I=np.where(d<0,full*1.08+face,I); fr=(d>=0)&(d<11); I=np.where(fr,np.maximum(I,.05+min(.5,mean*1.5)*np.exp(-d/4)+np.where(d>8.5,.30-.16*v,0)),I); I=np.where(d>=11,I+np.exp(-d/34)*mean*.20,I)
        label(I,x+4,y-24,name,.95); q=x+4+tw(name)*2+10
        while q<x+w-6: cv2.rectangle(I,(q,y-20),(q+3,y-13),.55 if r.random()>.35 else .18,-1); q+=7          # little lamps after the name
        for j in range(6): cv2.rectangle(I,(x+w+12,y+8+j*22),(x+w+17,y+19+j*22),.9 if (k*7+j*3)%5==0 else .30,-1)
        x+=w+gp
    # console: tilted desk, everything small, everything lit
    yd=y+h+22; seg(I,(0,yd),(W,yd),.9,2); px=lambda x,t:1280+(x-1280)*(1+.26*t); py=lambda t:yd+4+(t**1.05)*330
    def quad(x0,x1,t0,t1,v,o=None):
        q=[(px(x0,t0),py(t0)),(px(x1,t0),py(t0)),(px(x1,t1),py(t1)),(px(x0,t1),py(t1))]; poly(I,q,v)
        if o: line3(I,q+[q[0]],o,1)
    x=-330; k=0
    while x<2890:
        kind=('keys','leds','sliders','keys','matrix','knobs','leds','sliders')[k%8]; wd_=dict(keys=226,leds=150,sliders=130,matrix=168,knobs=176,bars=150)[kind]
        for t0,t1 in ((.02,.20),(.24,.46),(.50,.74),(.78,1.0)):
            quad(x,x+wd_,t0,t1,.045,.42)
            if kind=='keys':
                for i in range(12):
                    for j in range(3): q=r.random(); xx=x+7+i*18.2; tt=t0+.012+(t1-t0-.02)*j/3; quad(xx,xx+13,tt,tt+(t1-t0)*.22,1.15 if q>.95 else .62 if q>.80 else .20)
            elif kind=='leds':
                for i in range(17):
                    for j in range(5): (r.random()>.30) and quad(x+8+i*8,x+12+i*8,t0+.014+(t1-t0-.02)*j/5,t0+.014+(t1-t0-.02)*(j+.45)/5,r.choice([.25,.55,1.1]))
            elif kind=='sliders':
                for i in range(7): xx=x+14+i*17; line3(I,[(px(xx,t0+.02),py(t0+.02)),(px(xx,t1-.02),py(t1-.02))],.35,1); q=r.uniform(.2,.75); tt=t0+(t1-t0)*q; quad(xx-6,xx+6,tt,tt+.022,1.0)
            elif kind=='matrix':
                for i in range(19):
                    for j in range(6): v_=.5+.5*np.sin(i*.7+j*1.1+k); quad(x+8+i*8.2,x+14+i*8.2,t0+.012+(t1-t0-.02)*j/6,t0+.012+(t1-t0-.02)*(j+.62)/6,.10+.85*v_**3)
            elif kind=='knobs':
                for i in range(5):
                    cx_,cy_=px(x+22+i*33,(t0+t1)/2),py((t0+t1)/2); R_=11+4*t0; cv2.ellipse(I,(int(cx_),int(cy_)),(int(R_),int(R_*.62)),0,0,360,.12,-1,cv2.LINE_AA); cv2.ellipse(I,(int(cx_),int(cy_)),(int(R_),int(R_*.62)),0,0,360,.7,1,cv2.LINE_AA); a=r.uniform(-2.6,-.5); seg(I,(cx_,cy_),(cx_+R_*.9*np.cos(a),cy_+R_*.55*np.sin(a)),1.1,2)
            else:
                for i in range(15): q=.2+.75*abs(np.sin(i*.5+k)); quad(x+8+i*9.2,x+14+i*9.2,t1-.012-(t1-t0-.03)*q,t1-.012,.70)
        x+=wd_+14; k+=1
    P.I=np.where(m,I,P.I)
def make2(out='/tmp/room2.png'):
    P=Pic(); bigroom(P); bench(P); P.T=np.clip(P.T,0,1.5); D=stip(P.T); soft=np.clip(P.T,0,1.4); I=np.where(Y<RY1,D*(1-.50*np.clip(soft,0,1))+.62*soft**1.45+.55*(soft>.045)*np.clip(soft-cv2.GaussianBlur(soft.astype(np.float32),(0,0),6),-.35,.35),D)+P.I*.95; np.save('/tmp/room2.npy',I.astype(np.float32))
    k=sm(850,1230,X); J=np.maximum(I,0)*.50; cap=np.where(Y<RY1,np.where(Y>672,.094,.103),.092); J=cap*np.tanh(J/cap); I=J*(1-k)+I*k; Image.fromarray(phosphor(I,scan=.10)).save(out)
if __name__=='__main__': make2()
