"""Cut blossoms, buds and petals out of the picture, along their own black outline."""
import numpy as np,cv2,os
from PIL import Image
a=cv2.imread('../work/src4.png')[...,::-1]; OUT='../out/ui/'
def cut(poly,line=15,drop=(),minarea=250,seed=None,org=False):
    """drop: rectangles to leave out, as fractions of the first cut-out. seed: keep only the one piece of glass at this fraction"""
    if drop or seed: bb=cut(poly,line,(),minarea,None,True); fr=lambda x,y:(bb[0]+x*(bb[2]-bb[0]),bb[1]+y*(bb[3]-bb[1]))
    """poly in original pixel coordinates"""
    P=(np.array(poly,float)*4); x0,y0=np.maximum(P.min(0).astype(int)-30,0); x1,y1=P.max(0).astype(int)+30; c=a[y0:y1,x0:x1]; h,w=c.shape[:2]
    roi=np.zeros((h,w),np.uint8); cv2.fillPoly(roi,[(P-[x0,y0]).astype(np.int32)],1)
    b=cv2.GaussianBlur(c,(0,0),2).astype(np.float32); r,g,bl=b[...,0],b[...,1],b[...,2]; mx=b.max(-1)
    core=((g>.50*r)&(mx>52))|((r>118)&(g>34)&(g>bl*1.05))            # petals, gold, leaves, bark; and the orange-red calyx
    core=(core&(roi>0)).astype(np.uint8); core=cv2.morphologyEx(core,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(core); core=(s[l,4]>minarea)&(l>0); core=core.astype(np.uint8)
    for d in drop: (p,q),(r_,t)=fr(d[0],d[1]),fr(d[2],d[3]); core[int(max(q-y0,0)):int(t-y0),int(max(p-x0,0)):int(r_-x0)]=0
    if seed: sx,sy=fr(*seed); e=cv2.erode(core,np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(e); v=l[int(sy-y0),int(sx-x0)]; core=cv2.dilate((l==v).astype(np.uint8),np.ones((5,5),np.uint8)) if v else core
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*line+1,)*2); m=cv2.dilate(core,k); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23)))
    n,l,s,_=cv2.connectedComponentsWithStats(m); 
    if n>1: m=(l==1+s[1:,4].argmax()).astype(np.uint8)
    inv=1-m; n,l,s,_=cv2.connectedComponentsWithStats(inv); m=np.where((s[l,4]<9000)&(inv>0),1,m)                                # small holes
    # what is red between outline and edge becomes lead
    far=cv2.distanceTransform((1-core).astype(np.uint8),cv2.DIST_L2,5); c=c.astype(np.float32); f=np.clip((far-5)/5,0,1)[...,None]; c=c*(1-f)+np.array([6,4,5],np.float32)*f
    al=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)*2-.5,0,1); im=Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype(np.uint8)); bx=im.getbbox(); return (x0+bx[0],y0+bx[1],x0+bx[2],y0+bx[3]) if org else im.crop(bx)
R=dict(pair=[(26,1280),(60,1272),(116,1290),(118,1330),(150,1345),(158,1385),(140,1420),(134,1475),(110,1492),(50,1490),(42,1400),(24,1345)],
 six=[(465,1050),(540,1040),(615,1080),(600,1175),(540,1205),(470,1160)], cup=[(500,150),(635,150),(640,215),(596,254),(560,256),(505,225)], bud1=[(780,1000),(846,1062),(836,1118),(800,1100)], bud2=[(325,285),(378,330),(394,350),(340,335)],
 half=[(350,930),(415,928),(418,985),(392,1016),(362,995)], leaves=[(40,995),(228,1005),(232,1075),(200,1080),(110,1130),(40,1100)], twig=[(640,770),(700,690),(770,620),(845,560),(860,590),(845,690),(790,700),(740,780)],
 budtwig=[(385,840),(470,845),(530,920),(530,970),(410,940)], topleft=[(215,125),(330,130),(330,185),(270,240),(215,215)], fiv=[(490,1250),(640,1240),(640,1340),(560,1375),(490,1330)])
D=dict(pair=[(0,0,.15,.30),(.05,.42,.15,.50),(.68,.47,.82,.55)],six=[(.42,0,.63,.19),(0,.26,.09,.42),(.885,.36,1,.60),(.67,.81,.78,.96)],cup=[(.88,.34,1,.66)],half=[(.80,.47,1,.68)],leaves=[(.83,0,1,.30)],twig=[(.37,.36,.47,.48)],budtwig=[(.74,.28,1,.75)],
 topleft=[(.79,.36,1,.63),(.60,.75,.82,.95)],fiv=[(.56,0,.68,.10),(.70,0,.86,.10),(.79,.20,1,.48),(.54,.88,.64,1)])
def rel(k,fr): b=cut(R[k],org=True); return [((b[0]+x*(b[2]-b[0]))/4,(b[1]+y*(b[3]-b[1]))/4) for x,y in fr]
R['twig2']=rel('twig',[(.34,1.02),(.52,1.02),(1.02,.60),(1.02,-.02),(.86,-.02),(.80,.20),(.70,.38),(.62,.40),(.34,.93)])
def get(k): return cut(R[k],drop=D.get(k,()))
PET=[('six',(.53,.80)),('six',(.86,.62)),('fiv',(.45,.88)),('cup',(.10,.72))]
if __name__=='__main__':
    o=Image.new('RGB',(1900,1300),(70,90,80)); x=y=10; hh=0
    for k,p in R.items():
        i=get(k); i.save(f'../work/c_{k}.png'); j=i.resize((i.width*5//10,i.height*5//10),Image.LANCZOS)
        if x+j.width>1890: x=10;y+=hh+10;hh=0
        o.paste(j,(x,y),j); x+=j.width+14; hh=max(hh,j.height); print(k,i.size)
    for n_,(k,sd) in enumerate(PET): i=cut(R[k],seed=sd,line=13); i.save(f'../work/p_{n_}.png'); o.paste(i.resize((i.width//2,i.height//2)),(20+n_*200,1100),i.resize((i.width//2,i.height//2)))
    o.save('../work/t.png')
