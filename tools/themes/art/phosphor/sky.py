import numpy as np, subprocess, sys
VX,VY,F=1500,690,1800.
def cloud(big,out,box,seed=3,gens=((13,.46),(8,.44),(4,.45)),keep=.75,bolts=None):
    if bolts: open('/tmp/bolt.txt','w').write('\n'.join('%f %f %f %f'%((x-VX)*z/F,-(y-VY)*z/F,z,q) for x,y,z,q in bolts))
    r_=np.random.default_rng(seed); P=[((x-VX)*z/F,-(y-VY)*z/F,z,r*z/F) for x,y,z,r in big]; al=list(P); gen=P
    for n,k in gens:
        new=[]
        for x,y,z,r in gen:
            for _ in range(n):
                d=r_.standard_normal(3); d/=np.linalg.norm(d); d[1]=abs(d[1])-.18; d[2]=-abs(d[2])*.8 if r_.random()<keep else d[2]; d/=np.linalg.norm(d); new.append((x+d[0]*r*.86,y+d[1]*r*.86,z+d[2]*r*.86,r*k*r_.uniform(.6,1.2)))
        al+=new; gen=new
    open('/tmp/cl.txt','w').write('\n'.join('%f %f %f %f'%p for p in al)); subprocess.run(['./cloud3','/tmp/cl.txt',out+'.raw',str(VX),str(VY),str(F)]+[str(b) for b in box]+(['/tmp/bolt.txt'] if bolts else []),check=True)
    a=np.fromfile(out+'.raw',np.float32).reshape(1440,2560,4); np.save(out,a[...,[0,1,3]]); return a
if __name__=='__main__':
    from PIL import Image
    if 'b' in sys.argv[1]:   # bank that rolls through the room
        big=[(2560,820,5.4,150),(2470,960,5.2,170),(2570,1080,5.1,190),(2330,1120,5.2,150),(2160,1190,5.2,120),(1980,1225,5.3,100),(1800,1230,5.3,92),(1620,1215,5.3,96),(1470,1165,5.4,104),(1340,1110,5.5,96),(1250,1160,5.5,92),(1160,1195,5.6,74),(1080,1212,5.6,60)]+[(x,1222+10*np.sin(x*.021)-(max(0,200-x)*.14),5.5+.2*np.sin(x*.013),52+14*np.sin(x*.05+1)+max(0,200-x)*.12) for x in range(1010,-140,-58)]
        cloud(big,'/tmp/bank',(-5.1,-2.3,4.3,.0155,560,205,130),7)
    if 'c' in sys.argv[1]:   # the rain cloud inside the block
        big=[(1760,352,5,62),(1850,318,5,74),(1950,300,5,80),(2045,318,5,70),(2120,350,5,54),(1690,378,5,42),(2180,376,5,38),(1900,366,4.95,66),(2010,366,4.95,62),(1630,392,5,27),(1800,380,4.95,50)]
        cloud(big,'/tmp/rainc',(.18,.62,4.55,.0058,330,170,150),5,((15,.46),(9,.44),(4,.42)))
    S=Image.new('L',(2560,1440)); a=np.load('/tmp/bank.npy'); b=np.load('/tmp/rainc.npy'); Image.fromarray((np.clip(a[...,0]*b[...,1]+b[...,0],0,1)**.7*255).astype(np.uint8)).save('/tmp/s.png')
