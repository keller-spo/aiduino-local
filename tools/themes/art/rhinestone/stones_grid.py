# The butterfly as a picture made of cells, like letters on a terminal: one stone per cell, row after row. Own work.
import numpy as np
W,H=2560,1440; P=1051.; CX,CY=1740,628; s=.0175
def wing(x,y):
    x=np.abs(x)
    def el(ax,ay,c,sn,rx,ry): dx,dy=x-ax,y-ay; return np.hypot((c*dx+sn*dy)/rx,(-sn*dx+c*dy)/ry)-1
    return np.minimum(np.minimum(el(.17,-.10,.82,-.57,.21,.145),el(.115,.115,.80,.60,.135,.098)),np.hypot(x/.020,y/.17)-1)
rng=np.random.default_rng(5); out=[]; t=-.22; c,sn=np.cos(t),np.sin(t); K=1690.
for j in range(-40,41):
    for i in range(-40,41):
        x=(i+.5-.5*(j%2))*s; y=(j+.5)*.88*s; m=wing(x,y)
        if m>=.03: continue
        k=0 if m>-.20 else 2 if m>-.40 else 3 if m>-.58 else 4 if m>-.76 else 5
        if abs(x)<.018: k=1
        # back to the picture (the old one turned the picture, not the butterfly)
        X=c*x+sn*y; Y=-sn*x+c*y; out.append((CX+X*K,CY+Y*K,s*K*.462,k,rng.uniform(0,6.28)))
F=np.array(out); q=200; base=[]
for i in range(-9,34):
    for j in range(-14,24):
        x,y=(i+j)*q/2,(j-i)*q/2+H/2
        if -20<x<W+20 and -20<y<H+20: base.append((x,y,9.5 if x>1000 else 5.5,0 if (i+j)%2 else 2,rng.uniform(0,6.28)))
B=np.array(base); e=np.array([np.min(np.hypot(F[:,0]-b[0],F[:,1]-b[1])-F[:,2])-b[2] for b in B]); A=np.concatenate([F,B[e>14]]); A.astype(np.float32).tofile('stones.bin'); print(len(A),F[:,2].max(),F[:,0].min(),F[:,0].max(),F[:,1].min(),F[:,1].max())
