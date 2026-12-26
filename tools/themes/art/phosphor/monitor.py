"""monitor.py art.png out.png - puts art into the owner's own screenshot of the Phosphor monitor. The old art is taken out, nothing else is touched."""
import sys,numpy as np,cv2
from PIL import Image
S=np.asarray(Image.open('/mnt/user-data/uploads/bddbe580-image.png').convert('RGB')).astype(np.float32)
def run(art,out,y0=205,s=.6001):
    A=np.asarray(Image.open(art).convert('RGB')); A=cv2.resize(A,None,fx=s,fy=s,interpolation=cv2.INTER_AREA).astype(np.float32); B=S.copy(); h,w=S.shape[:2]
    B=S.copy()
    def clean(x0,y0_,x1_,y1_,skip=None):
        "rebuild the empty glowing tube from its own dark pixels: smooth fit, original scanlines kept"
        r=S[y0_:y1_,x0:x1_]; hh,ww=r.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww]; u=xx/ww*2-1; v=yy/max(hh,1)*2-1; g=cv2.GaussianBlur(r[...,1],(0,0),1.5); med=cv2.medianBlur(np.clip(r[...,1],0,255).astype(np.uint8),5).astype(np.float32)
        ok=(g<np.percentile(g,62)+4)&(np.abs(r[...,1]-med)<9); T=np.stack([u**i*v**j for i in range(4) for j in range(4) if i+j<=4],-1); q=r.copy()
        for c in range(3):
            w=ok.copy()
            for _ in range(4): k,*_r=np.linalg.lstsq(T[w][::7],r[...,c][w][::7],rcond=None); f=T@k; w=ok&(np.abs(r[...,c]-f)<8)
            row=np.array([np.median((r[j,:,c]-f[j])[w[j]]) if w[j].sum()>20 else 0 for j in range(hh)]); q[...,c]=np.clip(f+np.clip(row,-6,6)[:,None],0,255)
        return q
    q=clean(884,119,1853,687); m=np.clip((np.arange(969)/60.),0,1)[None,:,None]; m=np.repeat(m,568,0); m[517:, :6]=0; B[119:687,884:1853]=S[119:687,884:1853]*(1-m)+q*m; B[119:687,890:1853]=np.where((np.abs(S[119:687,890:1853]-q[:,6:]).max(-1)>7)[...,None],q[:,6:],B[119:687,890:1853])
    B[88:117,480:1830]=np.median(S[88:117,1000:1700],1)[:,None]; B[688:735,1300:1560]=S[688:735,1000:1260]; B[704:735,1270:1345]=S[704:735,1190:1265]
    x0=332; x1=1868; y1=88; H2=690-y1; a=np.zeros_like(S); crop=A[int(y0*s):int(y0*s)+H2,max(0,334-x0):]; a[y1:y1+H2,max(334,x0):x1]=crop[:,:x1-max(334,x0)]
    a[119:687,1853:1868]=0; a[636:912,443:889]=0; a[88:118,338:466]=0
    R=255-(255-B)*(255-np.clip(a-np.array([1,8,4]),0,255))/255
    Image.fromarray(np.clip(R,0,255).astype(np.uint8)).save(out)
if __name__=='__main__': run(sys.argv[1],sys.argv[2])
