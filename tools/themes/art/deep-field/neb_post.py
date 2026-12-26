import sys; sys.path.insert(0,'.')
from post import *
W,H=int(sys.argv[1]),int(sys.argv[2]); k=W/2560; a=load('n.raw',W,H); a=bloom(a,.8,k=(.35,.25,.25))
for x,y,r,c,s in [(1500,250,150,(1.,.85,.7),1.3),(2180,420,90,(1.,.8,.62),.9),(1240,640,70,(.75,.85,1.),.8),(1960,180,60,(.7,.85,1.),.8),(980,300,55,(.6,.8,1.),.7),(2400,880,80,(.8,.9,1.),.8)]: star(a,x*k,y*k,r*k,c,s)
a=srgb(aces(a*1.25)); a=grain(a,.006); save(a,sys.argv[3],86)
