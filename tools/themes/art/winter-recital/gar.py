from paint_all import *
from PIL import Image
u8=lambda t:(np.clip(t,0,1)*255+np.random.default_rng(2).random(t.shape)*.9).clip(0,255).astype('u1')
def sprite(f,box,name,size=None):
    b=f(np.zeros((H,W,3),'f4'));w=f(np.ones((H,W,3),'f4'));a=np.clip(1-(w-b).mean(2,keepdims=True),0,1);c=np.where(a>.01,b/np.maximum(a,.01),0);n=1+(NF[...,None]-.5)*.10
    x0,y0,x1,y1=box;im=Image.fromarray(u8(np.concatenate([c*n,a],2))[y0:y1,x0:x1],'RGBA')
    if size:im=im.resize(size,Image.LANCZOS)
    im.save('site/'+name+'.webp',quality=92,method=6)
os.makedirs('site',exist_ok=True)
import random as rd
import random as rd
def gar(o):
    import paint_all as p_;q=p_.R=rd.Random(12);pt=[(40+2380*i/210,92+7*math.sin(i/9)+4*math.sin(i/3.1)) for i in range(211)]
    for col,n in((INK,7),(hx('#3f4644'),5),(hx('#5a615c'),2)):
        A=L()
        for x,y in pt:
            for _ in range(n):sprig(A,x+q.uniform(-8,8),y+q.gauss(0,7),q.choice([0,math.pi])+q.uniform(-.9,.9),q.uniform(20,42),w_,8,1.9)
        o=lay(o,A.arr()[1][...,0],col,.12,NF,.5)
    return foliage(o,pt,40,1,.75,.34,.10)
sprite(gar,(0,30,2460,170),'garland',(1640*3//2,140))
