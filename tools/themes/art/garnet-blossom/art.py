"""The owner's picture, turned on its side: trunk on the right, twigs reaching left. Left part goes into evening shade for the code."""
import numpy as np,cv2
f=np.float32
def tolin(a): a=a.astype(f)/255; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(f)
def tos(x): x=np.clip(x,0,1); return (np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)*255+.5).astype(np.uint8)
def load():
    up=cv2.imread('../work/up4.png')[...,::-1].astype(f); o=cv2.imread('../work/orig.png')[...,::-1]; lz=np.clip(cv2.resize(o,(up.shape[1],up.shape[0]),interpolation=cv2.INTER_CUBIC),0,255).astype(f)
    # the enlarger smooths the crackle in the red glass: bring that grain back from the original, inside the red panes only
    red=(lz[...,0]>1.9*np.maximum(lz[...,1],lz[...,2]*.8))&(lz.max(-1)>26); red=cv2.GaussianBlur(cv2.erode(red.astype(np.uint8),np.ones((9,9),np.uint8)).astype(f),(0,0),3)[...,None]
    det=lz-cv2.GaussianBlur(lz,(0,0),9); return np.clip(up+red*det*1.05,0,255).astype(np.uint8)
def main():
    a=load(); cv2.imwrite('../work/src4.png',a[...,::-1]); t=a.transpose(1,0,2)                    # turn
    x0,y0,w,h=95,45,1440,810; t=cv2.resize(t[y0*4:(y0+h)*4,x0*4:(x0+w)*4],(2560,1440),interpolation=cv2.INTER_AREA); L=tolin(t)
    X=np.mgrid[0:1440,0:2560][1].astype(f); Y=np.mgrid[0:1440,0:2560][0].astype(f); s=np.clip((X-925)/(1290-925),0,1); s=s*s*(3-2*s)
    lum=L@np.array([.2126,.7152,.0722],f); sm=cv2.GaussianBlur(lum,(0,0),16); mx=cv2.GaussianBlur(np.maximum(lum,sm),(0,0),2.5); pm=np.clip((cv2.GaussianBlur(lum,(0,0),2.5)-.05)/.09,0,1); k=.40/(1+mx*25.)*pm+(1-pm)*.74/(1+lum*14.); night=(L*k[...,None])*(.55+.45*np.clip(lum/(mx+1e-3),0,1.6))[...,None]; m=np.clip(lum*9,0,1)[...,None]; g=(night@np.array([.3,.55,.15],f))[...,None]; night=night*(1-.55*m)+g*np.array([1.62,.72,.66],f)*.55*m
    # low warm light behind the hero blossom, so the eye lands there
    glow=np.exp(-(((X-1500)/620)**2+((Y-560)/470)**2)); day=L*(1.0+.30*glow)[...,None]
    r=night*(1-s[...,None])+day*s[...,None];
    r=np.where(r>.7,.7+.3*np.tanh((r-.7)/.3),r); cv2.imwrite('../work/art.png',tos(r)[...,::-1])
if __name__=='__main__': main()
