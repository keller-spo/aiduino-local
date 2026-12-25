import sys; sys.path.insert(0,'.')
from post import *
w,h=2560,1440; a=load('h_full.raw',w,h); a=np.minimum(a,6); a=bloom(a,.9,k=(.3,.24,.28)); a=np.power(aces(a*np.array([1.0,.84,1.04],np.float32)*1.02),1.12); a=srgb(a)
for x,y,r,k in [(1392,345,120,1.),(1405,160,60,.8),(1960,175,70,.9),(1200,485,46,.7),(1720,700,60,.6),(2075,370,60,.7),(1480,1215,60,.8),(2230,905,54,.7)]: star(a,x,y,r,(1.,.86,.98),k)
a=grain(a,.006); save(a,'hc2.webp',85)
