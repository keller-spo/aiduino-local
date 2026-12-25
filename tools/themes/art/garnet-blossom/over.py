"""over.webp: every blossom, leaf and piece of bark on the right half, cut out along its own black outline.
The theme shows only the part that grows over the brass, wherever the panels of the window are at that moment."""
import numpy as np,cv2,sys
from PIL import Image
D=sys.argv[1]; a=np.array(Image.open(D+'/art.webp').convert('RGB')); K=2560/1440/4; k=lambda n:max(3,int(round(n*K))|1); el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k(n),k(n)))
b=cv2.GaussianBlur(a,(0,0),2*K).astype(np.float32); r,g,bl=b[...,0],b[...,1],b[...,2]; core=(((g>.50*r)&(b.max(-1)>50))|((r>118)&(g>34)&(g>bl*1.05))).astype(np.uint8)
core=cv2.morphologyEx(core,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(core); core=((st[l,4]>90)&(l>0)).astype(np.uint8); core=cv2.morphologyEx(core,cv2.MORPH_CLOSE,el(19)); m=cv2.dilate(core,el(25))
core[:95,2460:]=0; core[1365:,2360:2500]=0; m=cv2.dilate(core,el(25))      # two old corner stones of the green border
X=np.mgrid[0:1440,0:2560][1]; w=np.clip((X-1010)/190,0,1); w=w*w*(3-2*w); al=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)*1.6-.3,0,1)*w
im=Image.fromarray(np.dstack([a,(al*255).astype(np.uint8)]))
im.save(D+'/over.webp',quality=88,method=6); import os; print(os.path.getsize(D+'/over.webp')//1024,'KB')
t=np.full((1440,2560,3),(70,80,110),np.float32); t=t*(1-al[...,None])+a*al[...,None]; cv2.imwrite('/tmp/w/z.png',cv2.resize(t[...,::-1][:,900:],None,fx=.7,fy=.7))
