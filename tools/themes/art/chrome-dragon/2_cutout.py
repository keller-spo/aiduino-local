"""Sky model + soft matte. Gives: dragon layer with alpha, a mask of the chrome only, and the sky colours for CSS."""
import cv2, numpy as np
I=cv2.imread('/home/claude/cd/w/big.png'); I=cv2.resize(I,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32); H,W=I.shape[:2]      # 2x of the original
Y,X=np.mgrid[0:H,0:W].astype(np.float32); y,x=Y/H*2-1,X/W*2-1
B=np.stack([x**i*y**j for j in range(6) for i in range(3)],-1).reshape(-1,18); g=cv2.GaussianBlur(I,(0,0),1.5); gm=np.abs(cv2.Laplacian(g,cv2.CV_32F)).max(2); ok=(I[...,2]>I[...,0]+30)&(gm<1.2); ok[:, :]&=True
idx=np.random.default_rng(0).choice(H*W,400000,replace=False); C=None
for it in range(10):
    s=idx[ok.ravel()[idx]]; 
    if C is not None: e=np.abs(I.reshape(-1,3)[s]-B[s]@C).max(1); s=s[e<(30 if it<3 else 12 if it<6 else 7)]
    C=np.linalg.lstsq(B[s],I.reshape(-1,3)[s],rcond=None)[0]
S=(B@C).reshape(H,W,3).astype(np.float32); D=np.abs(I-S).max(2); print('fit on',len(s))
sky=(cv2.GaussianBlur(D,(0,0),1)<15).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(sky,connectivity=4); print(n,'areas'); keep=np.zeros(n,bool)
for i in range(1,n):
    if st[i,4]>90:
        m=l==i; bl=np.median(I[m],0)-np.median(S[m],0); keep[i]=(np.median(D[m])<7 if st[i,4]>2200 else np.median(D[m])<9.5 and abs(bl[2])<11 and abs(bl[0])<11 and st[i,4]/(st[i,2]*st[i,3])>.12)
bg=keep[l].astype(np.uint8); fg0=1-bg; el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2)
sure=cv2.erode(fg0,el(3)); sb=cv2.erode(bg,el(2)); _,lab=cv2.distanceTransformWithLabels(1-sure,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); d=cv2.distanceTransform(1-sure,cv2.DIST_L2,5)
ys,xs=np.nonzero(sure); lut=np.zeros((lab.max()+1,3),np.float32); lut[lab[ys,xs]]=I[ys,xs]; F=lut[lab]
dd=I-S; thin=(d>6.5)&(sure==0); red=dd[...,1]<.35*np.maximum(dd[...,0],0)
F[thin&red]=(214,38,44); F[thin&~red]=(236,244,250)
v=F-S; a=np.clip((( I-S)*v).sum(2)/((v*v).sum(2)+1),0,1); a[sure>0]=1; far=d>6.5; a=np.where(far,np.where(a<.05,0,a),a); a[(sb>0)&(d<=6.5)]=0; a[(sb>0)&far&(a<.10)]=0
for x0,y0,x1,y1 in ((0,0,75,215),(490,660,600,740),(500,820,600,940)): a[y0*2:y1*2,x0*2:x1*2]*=(red&(I[...,0]>150))[y0*2:y1*2,x0*2:x1*2]      # lens smudges stay out
# colour of the edge pixels without sky in it
col=np.where((a>.03)[...,None],(I-S*(1-a[...,None]))/np.maximum(a,.03)[...,None],F); col=np.where((a<.999)[...,None],np.clip(col,0,255)*.12+F*.88,I); col=np.clip(col,0,255)
# ---- finish the star tips that the picture cuts off
P=dict(l=650,r=350,t=250,b=250); CH,CW=H+P['t']+P['b'],W+P['l']+P['r']; O=np.zeros((CH,CW,4),np.float32); O[P['t']:P['t']+H,P['l']:P['l']+W]=np.dstack([col,a*255]); isr=(I[...,0]>190)&(I[...,1]<90)&(I[...,2]<90)
def ext(line0,line1,edge,step,horizontal,sgn):
    "line0: red run on the border, line1: red run a bit inside"
    global O
    if line0 is None or line1 is None: return print('no tip needed at',edge)
    (a0,b0),(a1,b1)=line0,line1; c0,c1=(a0+b0)/2,(a1+b1)/2; w0,w1=b0-a0,b1-a1; sl=(c0-c1)/step; L=min(520,max(60,w0/max((w1-w0)/step,.004)*1.5)); q=np.linspace(0,1,60); cs=c0+sl*q*L; ws=np.maximum(w0*(1-q)**1.35,0); pos=edge+sgn*q*L; m=np.zeros((CH,CW),np.uint8)
    p=[(pos[i],cs[i]-ws[i]/2) for i in range(60)]+[(pos[i],cs[i]+ws[i]/2) for i in range(59,-1,-1)]; p=np.array(p if horizontal else [(b_,a_) for a_,b_ in p],np.float32)+np.array([P['l'],P['t']]); cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4); inside=np.zeros_like(m); inside[P['t']+2:P['t']+H-2,P['l']+2:P['l']+W-2]=1; m[inside>0]=0; k=m[...,None]/255.; O=np.dstack([O[...,:3]*(1-k)+np.array([250,32,6])*k,np.maximum(O[...,3],m)]); print('tip',edge,round(c0),round(w0),'length',round(L))
run=lambda v:(lambda q:(q.min(),q.max()+1) if len(q) else None)(np.nonzero(v)[0])
def big(v): n,l_,s_,_=cv2.connectedComponentsWithStats(v.astype(np.uint8).reshape(-1,1)); v=np.asarray(v); ok_=[k for k in range(1,n)]; i=max(ok_,key=lambda k:s_[k,4]) if v.any() else None; return None if i is None else (s_[i,1],s_[i,1]+s_[i,3])
ext(big(isr[:,5]),big(isr[:,85]),0,80,True,-1); ext(big(isr[:,W-6]),big(isr[:,W-86]),W,80,True,1); ext(big(isr[5]),big(isr[85]),0,80,False,-1); ext(big(isr[H-6]),big(isr[H-86]),H,80,False,1)
cv2.imwrite('/home/claude/cd/w/cut.png',np.dstack([O[...,2::-1],O[...,3]]).astype(np.uint8))
o=O[...,:3]; sat=o.max(2)-o.min(2); ch=np.clip((95-sat)/40,0,1)*O[...,3]; cv2.imwrite('/home/claude/cd/w/chrome.png',cv2.GaussianBlur(ch,(0,0),1).astype(np.uint8))
for k in np.linspace(0,H-1,9).astype(int): print('sky',round(k/H,3),'#%02x%02x%02x'%tuple(int(v) for v in S[k,W//2]))
cv2.imwrite('/home/claude/cd/w/alpha.png',O[...,3].astype(np.uint8)); v=np.zeros((CH,CW,3),np.float32); v[:]=(200,60,220); al=O[...,3:]/255; v=o*al+v*(1-al); w=np.zeros_like(v); w[:]=(30,170,60); w=o*al+w*(1-al); cv2.imwrite('/tmp/z.png',cv2.resize(np.hstack([v,w])[...,::-1],None,fx=.34,fy=.34,interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/z2.png',cv2.resize(v[P['t']+175:P['t']+875,P['l']+125:P['l']+1025][...,::-1],None,fx=1.4,fy=1.4,interpolation=cv2.INTER_AREA))
