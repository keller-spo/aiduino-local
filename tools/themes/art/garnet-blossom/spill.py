"""The picture does not stop at the frame. The same branch and lead lines run on behind the whole interface; outside the editor the glass is green.
world.webp : everything outside, dark (lies under the panels).   spill.webp : blossoms, buds and bark that grow over the brass (lies above the frames)."""
import numpy as np,cv2
from PIL import Image
from art import tolin,tos
f=np.float32; O='../out/ui/'; K=1.5; W,H=1920,1005; w,h=int(W*K),int(H*K)
AX,AY,AS=337.5,-4.3,1555/2560                                       # where the picture of the editor lies in the window, and its scale
SR=(337.5,131.5,1892.5,734.5)                                        # the visible picture inside the editor
Yg,Xg=np.mgrid[0:h,0:w].astype(f); S_=AS*2560/1440; U=(Xg/K-(AX-95*S_))/S_; V_=(Yg/K-(AY-45*S_))/S_        # position in the original picture (turned)
def fold(t,a,b): q=np.abs(((t-a)%(2*(b-a)))); return a+np.where(q>b-a,2*(b-a)-q,q)
Uf,Vf=fold(U,66,1531).astype(f),fold(V_,48,848).astype(f); REAL=((U>66)&(U<1531)&(V_>48)&(V_<848)).astype(f)               # past the edge of the picture the glass simply goes on
def warp(a):
    """full picture, turned, aligned to the window"""
    a=cv2.GaussianBlur(a,(0,0),1.1); return cv2.remap(a,(Vf*4).astype(f),(Uf*4).astype(f),cv2.INTER_LINEAR)
src=cv2.imread('../work/src4.png')[...,::-1]
# everything that is not background glass: petals, gold, leaves, bark, calyx, with its own black outline
b=cv2.GaussianBlur(src,(0,0),2).astype(f); r,g,bl=b[...,0],b[...,1],b[...,2]; core=(((g>.50*r)&(b.max(-1)>50))|((r>118)&(g>34)&(g>bl*1.05))).astype(np.uint8)
core=cv2.morphologyEx(core,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(core); core=((st[l,4]>420)&(l>0)).astype(np.uint8)
for x0,y0,x1,y1 in ((0,0,44,6396//4),(853,0,899,1599),(0,0,899,62),(0,1535,899,1599),(0,0,330,62),(822,1440,853,1495),(38,1488,84,1540)): core[y0*4:y1*4,x0*4:x1*4]=0                      # the old green border is glass, not branch
core=cv2.morphologyEx(core,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))); m=cv2.dilate(core,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
L=tolin(warp(src)); M=np.clip(cv2.GaussianBlur(warp(m*255).astype(f)/255,(0,0),.7)*1.6-.3,0,1); IN=1.
Y,X=np.mgrid[0:h,0:w].astype(f); X/=K;Y/=K; ax,ay=(X-AX)/AS,(Y-AY)/AS
sm=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
s=sm(925,1290,ax); glow=np.exp(-(((ax-1500)/620)**2+((ay-560)/470)**2)); day=L*(1+.30*glow)[...,None]
lum=L@np.array([.2126,.7152,.0722],f); red=np.clip(L[...,0],0,1)                                            # depth of a red pane sits in its red channel
dx=np.maximum(np.maximum(SR[0]-X,X-SR[2]),0); dy=np.maximum(np.maximum(SR[1]-Y,Y-SR[3]),0); d=np.hypot(dx,dy)   # distance to the red window
# ---- green glass: same panes, same crackle, other colour; red light leaks into it close to the window
grain=red/(cv2.GaussianBlur(red,(0,0),14)+.004); pane=cv2.GaussianBlur(red,(0,0),2.2); green=(.007+.62*pane**.72)[...,None]*np.array([.085,.300,.165],f)*(.62+.38*np.clip(grain,0,2.6))[...,None]
border=L[...,0]*0; border=cv2.GaussianBlur(border,(0,0),1.); green=green*(1-border[...,None])+L*np.array([.22,.30,.22],f)*border[...,None]
leak=(.75*np.exp(-d/26)+.20*np.exp(-d/90))*(.45+.55*s); redd=L*np.array([.62,.5,.5],f); glass=green*(1-leak*.62)[...,None]+redd*(leak*.62)[...,None]
# ---- the branch itself keeps its colours and sinks into the dark the further it gets
fall=np.exp(-d/150)*.62+.13; dimc=(lum[...,None]*np.array([.80,1.02,.84],f)*.5+L*.5); far=1-np.exp(-d/120); obj=(L*(1-far)[...,None]+dimc*far[...,None])*(fall*(.16+.84*s))[...,None]; obj=np.where(obj>.35,.35+.25*np.tanh((obj-.35)/.25),obj)
rl=cv2.GaussianBlur(REAL,(0,0),6)[...,None]; obj=obj*rl; wr=glass*(1-M)[...,None]+obj*M[...,None]
bg=cv2.GaussianBlur(cv2.resize(L*((d<1).astype(f)*(.35+.65*s))[...,None],(w//4,h//4)),(0,0),26); wr+=cv2.resize(bg,(w,h))*np.array([.20,.10,.10],f)                    # the light of the red window on everything around it
al=np.ones((h,w),f); wr*=(.42+.58*sm(200,1150,X))[...,None]; wr*=(1-.30*sm(945,1000,Y))[...,None]
# calm places: buttons and board selector, title crest, the text side of the output panel, status bar
calm=1-.45*(1-sm(480,760,X))*(Y<96)-.62*np.exp(-(((X-1826)/92)**2+((Y-50)/44)**4)); calm*=1-.55*(1-sm(820,1330,X))*sm(742,770,Y)*(Y<955)
Image.fromarray(np.dstack([tos(wr*calm[...,None]),(al*255).astype(np.uint8)])).save(O+'world.webp',quality=84,method=6)
# ---- what grows over the brass
wt=REAL*np.exp(-(np.maximum(d-10,0)/46)**2)*sm(1010,1200,ax)*(d>0); wt*=1-np.clip(np.exp(-(((X-1826)/80)**2+((Y-50)/42)**4))*1.3,0,1)
sp=day*(1-.45*np.clip(d/80,0,1))[...,None]; a=np.clip(M*wt,0,1); Image.fromarray(np.dstack([tos(sp),(a*255).astype(np.uint8)])).save(O+'spill.webp',quality=90,method=6)
# ---- masks: the red window ends in two arches
from brass import bez
for nme,fl in (('mask-top.webp',0),('mask-bottom.webp',1)):
    p=bez([(0,0),(118,3),(226,62),(236,190)]); p=np.concatenate([p,[[236,0]]]); z=np.zeros((190*8,236*8),np.uint8); cv2.fillPoly(z,[np.round(p*8*16).astype(np.int32)],255,cv2.LINE_AA,4); z=cv2.resize(z,(472,380),interpolation=cv2.INTER_AREA); z=z[::-1] if fl else z; Image.fromarray(np.dstack([z*0]*3+[z])).save(O+nme,lossless=True)
# ---- sidebar: a twig in the last of the light, coming up from the corner
from parts import put,Q
c=Image.new('RGBA',(560,900))
for k,sc,rot,x,y,fl in (('leaves',.62,68,180,330,False),('twig2',.62,18,360,360,False),('budtwig',.56,-30,150,510,True),('six',.62,-20,230,690,False),('fiv',.47,30,408,612,False),('half',.66,20,420,790,False)): put(c,Q(k),sc,rot,x,y,fl)
q=np.asarray(c).astype(f)/255; C=tolin(np.asarray(c)[...,:3]); yy=np.mgrid[0:900,0:560][0].astype(f)/900; lu=(C@np.array([.2126,.7152,.0722],f))[...,None]; t=sm(.18,.95,yy); C=(C*.60+lu*np.array([.72,.95,.66],f)*.40)*(.03+.19*t)[...,None]
Image.fromarray(np.dstack([tos(C),(q[...,3]*sm(.10,.55,yy)*255).astype(np.uint8)])).save(O+'sidebar.webp',quality=88,method=6,exact=True)
import os; print({k:os.path.getsize(O+k)//1024 for k in ('world.webp','spill.webp','sidebar.webp')})
