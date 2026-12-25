# Places the stones of the butterfly along its outline, row after row, like somebody would do it by hand. Own work.
import numpy as np,cv2
W,H=2560,1440; S=2
def bez(pts,n=60):
    out=[]; 
    for a,b,c,d in pts:
        t=np.linspace(0,1,n)[:,None]; a,b,c,d=map(np.array,(a,b,c,d)); out.append((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d)
    return np.concatenate(out)
up=bez([((.02,-.09),(.06,-.36),(.30,-.66),(.66,-.66)),((.66,-.66),(.90,-.655),(.92,-.50),(.84,-.33)),((.84,-.33),(.76,-.13),(.52,.005),(.02,.02))])
lo=bez([((.02,.02),(.26,.03),(.60,.06),(.625,.25)),((.625,.25),(.64,.42),(.49,.47),(.38,.44)),((.38,.44),(.385,.54),(.35,.66),(.285,.665)),((.285,.665),(.235,.58),(.235,.47),(.17,.36)),((.17,.36),(.11,.26),(.04,.12),(.02,.02))])
cx,cy,sc,rot=1815,705,770,-.20
def put(p,flip): 
    p=p*np.array([flip*1.,1.]); 
    if flip<0: p=p*np.array([.93,1.0])           # seen a little from the side
    c,s=np.cos(rot),np.sin(rot); return np.stack([cx+sc*(c*p[:,0]-s*p[:,1]),cy+sc*(s*p[:,0]+c*p[:,1])],1)
stones=[]  # x y r kind turn
rng=np.random.default_rng(4)
def rows(poly,first,layers):
    m=np.zeros((H*S,W*S),np.uint8); cv2.fillPoly(m,[np.round(poly*S).astype(np.int32)],255,cv2.LINE_AA); d=cv2.distanceTransform((m>127).astype(np.uint8),cv2.DIST_L2,5)/S; at=0
    for r,kind in layers:
        lev=at+r; at+=2*r+1.5; k=(d>=lev).astype(np.uint8); cs,_=cv2.findContours(k,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            c=c[:,0].astype(float)/S; 
            if len(c)<8*S: continue
            c=np.concatenate([c,c[:1]]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; n=max(1,int(round(L[-1]/(2*r+1.2)))); 
            if L[-1]<2.2*r: continue
            for q in np.arange(n)/n*L[-1]: 
                x,y=np.interp(q,L,c[:,0]),np.interp(q,L,c[:,1]); stones.append((x,y,r,kind,rng.uniform(0,6.28)))
A=[(16.5,0),(9,2),(14,2),(10,3),(15,3),(10,3),(16,4),(11,4),(17,5),(11,4),(17,5),(12,5),(17,5),(12,5),(17,5),(12,5)]
for f in (1,-1): rows(put(up,f),0,A); rows(put(lo,f),0,[(14.5,0),(9,2),(13,2),(9,3),(14,3),(10,4),(15,4),(10,5),(15,5),(11,5),(15,5)])
# body: a row of big ones, feelers of small ones
for i,t in enumerate(np.linspace(-.205,.29,11)):
    r=[13,16,19,20,20,19,17,15,13,11,9][i]; p=put(np.array([[0.,t]]),1)[0]; stones.append((p[0],p[1],r,6,rng.uniform(0,6.28)))
for f in (1,-1):
    c=put(bez([((.0,-.23),(.02,-.40),(.10,-.52),(.21,-.60))],200),f); L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    for q in np.arange(12,L[-1]-14,15.5): stones.append((np.interp(q,L,c[:,0]),np.interp(q,L,c[:,1]),6.4,0,rng.uniform(0,6.28)))
    stones.append((c[-1,0],c[-1,1],13,4,.3))
# drop stones that lie on others
keep=[]; order=sorted(range(len(stones)),key=lambda i:(stones[i][3]!=6,stones[i][3]!=0,-stones[i][2])); P=np.array(stones)
for i in order:
    s=P[i]; 
    if keep:
        K=P[keep]; e=np.hypot(K[:,0]-s[0],K[:,1]-s[1])-K[:,2]-s[2]
        if e.min()<-1.2: continue
    keep.append(i)
P=P[keep]
# fill the holes that are left with small ones
m=np.zeros((H,W),np.uint8); 
for f in (1,-1): cv2.fillPoly(m,[np.round(put(up,f)).astype(np.int32)],255); cv2.fillPoly(m,[np.round(put(lo,f)).astype(np.int32)],255)
m=cv2.erode(m,np.ones((9,9),np.uint8)); free=m.copy()
for x,y,r,*_ in P: cv2.circle(free,(int(x),int(y)),int(r),0,-1)
extra=[]
while True:
    d=cv2.distanceTransform((free>0).astype(np.uint8),cv2.DIST_L2,5); _,v,_,at=cv2.minMaxLoc(d)
    if v<4.4: break
    r=min(v,8.5)-.3; extra.append((at[0],at[1],r,3 if len(extra)%2 else 2,rng.uniform(0,6.28))); cv2.circle(free,at,int(round(r+1)),0,-1)
P=np.concatenate([P,np.array(extra)]) if extra else P
# the quilting: one stone where the seams meet
q=236; base=[]
for i in range(-8,30):
    for j in range(-12,20):
        x,y=(i+j)*q/2,(j-i)*q/2+H/2; 
        if 1010<x<W+20 and -20<y<H+20: base.append((x,y,11.5 if x>1250 else 8.,0 if (i+j)%2 else 2,rng.uniform(0,6.28)))
B=np.array(base); e=np.array([np.min(np.hypot(P[:,0]-b[0],P[:,1]-b[1])-P[:,2])-b[2] for b in B]); P=np.concatenate([P,B[e>14]]); P.astype(np.float32).tofile('stones.bin'); print(len(P))
