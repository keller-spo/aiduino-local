"""final_clouds.py - Phosphor: clouds and wireframe, nothing else. 3840 x 1440"""
import subprocess,sys,scenes
from scenes import *
s=dict(vp=(1170,690),f=2900.,room=dict(l=-3.6,r=3.6,t=1.95,b=-1.0),Z1=14.,cam_floor=-1.0,L=(-.74,.60,-.30),box=(-5.2,-1.06,6.2,.0205,640,200,350),lamp=(0,0,0,0,9),
 big=[(4.6,-.35,8.4,.85),(3.6,-.55,8.1,.62),(5.5,-.2,8.6,.95),(4.2,.35,8.5,.80),(3.35,.25,8.3,.60),(5.1,.75,8.7,.85),(4.0,1.0,8.6,.58),(4.75,1.45,8.7,.55),(5.35,1.5,8.8,.45),(6.4,-.3,8.7,.80),(6.3,.45,8.9,.60),(7.0,-.5,8.7,.6),(2.75,-.72,7.9,.36),(2.2,-.78,7.8,.27),(1.75,-.80,7.8,.22),(1.42,-.84,7.8,.15),(3.1,-.75,7.6,.30),(4.1,-.78,7.5,.36),(5.0,-.8,7.6,.38)]
 +[(-4.1,-.55,10.6,.42),(-3.7,-.35,10.9,.45),(-3.3,-.62,10.4,.34),(-2.85,-.70,10.3,.27),(-2.5,-.74,10.8,.24)]
 +[(-3.1,-.45,12.2,.52),(-2.5,-.35,12.4,.55),(-2.0,-.45,12.4,.46),(-1.5,-.62,12.3,.34),(-1.0,-.70,12.2,.28),(-.5,-.66,12.3,.30),(0.0,-.60,12.3,.36),(.5,-.70,12.2,.28),(1.0,-.62,12.3,.34),(1.6,-.42,12.4,.48),(2.1,-.15,12.5,.52),(2.6,-.45,12.3,.50),(3.1,-.6,12.2,.40)])
scenes.SC['clouds']=s
import piece as P
from piece import *
P.SC['clouds']=s
open('/tmp/sp.txt','w').write('\n'.join('%f %f %f %f'%p for p in spheres(s,31)))
subprocess.run(['./cu','/tmp/sp.txt','/tmp/c.raw']+[str(v) for v in (W,H,*s['vp'],s['f'],*s['box'],*s['L'],s['cam_floor'],*s['lamp'])],check=True)
V=np.fromfile('/tmp/c.raw',np.float32).reshape(2,H,W,4); A,B=V; T=A[...,2]; vx,vy=s['vp']; fy=-1.0
z=s['f']/np.maximum(Y-vy,.5); x=(X-vx)*z/s['f']; water=(Y>vy)&(z<14)&(np.abs(x)<3.6); wide=(Y>vy)&(z<14)
lc=lambda e:np.maximum(e+.16*(e-blur(e,9))+.26*(e-blur(e,42)),e*.5); g=1.10/float(np.percentile(A[...,0][T<.05],96)); tone=lambda e:np.interp(np.maximum(e,0),[0,.03,.08,.18,.35,.60,.85,1.05,1.25,1.6],[0,.010,.040,.115,.26,.46,.68,.86,1.,1.1]).astype(np.float32)
C=tone(lc(A[...,0]*g)); Cm=tone(lc(B[...,0]*g)); f1,b1=room(s,A[...,3],T); fg=floor(s,99.)
amp=np.clip((Y-vy)/420,0,1.2); n1=vnoise(5,60,26)*.6+vnoise(6,170,90)*.4; rp=(np.sin(z*21+n1*2.4)*3.2+np.sin(z*47+n1*3.1+x*1.7)*1.8)*amp
mir=cv2.blur(cv2.remap(Cm,(X+rp*1.5).astype(np.float32),(Y+rp*1.9).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT),(1,9))*np.clip(.80-.25*amp,.4,.8)
S=np.zeros((H,W),np.float32); r=np.random.default_rng(2)
for _ in range(1300): b=r.random()**6; cv2.circle(S,(int(r.integers(0,W)),int(r.integers(0,vy+40))),1 if b<.45 else 2,float(.18+.95*b),-1,cv2.LINE_AA)
I=np.where(wide,mir,np.maximum(S,0)); f1w=np.where(water,0,f1); I=np.maximum(I,np.where(water,fg*.9,b1))*T**1.4+C; I=np.maximum(I,f1w)
ln=np.maximum(np.maximum(f1w,b1*T*(~water)),fg*T*.4); I=I+blur(ln,3)*.18+blur(ln,14)*.10
k=sm(1150,1950,X); J=I*.62; J=.088*np.tanh(J/.088); I=J*(1-k)+I*k; n=np.random.default_rng(1).normal(0,1,(H,W)).astype(np.float32); I=(I+n*.012*np.sqrt(np.clip(I,0,1)))*(1-.055*(.5+.5*np.cos(2*np.pi*Y/5)))
im=Image.fromarray(np.clip(colour(np.maximum(I,0)),0,255).astype(np.uint8)); O='/home/claude/ph/phosphor-clouds'; im.save(O+'.png'); im.save(O+'.webp',quality=88,method=6)
sys.path.insert(0,'../src'); import monitor; monitor.run(O+'.png',O+'-in-monitor.png',0,.4181)
a=np.asarray(im)/255.; lum=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722]); w=cv2.blur(lum(a).astype(np.float32),(5,5))[:,:1230].max(); print([round(float((lum(np.array(c)/255.)+.05)/(w+.05)),1) for c in ((38,205,98),(65,170,101))])
