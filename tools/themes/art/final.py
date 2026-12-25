import sys; sys.path.insert(0,'.')
from post import *
f=sys.argv[1]; e,t,k,g,q={'gears':(1.15,.9,(.25,.2,.2),.005,84),'jelly':(1.2,.35,(.45,.45,.5),.006,84),'aurora':(1.35,.5,(.25,.25,.3),.005,84),'desk':(1.3,.9,(.3,.28,.28),.005,85),'concrete':(.60,1.,(.1,.1,.1),.004,82),'island':(.62,.9,(.28,.24,.24),.005,84),'corridor':(1.7,.9,(.28,.24,.24),.012,82)}[f]
a=load(f+'.raw',2560,1440); a=np.minimum(a,6); a=bloom(a,t,k=k); a=srgb(aces(a*e)); a=grain(a,g); save(a,f+'.webp',q)
