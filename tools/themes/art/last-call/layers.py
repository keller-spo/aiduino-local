"""Everything the IDE needs, cut from one picture that fills the whole window."""
import numpy as np,cv2,os
from PIL import Image
from room import P,S,PY,PS,PX,KW,W,H,mask,band,edge as edt,sm,bez,XX,YY
f=np.float32; O='../out/ui/'; os.makedirs(O,exist_ok=True); AX,AY,AW=337.5,20.,1555.
lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4).astype(f)
srgb=lambda x:np.where(np.clip(x,0,1)<=.0031308,12.92*np.clip(x,0,1),1.055*np.power(np.maximum(np.clip(x,0,1),1e-9),1/2.4)-.055)
u8=lambda s:(np.clip(s,0,1)*255+.5).astype(np.uint8)
def im(a,name,size=None,q=88,al=None): 
    a=u8(a); a=np.dstack([a,u8(al)]) if al is not None else a; i=Image.fromarray(a); i=i.resize(size,Image.LANCZOS) if size else i; i.save(name,quality=q,method=6); return i
L=lambda *q:[P(*a) for a in q]
def tumbler(): 
    t=np.linspace(0,np.pi,60); return mask([L(*[(685.5-120.5*np.cos(a),1102-17*np.sin(a)) for a in t],*[(685.5+120*np.cos(a),1332+30*np.sin(a)) for a in t])])
def main():
    full=cv2.imread('../work/full.png')[...,::-1].astype(f)/255; X,Y=XX/KW,YY/KW
    x0,y0=AX*KW,AY*KW; art=cv2.warpAffine(full,np.float32([[1,0,-x0],[0,1,-y0]]),(2560,1440),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); im(art,'../out/art.webp',q=88); Image.fromarray(u8(art)).save('../work/art.png')
    # outside the editor: the same picture, only the places with text are calmer
    k=1-.55*(1-sm(240,350,X))*sm(60,150,Y)*(1-sm(900,990,Y)); im(srgb(lin(full)*np.clip(k,0,1)[...,None]),O+'world.webp',(2400,1256),84)
    # what stands over the frames: the glass and the peel
    tm=tumbler(); pl=mask([L((803,1215),(870,1212),(925,1196),(1000,1205),(1062,1272),(1060,1284),(985,1286),(940,1318),(880,1318),(806,1300))]); b=cv2.GaussianBlur(full,(0,0),1.); ye=((b[...,0]>.42)&(b[...,1]>.42)&(b[...,2]<.62*b[...,1])&(pl>.5)).astype(np.uint8); ye=cv2.morphologyEx(ye,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); n,l,st,_=cv2.connectedComponentsWithStats(ye); ye=((st[l,4]>900)&(l>0)).astype(np.uint8); ye=cv2.dilate(ye,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))).astype(f)
    a=np.clip(cv2.GaussianBlur(np.maximum(tm,ye),(0,0),1.),0,1); im(full,O+'spill.webp',(2400,1256),90,a)
    # light that breathes, and grows while compiling
    A=lin(art); y_=(A[...,0]+A[...,1])*.5; s=np.clip(y_/(y_+.55*A[...,2]+.02),0,1); g=A*(s**3)[...,None]*np.array([1.,.92,.25],f); g=cv2.resize(g,(1280,720),interpolation=cv2.INTER_AREA); g=.7*g+.55*cv2.GaussianBlur(g,(0,0),9)+.55*cv2.GaussianBlur(g,(0,0),38); xx=np.mgrid[0:720,0:1280][1]*2.; g*=sm(985,1250,xx).astype(f)[...,None]; im(srgb(g*.62),O+'light.webp',q=84)
    # the whisky catches the light when the progress line passes behind the glass: only what is amber in the picture gets brighter
    ix,iy=(XX-PX*KW)/S,YY/S+PY; A=lin(cv2.GaussianBlur(full,(0,0),.7)); am=np.clip((A[...,0]-1.25*A[...,1])/(A[...,0]+.012)*2.2,0,1)*np.clip((A[...,0]-1.05*A[...,2])/(A[...,0]+.012)*2.,0,1)
    box=((ix>578)&(ix<797)&(iy>1172)&(iy<1342)).astype(f); under=np.exp(-(((ix-555)/95)**2+((iy-1408)/42)**2))*(iy>1345); reg=cv2.GaussianBlur(box,(0,0),5)*tumbler()+under
    g=A*np.array([1.,.80,.30],f)*3.4*(am*reg)[...,None]; body=cv2.GaussianBlur(box,(0,0),16)*tumbler()*box*np.exp(-((iy-1300)/62)**2)*(.35+.65*np.clip((ix-578)/219,0,1)); g+=np.array([.26,.085,.008],f)*body[...,None]
    q=[int(v*KW) for v in (1270,560,1640,910)]; c=g[q[1]:q[3],q[0]:q[2]]; Image.fromarray(u8(srgb(c))).resize((740,700),Image.LANCZOS).save(O+'whisky.webp',quality=86,method=6)
    print({q:os.path.getsize(O+q)//1024 for q in sorted(os.listdir(O))},'art',os.path.getsize('../out/art.webp')//1024)
if __name__=='__main__': main()
