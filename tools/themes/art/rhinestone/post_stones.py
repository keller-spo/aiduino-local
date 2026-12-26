import sys; sys.path.insert(0,'.')
from post import *
a=load('st.raw',2560,1440); a=np.minimum(a,5); a=bloom(a,1.1,s=(3,12,44),k=(.22,.14,.07)); a=srgb(aces(a*.82))
r=np.random.default_rng(9); P=np.fromfile('stones.bin',np.float32).reshape(-1,5); big=P[P[:,2]>11]
for i in r.choice(len(big),26,replace=False): x,y,q=big[i,:3]; star(a,x-q*.2,y-q*.25,q*(2.2+1.6*r.random()),(1,.97,1),.95)
a=grain(a,.004); save(a,'stones.webp',90); save(a,'/tmp/w/st.png')
