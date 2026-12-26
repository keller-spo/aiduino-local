import numpy as np, subprocess
VX,VY,F=1500,690,1800.
def cloud(big=None,seed=3):
    "big billows by hand (picture px, depth, radius px), three generations of smaller ones on their upper side"
    big=big or [(1930,960,4.9,240),(2130,760,4.8,215),(2090,560,4.9,140),(2210,440,4.9,95),(2420,800,4.5,250),(2570,560,4.5,170),(1700,1080,5.1,175),(1500,1150,5.3,125),(1800,740,5.1,120),(2340,1110,5.0,300),(1960,1220,5.0,230),(2560,1000,5.0,260),
         (1340,1175,5.3,112),(1215,1200,5.4,88)]+[(x,1222+14*np.sin(x*.021)-(max(0,260-x)*.16),5.45+.25*np.sin(x*.013),66+16*np.sin(x*.05+1)+max(0,260-x)*.16) for x in range(1130,-160,-72)]
    r_=np.random.default_rng(seed); P=[((x-VX)*z/F,-(y-VY)*z/F,z,r*z/F) for x,y,z,r in big]; al=list(P); gen=P
    for g,(n,k) in enumerate(((13,.46),(8,.44),(4,.45))):
        new=[]
        for x,y,z,r in gen:
            for _ in range(n):
                d=r_.standard_normal(3); d/=np.linalg.norm(d); d[1]=abs(d[1])*1.0-.18; d[2]=-abs(d[2])*.8 if r_.random()<.75 else d[2]; d/=np.linalg.norm(d); q=r*k*r_.uniform(.65,1.15); new.append((x+d[0]*r*.86,y+d[1]*r*.86,z+d[2]*r*.86,q))
        al+=new; gen=new
    open('/tmp/cl.txt','w').write('\n'.join('%f %f %f %f'%p for p in al)); subprocess.run(['./cloud','/tmp/cl.txt','/tmp/cl.out',str(VX),str(VY),str(F)],check=True)
    return np.fromfile('/tmp/cl.out',np.float32).reshape(720,1280,3)
if __name__=='__main__':
    from PIL import Image
    c=cloud(); np.save('/tmp/cloud.npy',c); Image.fromarray((np.clip(c[...,0],0,1)**.7*255).astype(np.uint8)).save('/tmp/s1.png')
    subprocess.run(['./vol','land','/tmp/la.out','1480','880','1150'],check=True); l=np.fromfile('/tmp/la.out',np.float32).reshape(720,1280,6); np.save('/tmp/land.npy',l); Image.fromarray((np.clip(np.where(l[...,1]>0,np.maximum(l[...,0],0),0),0,1)**.7*255).astype(np.uint8)).save('/tmp/s2.png')
    S=Image.new('L',(1280,1440)); S.paste(Image.open('/tmp/s1.png'),(0,0)); S.paste(Image.open('/tmp/s2.png'),(0,720)); S.save('/tmp/s.png')
