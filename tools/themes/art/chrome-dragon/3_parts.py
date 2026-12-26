"""Web parts: dragon layer, gleam mask, airbrushed chrome frame and buttons, star shapes. All at 2x."""
import cv2, numpy as np, math; from PIL import Image; import cairocffi as C
W_='/home/claude/cd/w/'; A='/home/claude/cd/ui/assets/'; sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
c=cv2.imread(W_+'cut.png',cv2.IMREAD_UNCHANGED).astype(np.float32); H,W=c.shape[:2]
# the whisker: one clean red
y0,y1,x0,x1=250+2*236,250+2*372,650+2*88,650+2*131; b=c[y0:y1,x0:x1]; m=(b[...,3]>0)&(b[...,2]>b[...,1]*1.12)&(b[...,2]>70); b[m,:3]=(44,38,214)
Image.fromarray(c[...,[2,1,0,3]].astype(np.uint8)).save(A+'dragon.webp',quality=91,method=6); g=cv2.imread(W_+'chrome.png',0); g=cv2.resize(g,(W//2,H//2),interpolation=cv2.INTER_AREA); z=np.zeros((*g.shape,4),np.uint8); z[...,3]=g; Image.fromarray(z).save(A+'gleam-mask.webp',quality=70); print('layer',W,H)
def mask(w,h,f):
    s=C.ImageSurface(C.FORMAT_A8,w,h); k=C.Context(s); k.scale(2,2); f(k); k.fill(); s.flush(); return np.frombuffer(bytes(s.get_data()),np.uint8).reshape(h,s.get_stride())[:,:w].astype(np.float32)/255
def rr(k,x,y,w,h,r): k.new_sub_path(); k.arc(x+w-r,y+r,r,-math.pi/2,0); k.arc(x+w-r,y+h-r,r,0,math.pi/2); k.arc(x+r,y+h-r,r,math.pi/2,math.pi); k.arc(x+r,y+r,r,math.pi,1.5*math.pi); k.close_path()
P_=[-1,-.72,-.40,-.12,.10,.30,.42,.60,.80,1]; COL=np.array([(150,170,188),(74,92,112),(26,34,46),(8,11,18),(14,20,30),(120,138,155),(250,252,253),(232,238,242),(92,110,130),(30,40,56)],np.float32)      # the picture's own bands: steel, black, hard white
lut=lambda t:np.stack([np.interp(t,P_,COL[:,i]) for i in range(3)],-1)
def tube(outer,inner,width,ink=1.3):
    "a half-round chrome rod between two outlines, with an ink line on both sides"
    band=np.clip(outer-inner,0,1); do=cv2.distanceTransform((outer>.5).astype(np.uint8),cv2.DIST_L2,5)/2; t=np.clip(do/width,0,1)*2-1; s=cv2.GaussianBlur(do,(0,0),2.2); gx,gy=cv2.Sobel(s,cv2.CV_32F,1,0),cv2.Sobel(s,cv2.CV_32F,0,1); n=np.hypot(gx,gy)+1e-6; nx,ny=-gx/n*-t,-gy/n*-t; k=nx*-.34+ny*-.94; rgb=lut(np.clip(k*1.02,-1,1)); e=np.minimum(do,width-do); rgb=rgb*sm(ink*.55,ink*1.15,e)[...,None]+np.array([5,9,18])*(1-sm(ink*.55,ink*1.15,e)[...,None]); return rgb,band
def save(n,rgb,a): Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(a,0,1)*255]).astype(np.uint8)).save(A+n+'.webp',quality=94,method=6)
S=160; w=8.5; Q=S*2+8; rgb,a=tube(mask(Q,Q,lambda k:rr(k,2,2,S,S,22)),mask(Q,Q,lambda k:rr(k,2+w,2+w,S-2*w,S-2*w,22-w)),w); save('frame',rgb[4:-4,4:-4],a[4:-4,4:-4])
# round button: chrome ring, dark glass inside
B=50; ci=lambda r:(lambda k:k.arc(25,25,r,0,2*math.pi)); Y,X=np.mgrid[0:108,0:108]/2.-2
for n,cols,hl in (('button',((58,26,10,40),(80,38,16,62),(106,58,27,92)),(70,84,98)),('button-red',((255,226,176,250),(74,34,14,58),(40,12,6,14)),(0,90,70))):
    o,i=mask(108,108,lambda k:k.arc(27,27,24.5,0,2*math.pi)),mask(108,108,lambda k:k.arc(27,27,18,0,2*math.pi)); rgb,a=tube(o,i,6.5,1.2); q=np.clip((Y-7)/36,0,1); glass=np.stack([np.interp(q,[0,.42,.5,1],v) for v in cols],-1); gl=np.exp(-(((X-25)/15)**2+((Y-14)/5.5)**2)); glass=glass+gl[...,None]*np.array(hl); rgb=rgb*(1-i[...,None])+glass*i[...,None]; save(n,rgb,o)
# four-point stars, leaning like the ones in the picture
def star(k,cx,cy,R,waist,rot,long=1.18):
    k.save(); k.translate(cx,cy); k.rotate(math.radians(rot)); p=[(0,-R*long),(R,0),(0,R*long),(-R,0)]; k.move_to(*p[0])
    for j in range(4): a_,b_=p[j],p[(j+1)%4]; d=((a_[0]+b_[0]),(a_[1]+b_[1])); u=waist; k.curve_to(a_[0]*.30+d[0]*u,a_[1]*.30+d[1]*u,b_[0]*.30+d[0]*u,b_[1]*.30+d[1]*u,*b_)
    k.close_path(); k.restore()
def stars(n,w,R,waist,core,ink):
    r_=mask(w*2,w*2,lambda k:star(k,w/2,w/2,R,waist,-9)); c_=mask(w*2,w*2,lambda k:star(k,w/2,w/2,R*core,waist*.8,-9)); o_=mask(w*2,w*2,lambda k:star(k,w/2,w/2,R+ink*1.6,waist+.03,-9)); o_=np.maximum(o_,cv2.GaussianBlur(r_,(0,0),ink)*1.7 if ink else 0).clip(0,1); rgb=np.array([5,9,18])*(1-r_[...,None])+np.array([252,30,6])*r_[...,None]; rgb=rgb*(1-c_[...,None])+np.array([226,190,10])*c_[...,None]; save(n,rgb,o_ if ink else r_)
stars('star-big',104,44,.10,.62,0)
