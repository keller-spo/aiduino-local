import sys; sys.path.insert(0,'/home/claude/art'); sys.path.insert(0,'.')
import clean; from sunset_tools import *
c,air,gl=clean.run(*((sys.argv[2],int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else ('lit.raw',1280,720)),'big.raw',W,H); c=c[...,::-1]; air=np.maximum(air[...,::-1],0)
gm=cv2.GaussianBlur((gl>.5).astype(np.float32),(0,0),1.)
# the rays: all of them run away from the one point where the sun stands (far right, outside the picture), smooth along the ray, clear across it
VX,VY=1560+1180*12.2/9.3,846-1180*3.9/9.3; NR,NA=1500,1400; R0,R1=560.,3150.; A0,A1=-.42,.95   # distance and slope
rr_=np.linspace(R0,R1,NR,dtype=np.float32)[None]; aa_=np.linspace(A0,A1,NA,dtype=np.float32)[:,None]; mx_=np.repeat(VX-rr_,NA,0).astype(np.float32); my_=(VY+rr_*aa_).astype(np.float32)
pol=cv2.remap(air.astype(np.float32),mx_,my_,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); pol=cv2.GaussianBlur(pol,(0,0),sigmaX=110,sigmaY=6.5); wide=cv2.GaussianBlur(pol,(0,0),sigmaX=30,sigmaY=34); pol=np.maximum(pol+(pol-wide)*1.0,0)
px=((VX-X)-R0)/(R1-R0)*(NR-1); py=(((Y-VY)/np.maximum(VX-X,1))-A0)/(A1-A0)*(NA-1); rays3=cv2.remap(pol,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); air=rays3
side=sm(1500,760,X); o=c*((1-.50*side)*(1-.42*sm(960,700,X))*(1-.22*sm(1130,980,X)))[...,None]+air*(.046*(1-.80*gm)*(1-.40*side))[...,None]
lu=(o@np.array([.14,.56,.30],np.float32)); lu=cv2.GaussianBlur(lu,(0,0),2); kx=sm(1090,820,X); o=o*((1-kx)+kx/(1+lu*38.))[...,None]
# glow around everything bright, a star where the sun stands behind the glass
b=sum(cv2.resize(cv2.GaussianBlur(np.minimum(cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA),5),(0,0),s/4),(W,H),interpolation=cv2.INTER_CUBIC)*k for s,k in ((7,.07),(28,.07),(95,.07))); o=o*.92+b
sx,sy=1560+(5.6+2.1-1)*1180/21,846-(13.6-3)*1180/21; r=np.hypot(X-sx,Y-sy); st=np.exp(-(r/60)**2)*.30+np.exp(-r/130)*.22; o+=st[...,None]*np.array([.34,.72,1.10],np.float32)*(.35+.65*gm)[...,None]
o=np.maximum(o,0)*1.42; e=np.clip(o*(2.51*o+.03)/(o*(2.43*o+.59)+.14),0,1)**(1/2.2); L=lum(e.astype(np.float32))[...,None]; e=np.clip(L+(e-L)*1.10,0,1).astype(np.float32); np.save('/tmp/w/rose.npy',e)
cv2.imwrite('/tmp/w/z.png',(cv2.resize(e,(1600,900),interpolation=cv2.INTER_AREA)*255).astype(np.uint8))
if 'save' in sys.argv:
    p=paint(e,tones=16,hard=.08,ink=0,brush=14,keep=.6,kuwahara=3.5,relief=.3,detail=1.,bristle=.3); k=(.30*(1-.7*gm))[...,None]; f=np.clip(grain(e*(1-k)+p*k,.004),0,1); T='/home/claude/src/AI.duino'; save(f,T+'/installer/look/themes/rose-window/art.webp',88)
    a=air*.05; a=np.clip(a/(1+a),0,1)**(1/2.2); a=a[0:int(.8*H),int(.30*W):int(.82*W)]*(1-.6*gm[0:int(.8*H),int(.30*W):int(.82*W)])[...,None]; a=cv2.GaussianBlur(cv2.resize(a,None,fx=.3,fy=.3,interpolation=cv2.INTER_AREA),(0,0),1.5); save(a,T+'/tools/themes/src/rose-window/light.webp',80)
