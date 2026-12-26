"""grow.py PICTURE - grows new sky to the left of the owner's picture. Every new block is a piece of the picture itself, chosen so that
it fits its neighbours and follows the light of a calculated cloud; blocks are joined along the least visible seam."""
import numpy as np,cv2,sys
from PIL import Image
src=cv2.cvtColor(np.asarray(Image.open(sys.argv[1]).convert('RGB')),cv2.COLOR_RGB2GRAY).astype(np.float32)/255
HH=940; NEW=936; pic=src[:HH]; w=pic.shape[1]; pool=pic.copy(); r=np.random.default_rng(3)
V=np.memmap('/tmp/c.raw',np.float32,'r',shape=(2,1440,3840,4))[0]; e=cv2.GaussianBlur(np.array(V[...,0]),(0,0),7); al=1-np.array(V[...,2]); v=np.sort(e[al>.9][::97]); rk=np.interp(e,v,np.linspace(0,1,len(v))).astype(np.float32)*np.clip(al*1.3,0,1)
def put(x,y,s,fl): a=rk[:,::-1] if fl else rk; return cv2.warpAffine(a,np.float32([[s,0,x],[0,s,y]]),(NEW,HH),flags=cv2.INTER_AREA)
G=np.maximum(put(-40,-60,.52,True),put(-520,470,.46,False)); q=np.sort(cv2.GaussianBlur(pic,(0,0),8).ravel()[::53]); G=np.interp(G,np.linspace(0,1,len(q)),np.maximum(q-.03,0)).astype(np.float32)
gb=cv2.GaussianBlur(pic,(0,0),9); f=np.clip((np.arange(NEW)-(NEW-210))/200,0,1)[None]**1.3; G=(G*(1-f)+gb[:,4:5]*f).astype(np.float32)       # the light arrives at the picture's edge without a jump
bk=(cv2.GaussianBlur(pic,(0,0),2)<.035).astype(np.uint8); bk=cv2.morphologyEx(bk,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(9,9))); ed=((cv2.dilate(bk,np.ones((5,5)))-cv2.erode(bk,np.ones((5,5))))>0).astype(np.float32)   # rims of the thorns: do not copy
B,O=44,12; out=np.zeros((HH+B,NEW+w),np.float32); out[:HH,NEW:]=pic; done=np.zeros(out.shape,bool); done[:,NEW:]=True; st=B-O
box=cv2.boxFilter(pool,-1,(B//2,B//2),anchor=(0,0)); mh,mw=HH-B+1,w-B+1; quad=[box[dy:dy+mh,dx:dx+mw] for dy in (0,B//2) for dx in (0,B//2)]; rimc=cv2.boxFilter(ed,-1,(B,B),anchor=(0,0),normalize=False)[:mh,:mw]; lines=cv2.boxFilter((np.abs(cv2.Laplacian(cv2.GaussianBlur(pic,(0,0),1.2),cv2.CV_32F))>9).astype(np.float32),-1,(B,B),anchor=(0,0))[:mh,:mw]; used=np.where(rimc>26,.35,rimc*.004).astype(np.float32); used[665:725]+=.3 if 0 else 0; used[650:692,300:]+=.3
def cut(c): # cheapest path top to bottom
    d=c.copy()
    for i in range(1,len(d)): p=np.pad(d[i-1],1,constant_values=9e9); d[i]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    j=int(np.argmin(d[-1])); P=[j]
    for i in range(len(d)-2,-1,-1): lo=max(0,j-1); j=lo+int(np.argmin(d[i,lo:j+2])); P.append(j)
    return P[::-1]
xs=list(range(NEW+O-B,-B,-st)); ys=list(range(0,HH,st))
for x in xs:
    for y in ys:
        x0=max(x,0); T=np.zeros((B,B),np.float32); M=np.zeros((B,B),np.float32); sl=out[y:y+B,x0:x+B]; T[:sl.shape[0],x0-x:]=sl; M[:sl.shape[0],x0-x:]=done[y:y+B,x0:x+B]; M[HH-y:]=0
        c=cv2.matchTemplate(pool,T,cv2.TM_SQDIFF,mask=M)/max(M.sum(),1)
        g=np.pad(G,((0,B),(B,B)),mode='edge')[y:y+B,x+B:x+2*B]; tone=sum((quad[k]-g[(k//2)*(B//2):(k//2+1)*(B//2),(k%2)*(B//2):(k%2+1)*(B//2)].mean())**2 for k in range(4))/4
        c=c+1.5*tone+used; m=float(c.min()); yy,xx=np.where(c<=m*1.04+1e-4); k=int(r.integers(len(yy))); a,b=yy[k],xx[k]; used[max(0,a-14):a+15,max(0,b-14):b+15]+=.012; P=pool[a:a+B,b:b+B]
        W=np.ones((B,B),np.float32); D=(P-T)**2
        for i,j in enumerate(cut(D[:,B-O:])): W[i,B-O+j:]=0                       # right neighbour stays right of the seam
        if y>0:
            for i,j in enumerate(cut(D[:O].T)): W[:j,i]=0
        W=np.where(M>0,W,1); R=P*W+T*(1-W); out[y:y+B,x0:x+B]=R[:,x0-x:]; done[y:y+B,x0:x+B]=True
np.save('/tmp/grown.npy',out[:HH]); Image.fromarray((out[:HH]*255).astype(np.uint8)).save('/tmp/grown.png')
