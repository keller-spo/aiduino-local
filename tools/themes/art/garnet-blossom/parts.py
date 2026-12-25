"""Pieces cut from the owner's picture: bud stages, loose petals, gutter blossom, etched branch, sunlight layer, final art."""
import numpy as np,cv2,os
from PIL import Image,ImageFilter
from art import tolin,tos
f=np.float32; O='../out/ui/'; os.makedirs(O,exist_ok=True); src=tolin(cv2.imread('../work/src4.png')[...,::-1]); rs=np.random.default_rng(11)
lum=lambda t:t@np.array([.3,.6,.1],f)
def save(a,n,alpha=None,q=90):
    a=tos(a); a=np.dstack([a,(np.clip(alpha,0,1)*255).astype(np.uint8)]) if alpha is not None else a; Image.fromarray(a).save(O+n,quality=q,method=6,exact=alpha is not None)
# ---------------- 3. sprays, stages, petals
Q=lambda k:Image.open(f'../work/c_{k}.png')
def put(cv,im,sc,rot,cx,cy,flip=False):
    im=im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS).rotate(rot,expand=True,resample=Image.BICUBIC); cv.alpha_composite(im,(max(0,round(cx-im.width/2)),max(0,round(cy-im.height/2))))
def main():
    st=Image.new('RGBA',(4*200,200))
    for i,(k,r,s) in enumerate((('bud2',-42,150),('half',0,168),('cup',4,190),('six',0,196))):
        m=Q(k).rotate(r,expand=True,resample=Image.BICUBIC); m=m.crop(m.getbbox()); z=s/max(m.size); m=m.resize((round(m.width*z),round(m.height*z)),Image.LANCZOS); st.alpha_composite(m,(i*200+(200-m.width)//2,196-m.height if i<3 else (200-m.height)//2))
    st.save(O+'bud-stages.webp',quality=92,method=6); m=Q('fiv'); m.resize((64,round(64*m.height/m.width)),Image.LANCZOS).save(O+'blossom.webp',quality=94)
    for i in range(4):
        m=Image.open(f'../work/p_{i}.png'); z=110/max(m.size); m=m.resize((round(m.width*z),round(m.height*z)),Image.LANCZOS); q=Image.new('RGBA',(116,116)); q.alpha_composite(m,((116-m.width)//2,(116-m.height)//2)); q.save(O+f'petal-{i+1}.webp',quality=92)
    # ---------------- 5. moving sunlight, and the picture itself
    A=tolin(cv2.imread('../work/art.png')[...,::-1]); Y,X=np.mgrid[0:1440,0:2560].astype(f); s=np.clip((X-960)/560,0,1); g=np.exp(-(((X-1560)/760)**2+((Y-600)/560)**2)); l=A*(s*g)[...,None]*np.array([.95,.72,.46],f); l=cv2.resize(l,(1280,720),interpolation=cv2.INTER_AREA); save(.8*l+.25*cv2.GaussianBlur(l,(0,0),10),'light.webp',q=86)
    Image.fromarray(tos(A)).save('../out/art.webp',quality=88,method=6); print('art KB',os.path.getsize('../out/art.webp')//1024)


if __name__=='__main__': main()
