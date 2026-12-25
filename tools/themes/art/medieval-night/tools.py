import torch, numpy as np, cv2
torch.set_num_threads(2); W='/home/claude/mn2/w/'
def lama(im,mask):
    "im uint8 RGB, mask uint8 (255 = invent this)"
    m=torch.jit.load(W+'big-lama.pt',map_location='cpu').eval(); h,w=mask.shape; H,Q=-(-h//8)*8,-(-w//8)*8
    a=cv2.copyMakeBorder(im,0,H-h,0,Q-w,cv2.BORDER_REFLECT); b=cv2.copyMakeBorder(mask,0,H-h,0,Q-w,cv2.BORDER_REFLECT)
    with torch.no_grad(): r=m(torch.from_numpy(a).permute(2,0,1)[None].float()/255,(torch.from_numpy(b)[None,None]>127).float())[0].permute(1,2,0).numpy()
    return np.clip(r*255,0,255).astype(np.uint8)[:h,:w]
def esr(im,name='RealESRGAN_x4plus.pth',tile=224,ov=56):
    "overlapping tiles, blended softly, so no tile border shows"
    from spandrel import ModelLoader
    net=ModelLoader(device='cpu').load_from_file(W+name).model.eval(); h,w=im.shape[:2]; x=torch.from_numpy(im.copy()).permute(2,0,1)[None].float()/255; out=np.zeros((h*4,w*4,3),np.float32); wt=np.zeros((h*4,w*4,1),np.float32)
    st=lambda n:sorted({min(k,max(0,n-tile)) for k in range(0,n,tile-ov)})
    with torch.no_grad():
        for y in st(h):
            for q in st(w):
                r=net(x[:,:,y:y+tile,q:q+tile])[0].permute(1,2,0).numpy(); a,b=r.shape[:2]
                f=lambda n:np.minimum(1,np.minimum(np.arange(n)+1,np.arange(n)[::-1]+1)/(ov*4-32)).clip(1e-4)
                z=np.clip(np.minimum(1,np.minimum(np.arange(a)+1,np.arange(a)[::-1]+1)/200.)-.12,1e-4,1)[:,None]*np.clip(np.minimum(1,np.minimum(np.arange(b)+1,np.arange(b)[::-1]+1)/200.)-.12,1e-4,1)[None]
                z=z[...,None].astype(np.float32); out[y*4:y*4+a,q*4:q*4+b]+=r*z; wt[y*4:y*4+a,q*4:q*4+b]+=z
    return np.clip(out/wt*255,0,255).astype(np.uint8)
