import sys; sys.path.insert(0,'/home/claude/art')
from post import *
import cv2
a=load('b0.raw',2560,1440); w=load('b1.raw',2560,1440); al=np.clip(1-(w-a).mean(2),0,1); e=float(np.median(al[:40])); print('empty',e); al=np.clip((al-e-.004)/(1-e-.004),0,1); q=bloom(np.minimum(a,5),1.1,s=(3,10),k=(.16,.08)); P=np.fromfile('stones.bin',np.float32).reshape(-1,5); r=np.random.default_rng(9); big=P[P[:,2]>12]
for i in r.choice(len(big),18,replace=False): x,y,z=big[i,:3]; star(q,x-z*.25,y-z*.3,z*(1.7+1.3*r.random()),(1,.97,1),.95)
q=srgb(aces(q*.80)); glow=np.clip(q.max(2)*1.15,0,1); A=np.maximum(al,np.where(al<.5,glow*(1-al),0)); sh=cv2.GaussianBlur(cv2.warpAffine(al.astype(np.float32),np.float32([[1,0,9],[0,1,15]]),(2560,1440)),(0,0),11)*.72; T=np.maximum(A,1-(1-A)*(1-sh)); T=np.where(T<.02,0,T); rgb=np.where(T[...,None]>0,np.clip(q/np.maximum(T,1e-3)[...,None],0,1),0); ys,xs=np.where(T>.03); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
o=np.dstack([rgb[...,::-1],T])[y0:y1,x0:x1]; hot=o[...,2].mean()>o[...,0].mean(); o=o if hot else np.dstack([o[...,2],o[...,1],o[...,0],o[...,3]]); print(o.shape); cv2.imwrite('butterfly.webp',(o*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
