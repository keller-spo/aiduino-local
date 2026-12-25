import sys; sys.path.insert(0,'/home/claude/art'); sys.path.insert(0,'.')
import clean; from sunset_tools import *
c,air,gl=clean.run('lit.raw',1280,720,'big.raw',W,H); c=c[...,::-1]; air=np.maximum(air[...,::-1],0)
gm=cv2.GaussianBlur((gl>.5).astype(np.float32),(0,0),1.)
side=sm(1500,760,X); o=c*((1-.50*side)*(1-.42*sm(960,700,X))*(1-.22*sm(1130,980,X)))[...,None]+air*(.036*(1-.72*gm)*(1-.45*side))[...,None]
# glow around everything bright, a star where the sun stands behind the glass
b=sum(cv2.resize(cv2.GaussianBlur(np.minimum(cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA),5),(0,0),s/4),(W,H),interpolation=cv2.INTER_CUBIC)*k for s,k in ((7,.07),(28,.07),(95,.07))); o=o*.92+b
sx,sy=1560+(5.6+2.1-1)*1180/21,846-(13.6-3)*1180/21; dx,dy=X-sx,Y-sy; r=np.hypot(dx,dy); th=np.arctan2(dy,dx); rays=sum(np.abs(np.cos(th*.5*1+p))**n*a for p,n,a in ((.3,900,.7),(1.1,1400,.5),(1.9,1000,.6),(2.6,1600,.45),(.75,2200,.35),(2.25,2000,.35))); st=(np.exp(-(r/9)**2)*2.2+np.exp(-r/26)*.55+rays*np.exp(-r/120)*.75); o+=st[...,None]*np.array([.42,.78,1.15],np.float32)
o=np.maximum(o,0)*1.42; e=np.clip(o*(2.51*o+.03)/(o*(2.43*o+.59)+.14),0,1)**(1/2.2); L=lum(e.astype(np.float32))[...,None]; e=np.clip(L+(e-L)*1.10,0,1).astype(np.float32); np.save('/tmp/w/rose.npy',e)
cv2.imwrite('/tmp/w/z.png',(cv2.resize(e,(1600,900),interpolation=cv2.INTER_AREA)*255).astype(np.uint8))
if 'save' in sys.argv:
    p=paint(e,tones=16,hard=.08,ink=0,brush=14,keep=.6,kuwahara=3.5,relief=.3,detail=1.,bristle=.3); k=(.30*(1-.7*gm))[...,None]; f=np.clip(grain(e*(1-k)+p*k,.004),0,1); T='/home/claude/src/AI.duino'; save(f,T+'/installer/look/themes/rose-window/art.webp',88)
    a=air*.05; a=np.clip(a/(1+a),0,1)**(1/2.2); a=a[0:int(.8*H),int(.30*W):int(.82*W)]*(1-.6*gm[0:int(.8*H),int(.30*W):int(.82*W)])[...,None]; a=cv2.GaussianBlur(cv2.resize(a,None,fx=.3,fy=.3,interpolation=cv2.INTER_AREA),(0,0),1.5); save(a,T+'/tools/themes/src/rose-window/light.webp',80)
