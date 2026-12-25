# The photo themes as posters: photo + own shapes in the colours of the theme, one picture from the left to the right, then painted.
from painted import *
from photos3 import T
import photos5,sys,os
from sunset_tools import *
def dishcut():
    f='/home/claude/photos/dish-mask.npz'; a=load('dish')[:,::-1].copy()
    if os.path.exists(f): return a,np.load(f)['m']
    P=[(2120,785),(2200,800),(2255,840),(2310,890),(2335,1000),(2350,1200),(2340,1390),(2480,1480),(2560,1510),(2600,1530),(2520,1630),(2560,1645),(2625,1760),(2635,1795),(2600,1840),(2530,1855),(2620,1930),(2740,2010),(2890,2133),(2260,2133),(2275,1960),(2200,1920),(2010,1830),(1900,1880),(1760,1905),(1470,1925),(1400,1900),(1330,1810),(1290,1720),(1295,1640),(1320,1500),(1400,1340),(1480,1220),(1590,1100),(1720,970),(1860,865),(1960,810)]
    m=np.zeros(a.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(P,np.int32)],255); c=cv2.GaussianBlur(a,(0,0),1.3).astype(np.float32); med=cv2.medianBlur(a,5).astype(np.float32); L=med@np.array([.2,.5,.3],np.float32); sky=cv2.GaussianBlur(cv2.resize(cv2.erode(cv2.dilate(cv2.resize(L,(400,267),interpolation=cv2.INTER_AREA),np.ones((15,15))),np.ones((9,9))),(3200,2133)),(0,0),20); blue=(med[...,0]-med[...,2])/(L+6); k=np.maximum(sm(.92,.66,L/sky),sm(.30,.12,blue)); solid=np.zeros_like(m); S=[(2170,1500),(2340,1400),(2480,1480),(2560,1510),(2600,1530),(2520,1630),(2560,1645),(2625,1760),(2635,1795),(2600,1840),(2530,1855),(2620,1930),(2740,2010),(2890,2133),(2260,2133),(2275,1960),(2290,1850),(2130,1800),(1990,1810),(1880,1780),(1890,1660),(2010,1590),(2090,1540)]; cv2.fillPoly(solid,[np.array(S,np.int32)],255); solid=cv2.GaussianBlur(solid,(0,0),2)/255.; k=np.maximum(k,solid); o=(np.clip(k,0,1)*cv2.GaussianBlur(m,(0,0),1.2)/255.*255).astype(np.uint8); np.savez_compressed(f,m=o); return a,o
def longrange():
    from draw_dish import draw; dc,da,(fx,fy)=draw(1610,610,.98)
    band=np.exp(-(((X-1300)*.62+(Y-620)*.78)/250)**2); n=nz(300,120,2)*.5+nz(110,60,3)*.3+nz(46,30,4)*.2; mw=band*sm(.30,.78,n)
    v=np.clip(Y/H,0,1); e=tones(v,(0,'#0b1242'),(.45,'#1c2168'),(.78,'#43348f'),(1,'#7a4aa0')); e=e+mw[...,None]*(bg('#a06ad8')-e)*.62; e=e+(sm(.62,.80,n)*band)[...,None]*(bg('#ffb8d8')-e)*.30
    # the moon behind the dish
    mx,my,mr=1960,430,400; d=np.hypot(X-mx,Y-my); mo=sm(1.5,-1.5,d-mr); q=load('moon-nasa'); ux,uy=(X-mx)/mr,(Y-my)/mr; ca,sa=np.cos(.35),np.sin(.35); ux,uy=ca*ux+sa*uy,-sa*ux+ca*uy; uz=np.sqrt(np.clip(1-ux*ux-uy*uy,0,1)); mm=cv2.remap(q,((np.arctan2(ux,uz)/(2*np.pi)+.5)*q.shape[1]).astype(np.float32),((np.arcsin(np.clip(uy,-1,1))/np.pi+.5)*q.shape[0]).astype(np.float32),cv2.INTER_CUBIC).astype(np.float32).mean(2)/255; mare=np.clip((.70-mm)/.38,0,1); mc=tones(np.clip(1.02-.72*mare-.30*sm(-.4,1.0,((X-mx)*.75+(Y-my)*.65)/mr),0,1),(0,'#5a48a8'),(.45,'#9a86dc'),(.8,'#e0d0f4'),(1,'#fff4ec')); halo=np.exp(-np.clip(d-mr,0,None)/240)*.55; st=np.floor(halo*6)/6*.6+halo*.4; e=e+(bg('#8f78e0')-e)*st[...,None]; e=e*(1-mo[...,None])+mc*mo[...,None]
    # what the dish hears: rings that run over the whole picture, also under the code
    r=np.hypot(X-fx,Y-fy); ang=np.degrees(np.arctan2(-(Y-fy),-(X-fx))); cone=sm(62,46,np.abs(ang-24)); ph=(r-150)/92.; f=ph-np.floor(ph); line=sm(.07,.03,np.abs(f-.5))*(r>200); wide=(np.floor(ph)%2)*(r>200); far=np.exp(-r/1500); e=e+(bg('#7fe6ff')-e)*(cone*(line*.62+wide*.09)*far*(1-mo*.55))[...,None]
    # hills and the other dishes of the field
    gx=np.arange(W); rg=np.random.default_rng(4)
    def hill(y,c,seed):
        nonlocal e; r=np.random.default_rng(seed); yy=y(gx)+np.interp(gx,np.linspace(0,W,30),r.random(30))*26+np.interp(gx,np.linspace(0,W,420),r.random(420)**2)*9; k=sm(-1.2,1.2,Y-yy[None])[...,None]; e=e*(1-k)+(bg(c)+(bg('#6a4ab0')-bg(c))*np.exp(-np.clip(Y-yy[None],0,None)/60)[...,None]*.5)*k
    hill(lambda x:1010+60*np.sin(x/520+1),'#2a2470',5)
    for sc,x,y,f in ((.13,250,930,.62),(.18,560,925,.55),(.26,980,905,.42)):
        c,m,_=draw(x,y,sc); e=e*(1-m)+(c*(1-f)+bg('#2a2470')*f*m)
    hill(lambda x:1118+34*np.sin(x/400+2.4),'#151342',8)
    return e,dict(tones=9,hard=.5,ink=0,brush=34,keep=.45,kuwahara=6)
def dish_on(p):
    from draw_dish import draw; c,m,(x,y)=draw(1610,610,.98); p=stars(p,110,5,lambda x,y:(.75 if x>1180 else 0)*(y<900)*(np.hypot(x-1960,y-430)>420)); p=p*(1-m)+c; p=hills(p,lambda x:1090-46*np.exp(-((x-1850)/420)**2)+10*np.sin(x/170),'#0d0b30','#4a3a9a',31,46,5,14,k2=.6); return np.clip(p+(np.exp(-np.hypot(X-x,Y-y)/26)*.55)[...,None]*bg('#ff5a4a'),0,1)
def cut(name,pts,band=14,flip=False,gamma=.7,sc=(1,0,0)):
    f=f'/home/claude/photos/{name}-cut.npz'; a=load(name)
    if not os.path.exists(f):
        P=np.array([[sc[1]+x*sc[0],sc[2]+y*sc[0]] for x,y in pts])/2; g=cv2.resize((255*np.power(a/255.,gamma)).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); m=np.zeros(g.shape[:2],np.uint8); cv2.fillPoly(m,[P.astype(np.int32)],255); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(band,band)); q=np.full(m.shape,cv2.GC_BGD,np.uint8); q[cv2.dilate(m,k)>0]=cv2.GC_PR_BGD; q[m>0]=cv2.GC_PR_FGD; q[cv2.erode(m,k)>0]=cv2.GC_FGD; cv2.grabCut(g,q,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); r=((q==1)|(q==3)).astype(np.uint8)*255; r=cv2.medianBlur(r,5); np.savez_compressed(f,m=cv2.GaussianBlur(cv2.resize(r,(a.shape[1],a.shape[0])),(0,0),1.5))
    m=np.load(f)['m']; return (a[:,::-1].copy(),m[:,::-1].copy()) if flip else (a,m)
def hills(e,y,c,top,seed,glow=60,rough=9,amp=26,trees=0,k2=.5):
    gx=np.arange(W); r=np.random.default_rng(seed); yy=y(gx)+np.interp(gx,np.linspace(0,W,30),r.random(30))*amp+np.interp(gx,np.linspace(0,W,420),r.random(420)**2)*rough; ys=yy.copy()
    if trees:
        for x in np.cumsum(r.uniform(6,40,170))-20:
            if x<W: h=trees*r.uniform(.35,1.); b=np.interp(x,gx,ys); d=np.abs(gx-x); w=h*.21; st=(np.abs(((d/w)*4)%1-.5)*.10+.95); yy=np.minimum(yy,np.where(d<w,b-h*(1-d/w)*st+3,9999))
    k=sm(-1.2,1.2,Y-yy[None].astype(np.float32))[...,None]; f=np.exp(-np.clip(Y-ys[None].astype(np.float32),0,None)/glow)*(Y>ys[None]-2); return e*(1-k)+(bg(c)+(bg(top)-bg(c))*f[...,None]*k2)*k
FOX=[(176,312),(190,310),(255,285),(270,262),(300,238),(338,218),(370,185),(400,172),(425,175),(440,205),(460,212),(500,188),(528,184),(536,200),(530,235),(515,255),(560,278),(595,302),(650,290),(700,295),(760,298),(860,286),(910,288),(960,295),(1020,318),(1080,345),(1130,375),(1170,405),(1210,450),(1250,520),(1300,590),(1345,640),(1385,690),(1395,765),(1385,808),(1350,795),(1300,745),(1250,705),(1200,670),(1150,610),(1110,575),(1095,590),(1095,660),(1105,720),(1095,765),(1075,772),(1060,740),(1048,690),(1045,640),(1010,685),(960,720),(935,780),(880,788),(895,760),(920,715),(985,655),(990,620),(950,600),(890,590),(850,570),(840,550),(770,565),(745,590),(735,650),(715,750),(775,795),(770,835),(740,835),(665,800),(650,780),(655,640),(640,600),(615,670),(580,740),(570,800),(515,800),(530,770),(550,620),(545,590),(500,560),(450,500),(420,450),(390,410),(330,385),(270,372),(225,365),(195,345),(180,325)]
def curtain(e,pts,h,amp,seed,cols=('#7dffb4','#25c79a','#4a54d8','#8a3ac0'),ray=26,dim=lambda x:1):
    from scipy.interpolate import CubicSpline as CS; gx=np.arange(W,dtype=np.float32); P=np.array(pts,float); c=CS(P[:,0],P[:,1])(gx); r=np.random.default_rng(seed); R=.45+.75*np.interp(gx,np.linspace(0,W,W//ray),r.random(W//ray))*(.5+.8*np.interp(gx,np.linspace(0,W,34),r.random(34))); A=R*amp*np.interp(gx,P[:,0],[p[2] if len(p)>2 else 1 for p in pts]); Hh=h*(.6+.8*np.interp(gx,np.linspace(0,W,60),r.random(60)))
    u=(c[None]-Y)/Hh[None]; I=np.where(u>0,np.exp(-u*1.55)*sm(0,.13,u),0)*A[None]; t=np.clip(u/1.9,0,1); col=tones(t.astype(np.float32),(0,cols[0]),(.16,cols[1]),(.52,cols[2]),(1,cols[3])); I=(I*dim(X))[...,None].astype(np.float32); low=np.exp(-np.clip(-u,0,None)*9)*(u<=0)*A[None]*.30; return 1-(1-e)*(1-col*np.clip(I,0,1))*(1-bg(cols[1])*np.clip(low*dim(X),0,1)[...,None].astype(np.float32))
def polar():
    v=np.clip(Y/1050,0,1); e=tones(v,(0,'#06122c'),(.5,'#0b2646'),(1,'#1a4c66')); dm=lambda x:.34+.66*sm(700,1350,x)
    e=curtain(e,[(0,520,.7),(500,420,.8),(1000,520,.8),(1500,330,.9),(2000,250,1.),(2560,420,.8)],330,.55,3,('#4adca8','#1f8fa0','#4a3ab8','#6a2aa0'),34,dm)
    e=curtain(e,[(0,760,.8),(420,640,.9),(900,760,1.),(1330,640,1.),(1750,520,1.15),(2200,690,1.2),(2560,560,1.)],420,.95,11,dim=dm)
    e=stars(e,130,4,lambda x,y:(1 if x>1150 else 0)*(y<620),'#eafff6',6)
    e=hills(e,lambda x:880-110*np.exp(-((x-2300)/420)**2)-70*np.exp(-((x-1500)/300)**2)-60*np.exp(-((x-500)/420)**2),'#123a58','#3fae9e',3,70,16,60,k2=.55)
    e=hills(e,lambda x:985+18*np.sin(x/300),'#0a2038','#1e6a72',6,60,4,16,trees=120,k2=.45)
    # the snow: photo of real snow, in the colours of the night
    s=load('fox')[1900:2394]; s=cv2.resize(s,(W,480),interpolation=cv2.INTER_AREA); q=np.zeros((H,W,3),np.uint8); q[H-480:]=s; d=detail(q.astype(np.float32)/255,60); gx=np.arange(W); yy=1112-88*sm(1150,2100,gx)+16*np.sin(gx/210+1); k=sm(-1.5,1.5,Y-yy[None])[...,None]; far=np.clip((Y-yy[None])/330,0,1); li=np.clip(.50+.50*d-.35*far+.25*np.exp(-far*9),0,1)*(.52+.48*sm(700,1500,X)); sn=tones(li,(0,'#0a2440'),(.35,'#1d5474'),(.65,'#55a8ac'),(1,'#d6fff0')); e=e*(1-k)+sn*k
    a,m=cut('fox',FOX,12,sc=(1.8,300,400)); sc=.40; ox,oy=1400,305; M=warp(m,sc,ox,oy).astype(np.float32)/255; sh=cv2.GaussianBlur(warp(m[::-1],sc,ox+30,oy+430).astype(np.float32)/255,(0,0),5)*k[...,0]; e=e*(1-.26*sh[...,None]*sm(1500,1060,Y)[...,None]); c=warp(a,sc,ox,oy).astype(np.float32)/255; L=lum(c); g=grade(np.clip(c*1.02,0,1),[(0,'#0a1026'),(.25,'#5a2440'),(.5,'#d0602c'),(.75,'#ffb060'),(1,'#f4fff4')],.45,1.1); shade=np.clip(.62+.5*(1-(Y-560)/480),.45,1.1)[...,None]; g=g*shade+rim(M,.2,1.)[...,None]*bg('#7dffc0')*.75; e=e*(1-M[...,None])+np.clip(g,0,1)*M[...,None]
    return e,dict(tones=9,hard=.45,ink=.7,inkw=1.5,brush=30,keep=.45,kuwahara=6)
def pick(e,k,col): return e*(1-k[...,None])+bg(col)*k[...,None]
def mixl(a,b,k): return a*(1-k[...,None])+b*k[...,None]
def tokyo():
    s=.60; x0=W-int(3200*s); a=load('alley'); b=enc(np.clip(lin(place(a,s,x0,-640,soft=40))*2.1,0,1)); q=b[640:792,1690:1870]; q[:]=cv2.GaussianBlur(q,(0,0),26)*.8
    L=lum(b); warm=np.clip((b[...,2]-b[...,0])*2.2,0,1); g=mixl(tones(L,(0,'#071225'),(.12,'#0d2846'),(.30,'#17608a'),(.55,'#4cc0d8'),(1,'#eafcff')),tones(L,(0,'#120818'),(.15,'#5a1430'),(.35,'#d0303c'),(.62,'#ff8a4a'),(1,'#fff0c8')),sm(.12,.55,warm)); g=g*.72+b*.28
    # under the code: the same lantern once more, very large, on the shutter of the shop next door
    big=warp(a,1.75,-560,-3560).astype(np.float32)/255; slat=(np.sin(Y*2*np.pi/34)>.2)*.10; gh=np.clip(lum(big)*1.7+slat*.5,0,1); q=detail(np.repeat(gh[...,None],3,2),260); left=tones(np.clip(q*.9+slat,0,1),(0,'#071325'),(.45,'#0b2140'),(1,'#1b3e66')); wb=sm(.05,.4,(big[...,2]-big[...,0])); left=mixl(left,tones(np.clip(q+slat*.6,0,1),(0,'#170f28'),(.5,'#341a38'),(1,'#5a2a48')),wb*.85); k=sm(x0-120,x0+150,X+22*(nz(60,60,9)-.5)); e=mixl(left,g,k)
    # somebody with an umbrella stands in the light
    return e,dict(tones=8,hard=.6,ink=.85,inkw=1.6,brush=28,keep=.45,kuwahara=6)
def neon():
    s=.62; x0=W-int(3200*s); a=load('monster'); b=enc(np.clip(lin(place(a,s,x0,-300))*1.7,0,1)); L=lum(b); hot=np.clip((b[...,2]-b[...,1])*1.9,0,1); g=mixl(tones(L,(0,'#0a0722'),(.12,'#16134e'),(.30,'#2440a8'),(.55,'#48a8f0'),(1,'#f0fbff')),tones(L,(0,'#180628'),(.14,'#5a0c54'),(.32,'#e01a78'),(.60,'#ff7ab0'),(1,'#fff0f4')),sm(.10,.5,hot)); g=g*.72+b*.28
    c=warp(a,.86,-760,-2560).astype(np.float32)/255; q=detail(c,150); hot=sm(.10,.5,np.clip((c[...,2]-c[...,1])*2.2,0,1)); left=mixl(tones(q,(0,'#0b0824'),(.5,'#141040'),(1,'#25246a')),tones(q,(0,'#1a0730'),(.5,'#360c4a'),(1,'#64185e')),hot); k=sm(x0-30,x0+260,X); e=mixl(left,g,k)
    # a moon that is too big
    mx,my,mr=1625,235,128; d=np.hypot(X-mx,Y-my); sky=sm(.30,.12,lum(cv2.GaussianBlur(b,(0,0),3)))*(Y<520)*(X>1360)*(X<1890); return e,dict(tones=8,hard=.6,ink=.85,inkw=1.6,brush=28,keep=.45,kuwahara=6)
def brass():
    s=.72; x0=W-int(3200*s); b=place(load('gold-gears'),s,x0,-60).astype(np.float32)/255; L=lum(b); red=np.clip((b[...,2]-b[...,1])*2.6-.35,0,1); g=grade(np.clip(b*1.02,0,1),[(0,'#120a08'),(.16,'#3a1c10'),(.36,'#9a5a1c'),(.60,'#e2a83c'),(.82,'#ffdf8a'),(1,'#fffbe6')],.55,1.05); g=mixl(g,tones(L,(0,'#1a0410'),(.2,'#8a0f3a'),(.45,'#ff3a6a'),(1,'#ffe0e8')),sm(.2,.7,red))
    gh=warp(load('gears2'),.80,-700,-110).astype(np.float32)/255; e=under(g,'#170d09','#3e2412',820,1330,gh,170); return e,dict(tones=8,hard=.65,ink=.85,inkw=1.7,brush=28,keep=.45,kuwahara=6)
def rose():
    s=.80; b=place(load('glasslight'),s,0,-980).astype(np.float32)/255; g=b.mean(2,keepdims=True); g=np.clip(g+(b-g)*1.25,0,1); L=lum(g); g=g*.75+tones(L,(0,'#120a1e'),(.2,'#3c1c34'),(.5,'#c0603a'),(.8,'#ffcf7a'),(1,'#fffbe8'))*.25
    # the light of the window lies on the wall, with all its panes and colours
    gl=load('glasslight')[900:4300,1650:3200]; M=cv2.getPerspectiveTransform(np.float32([[0,0],[1550,0],[1550,3400],[0,3400]]),np.float32([[-330,-420],[930,-90],[1120,1720],[-140,1900]])); w=cv2.warpPerspective(cv2.GaussianBlur(gl,(0,0),2),M,(W,H)).astype(np.float32)/255; q=detail(w,240); n=np.clip(w/(lum(w)[...,None]+.06),.35,2.2); wall=tones(np.clip(.32+.10*(nz(300,200,3)-.5)+.10*sm(200,1200,X),0,1),(0,'#180d1c'),(.5,'#2c1628'),(1,'#5a2c30')); left=wall+(q[...,None]**1.2)*n*np.array([.075,.075,.135],np.float32)*(.55+.45*sm(0,1000,X))[...,None]; e=mixl(left,g,sm(820,1330,X))
    # shafts of light from the window over the wall
    ang=(X-2400)*.30+(Y+500)*.95; sh=np.zeros((H,W),np.float32)
    for c,w_,a in ((560,60,.5),(760,90,.8),(980,70,.6),(1180,110,.7),(1420,80,.4)): sh+=np.exp(-((ang-c)/w_)**2)*a
    sh*=sm(1500,1150,X)*(.35+.65*sm(200,1100,X)); return np.clip(e+sh[...,None]*bg('#ff9a4a')*.13,0,1),dict(tones=9,hard=.4,ink=.85,inkw=1.5,brush=26,keep=.5,kuwahara=5)
def meadow():
    a=place(load('hills'),.80,0,170).astype(np.float32)/255; L=lum(a); gr=sm(0,.10,a[...,1]-a[...,0]); hz=(Y>880); gr=np.where(hz,1,0)*sm(-.03,.06,a[...,1]-a[...,0]); sky=tones(np.clip((Y-40)/900,0,1),(0,'#1f86e0'),(.45,'#4fb4f4'),(.85,'#a8e4fa'),(1,'#d8f6fc')); cl=np.clip((a[...,2]-.42)/.42,0,1); cs=tones(np.clip(L*1.12-.10,0,1),(0,'#6a9cd0'),(.55,'#b4d4f0'),(.75,'#f4f6ff'),(1,'#ffffff')); up=mixl(sky,cs,sm(.12,.7,cl)); gl=tones(np.clip((L-.12)*1.75,0,1),(0,'#1f6a2c'),(.3,'#3f9a34'),(.6,'#86cc44'),(.85,'#cdec6a'),(1,'#f2ffa8')); e=mixl(up,gl,gr.astype(np.float32))
    c=np.rot90(load('cloudbank'),-1).copy(); s=.86; c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); ch,cw=c.shape[:2]; F=np.zeros((H,W,3),np.uint8); F[:]=c[ch//2,20]; y0=(ch-H)//2; xx=1240-cw+430; sx=max(0,-xx); w=min(cw-sx,W); F[:,max(xx,0):max(xx,0)+w]=c[y0:y0+H,sx:sx+w]; r=F[...,2].astype(np.float32)/255; al=np.clip((r-.30)/.35,0,1); al[:,min(W,max(xx,0)+w):]=0; al=al*al*(3-2*al); l=cv2.GaussianBlur(lum(F.astype(np.float32)/255),(0,0),1.5); q=detail(np.repeat(l[...,None],3,2),110); v=np.clip(.62+.5*q,0,1); cc=tones(v,(.5,'#a8c8ee'),(.72,'#dbe9fb'),(.9,'#ffffff')); calm=tones(q,(0,'#e9f2fd'),(.5,'#f6faff'),(1,'#ffffff')); cc=mixl(calm,cc,sm(820,1250,X)); al*=sm(1080,985,Y+30*(nz(120,60,4)-.5)); e=mixl(e,cc,al)
    # the hills go on under the code, pale like in a sketch
    pale=e*.0+tones(detail(a,120),(0,'#d3ecb4'),(.5,'#e4f5c8'),(1,'#f4fcdf')); k=sm(1250,800,X)*gr; e=mixl(e,pale,k.astype(np.float32)); return e,dict(tones=9,hard=.4,ink=.55,inkw=1.4,brush=34,keep=.4,kuwahara=7)
def coin():
    s=.62; x0=W-int(3200*s)+40; b=place(load('joystick'),s,x0,-150,soft=60).astype(np.float32)/255; L=lum(b); warm=np.clip((b[...,2]-b[...,0])*2,0,1); g=mixl(tones(L,(0,'#070d22'),(.10,'#0d1c44'),(.28,'#1450a0'),(.5,'#2aa0f0'),(1,'#e8fbff')),tones(L,(0,'#2a0c14'),(.18,'#8a2a14'),(.42,'#ff8a1e'),(.70,'#ffc84a'),(1,'#fff8dc')),sm(.08,.4,warm)); g=g*.72+b*.28
    r=np.hypot((X-1805),(Y-1003)*1.28); f=(r-520)/150.; ring=(np.floor(f)%2)*(r>520); star=0; n=nz(200,200,3); left=tones(np.clip(.30+.55*ring+.15*(n-.5),0,1),(0,'#081026'),(.4,'#0b1738'),(1,'#132a5c')); k=sm(x0-60,x0+330,X); base=tones(np.clip(.30+.55*ring,0,1),(0,'#081026'),(.4,'#0b1738'),(1,'#132a5c')); dark=sm(.12,.03,L); g=mixl(g,base,dark*.9); return mixl(left,g,k),dict(tones=8,hard=.65,ink=.85,inkw=1.8,brush=30,keep=.4,kuwahara=7)
def blackgold():
    b=photos5_get('green-gold'); a=b; L=lum(a); gold=np.clip((a[...,2]-a[...,0])*3.2,0,1); g=mixl(tones(L,(0,'#0a0a0d'),(.14,'#1a1a20'),(.34,'#3c3c48'),(.6,'#8c90a4'),(1,'#f4f6ff')),tones(L,(0,'#1a0e04'),(.16,'#5a3408'),(.36,'#c07c14'),(.60,'#f6bc3c'),(.82,'#ffe69a'),(1,'#fffbe8')),sm(.1,.5,gold)); q=detail(a,150); left=mixl(tones(q,(0,'#0b0b0e'),(.5,'#15151a'),(1,'#26262f')),tones(q,(0,'#1a1208'),(.5,'#33230c'),(1,'#5c4014')),sm(.1,.5,gold)); return mixl(left,g,sm(760,1300,X)),dict(tones=8,hard=.65,ink=.8,inkw=1.5,brush=24,keep=.5,kuwahara=5)
def photos5_get(t):
    "the photo as it is put together in photos5.py, without its dark side"
    import photos5,photos3; keep={}; old=photos5.out; oldr=photos5.ramp; photos5.out=lambda b,theme,*a,**k: keep.__setitem__('b',np.clip(b,0,1)); photos5.ramp=lambda x0,x1,*a: np.ones((H,W),np.float32); {'green-gold':photos5.black,'see-through':photos5.shell,'level-one':photos5.tv}[t](); photos5.out=old; photos5.ramp=oldr; return keep['b'].astype(np.float32)
def shell():
    a=photos5_get('see-through'); L=lum(a); g=a*.62+tones(L,(0,'#160830'),(.18,'#3a1a78'),(.42,'#8a4af0'),(.70,'#d09aff'),(1,'#fff4ff'))*.38; return under(g,'#160a2c','#33195c',780,1300,None,150),dict(tones=8,hard=.6,ink=.8,inkw=1.5,brush=24,keep=.5,kuwahara=5)
def stars(p,n,seed,where,col='#fff6e6',big=9):
    r=np.random.default_rng(seed); im=(np.clip(p,0,1)*255).astype(np.uint8); i=0
    while i<n:
        x,y=r.uniform(0,W),r.uniform(0,H); w=where(x,y)
        if r.random()>w: continue
        i+=1; q=r.uniform(.25,1)**2.4*big+1.6; c=(hexs(col)*255*(.55+.45*w)).tolist(); pts=[]
        for k in range(8): a=k*np.pi/4+.05; l=q if k%2==0 else q*.24; pts.append([x+np.cos(a)*l,y+np.sin(a)*l])
        cv2.fillPoly(im,[(np.array(pts)*16).astype(np.int32)],c,cv2.LINE_AA,4)
    return im.astype(np.float32)/255
AFTER={'longrange':dish_on}
DARK={'longrange':.50,'polar':.34}
ID={'longrange':'long-range','polar':'polar-night','tokyo':'tokyo-night-rain','neon':'neon-undercity','brass':'brass-works','rose':'rose-window','meadow':'meadow','coin':'insert-coin','blackgold':'green-gold','shell':'see-through','level':'level-one','wave':'woodblock'}
if __name__=='__main__':
    full='full' in sys.argv
    for n in [x for x in sys.argv[1:] if x!='full']:
        e,k=globals()[n](); e=np.clip(e,0,1)
        if full: p=paint(e,**k); d=k.get('_',0); p=AFTER.get(n,lambda p:p)(p); p=p*(1-DARK.get(n,0)*sm(1400,500,X))[...,None]; p=np.clip(grain(p,.004),0,1); f=T+f'/installer/look/themes/{ID[n]}/art.webp'; save(p,f,86); print(n,os.path.getsize(f)//1024,'KB'); cv2.imwrite(f'/tmp/w/full-{n}.png',(p*255).astype(np.uint8)); halfsee(p,n)
        else: k={**k,'brush':k['brush']/2,'inkw':max(1,k.get('inkw',1.5)*.6),'kuwahara':k.get('kuwahara',6)*.6}; q=cv2.resize(e,(1280,720),interpolation=cv2.INTER_AREA); halfsee(AFTER.get(n,lambda p:p)(cv2.resize(paint(q,**k),(W,H),interpolation=cv2.INTER_CUBIC)),n)
