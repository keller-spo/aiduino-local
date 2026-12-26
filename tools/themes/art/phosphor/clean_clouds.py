"""clean_clouds.py - Phosphor: dotted bright clouds, clean wireframe, black water. 2560 x 1440"""
import re
src=open('sky2.py').read()
src=re.sub(r",\(1760,960,5\.0,130\).*?\(1500,950,5\.1,64\)\]","]",src); src=re.sub(r"'/tmp/r2',.*\n","'/tmp/r2',(-.2,-.72,4.12,.0086,400,226,150),21,((14,.46),(9,.45),(4,.43)))\n",src)
open('sky_clean.py','w').write(src); import sky_clean; sky_clean.go()
import numpy as np
from sky import cloud
q0=np.random.default_rng(12); ed=lambda x:max(985,470+.3534*(x-640)+22)          # where the big cloud meets the water
foot=[(x,ed(x)-22-26*abs(np.sin(x*.017)),4.7,44+30*abs(np.sin(x*.011+.4))+min(40,max(0,x-1560)*.07)) for x in range(1500,2640,52)]
cloud(foot,'/tmp/foot',(-.25,-1.35,4.35,.0072,470,190,90),8,((14,.46),(9,.45),(4,.43)))
from final import *
G=lines(); P=Pic(); fy=Q(0,RM['b'],Z1)[1]; zf=f*-RM['b']/np.maximum(Y-vy,1); xw=(X-vx)*zf/f; floor=(Y>fy)&(np.abs(xw)<5.8); below=Y>fy
B=Beam(); br=lambda z:.36+.58*np.clip((Z1-z)/6.5,0,1); wd=lambda z:float(np.clip(7/z,.75,3)); zz=np.geomspace(Z1,1.6,60)
for x in np.linspace(-5.8,5.8,33):
    for a,b in zip(zz,zz[1:]): B.l(Q(x,RM['b'],a),Q(x,RM['b'],b),br(a),wd(a))
for z in np.arange(Z1,1.6,-.36): B.l(Q(-5.8,RM['b'],z),Q(5.8,RM['b'],z),br(z),wd(z))
S=L_(); q=np.random.default_rng(6)
for _ in range(700): s=q.random()**5; cv2.circle(S,(int(q.integers(0,W)),int(q.integers(0,676))),1 if s<.55 else 2,float(.2+1.05*s),-1,cv2.LINE_AA)
P.ink(np.where(below,0,S)); P.ink(np.where(floor,0,G)); P.ink(np.where(floor,B.get()*.9,0))
amp=np.clip((Y-fy)/300,0,1); rip=np.sin(zf*23+xw*2)*2.6*amp+np.sin(zf*46)*1.6*amp
edge=np.maximum(985,470+.3534*(X-640)+22)
down=lambda c,d:np.concatenate([np.repeat(c[:1],d,0),c[:-d]],0)
for fn,dy,ly,fd in (('l2',20,694,14),('m2',92,772,14),('r2',125,edge,40),('foot',0,edge,16)):
    c=np.load(f'/tmp/{fn}.npy'); c=down(c,dy) if dy else c; bs=np.clip((ly+4*np.sin(X*.021)+3*np.sin(X*.057)-Y)/fd,0,1); e=np.clip(c[...,0],0,1.5)*bs; al=(1-c[...,1])*bs; base=ly-fd*.5
    m=cv2.remap((e*al).astype(np.float32),(X+rip).astype(np.float32),np.clip(2*base-Y+rip*.5,0,H-1).astype(np.float32),cv2.INTER_LINEAR)*(Y>base)*below*.50*np.exp(-np.maximum(Y-base,0)/380)
    sh=np.exp(-np.maximum(Y-base,0)/16)*cv2.blur(al.max(0,keepdims=True).astype(np.float32),(41,1))*(Y>base); P.I*=1-.6*sh        # contact shadow on the water
    P.T=np.maximum(P.T,m); P.T=P.T*(1-al)+e+al*.055; P.I*=(1-al)**2.2
T=np.clip(P.T,0,1.5); D=stip(T); I=D*(1-.5*np.clip(T,0,1))+.62*T**1.45+.55*(T>.045)*np.clip(T-cv2.GaussianBlur(T.astype(np.float32),(0,0),6),-.35,.35)+P.I*.95
k=sm(850,1230,X); J=np.maximum(I,0)*.5; J=.088*np.tanh(J/.088); im=Image.fromarray(phosphor(J*(1-k)+np.maximum(I,0)*k,scan=.10)); O='/home/claude/ph/phosphor-clouds'; im.save(O+'.png'); im.save(O+'.webp',quality=86,method=6)
import monitor; monitor.run(O+'.png',O+'-in-monitor.png')
a=np.asarray(im)/255.; lum=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722]); w=cv2.blur(lum(a).astype(np.float32),(5,5))[205:1210,120:860].max(); print([round(float((lum(np.array(c)/255.)+.05)/(w+.05)),1) for c in ((96,231,140),(65,170,101))])
