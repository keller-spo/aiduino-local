"""4x enlargement with Real-ESRGAN (RRDBNet). python3 upscale.py IN OUT MODEL.pth BLOCKS [x0 y0 x1 y1]"""
import sys,time,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
from PIL import Image
class RDB(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__()
        for i in range(5): setattr(s,f'conv{i+1}',nn.Conv2d(n+i*g,g if i<4 else n,3,1,1))
    def forward(s,x):
        f=[x]
        for i in range(4): f.append(F.leaky_relu(getattr(s,f'conv{i+1}')(torch.cat(f,1)),.2,True))
        return s.conv5(torch.cat(f,1))*.2+x
class RRDB(nn.Module):
    def __init__(s): super().__init__(); s.rdb1,s.rdb2,s.rdb3=RDB(),RDB(),RDB()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class Net(nn.Module):
    def __init__(s,nb):
        super().__init__(); c=lambda a,b:nn.Conv2d(a,b,3,1,1); s.conv_first=c(3,64); s.body=nn.Sequential(*[RRDB() for _ in range(nb)]); s.conv_body=c(64,64); s.conv_up1=c(64,64); s.conv_up2=c(64,64); s.conv_hr=c(64,64); s.conv_last=c(64,3)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f)); L=lambda t:F.leaky_relu(t,.2,True)
        for u in (s.conv_up1,s.conv_up2): f=L(u(F.interpolate(f,scale_factor=2,mode='nearest')))
        return s.conv_last(L(s.conv_hr(f)))
im=Image.open(sys.argv[1]).convert('RGB'); 
if len(sys.argv)>5: im=im.crop(tuple(map(int,sys.argv[5:9])))
torch.set_num_threads(2); n=Net(int(sys.argv[4])); n.load_state_dict(torch.load(sys.argv[3],weights_only=True)['params_ema']); n.eval().to(memory_format=torch.channels_last)
a=torch.from_numpy(np.array(im)).float().permute(2,0,1)[None]/255; H,W=a.shape[2:]; T,P=160,12; out=np.zeros((H*4,W*4,3),np.uint8); a=F.pad(a,(P,P,P,P),mode='reflect'); t0=time.time()
with torch.inference_mode():
    for y in range(0,H,T):
        for x in range(0,W,T):
            h,w=min(T,H-y),min(T,W-x); r=n(a[:,:,y:y+h+2*P,x:x+w+2*P].to(memory_format=torch.channels_last))[0,:,P*4:(P+h)*4,P*4:(P+w)*4]; out[y*4:(y+h)*4,x*4:(x+w)*4]=(r.clamp(0,1)*255+.5).byte().permute(1,2,0).numpy()
        print(f'{(y+T)/H:.0%} {time.time()-t0:.0f}s',flush=True)
Image.fromarray(out).save(sys.argv[2])
