import sys; sys.path.insert(0,'.')
from post import *
f,w,h,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; a=load(f,w,h); a=np.minimum(a,4); a=bloom(a,1.2,k=(.10,.08,.08)); a=np.where(a<.88,a,.88+.12*(1-np.exp(-(a-.88)/.12))); a=srgb(a); a=grain(a,.003); save(a,o,90)
