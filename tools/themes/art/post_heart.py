import sys; sys.path.insert(0,'.')
from post import *
w,h=int(sys.argv[2]),int(sys.argv[3]); a=load(sys.argv[1],w,h); a=np.minimum(a,6); a=bloom(a,.9,k=(.3,.24,.28)); a=srgb(aces(a*float(sys.argv[4]))); a=grain(a,.006); save(a,sys.argv[5],85)
