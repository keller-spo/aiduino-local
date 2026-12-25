"""worst-case contrast of every code colour against the part of the picture that lies under the text"""
import json,sys,numpy as np,cv2
a=cv2.imread('../work/art.png')[...,::-1].astype(np.float32)/255; lin=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); L=lin@np.array([.2126,.7152,.0722],np.float32)
L=cv2.blur(L,(5,5)); z=L[215:1225,60:985]; print('luminance under code: median %.4f  99%% %.4f  99.9%% %.4f max %.4f'%(np.median(z),*np.quantile(z,(.99,.999)),z.max()))
for k,c in json.load(open(sys.argv[1]))['code'].items():
    r=np.array([int(c[i:i+2],16) for i in (1,3,5)])/255; r=np.where(r<=.04045,r/12.92,((r+.055)/1.055)**2.4); l=r@np.array([.2126,.7152,.0722])
    print(f'{k:8} {c}  typical {(l+.05)/(np.median(z)+.05):5.2f}   worst 1% {(l+.05)/(np.quantile(z,.99)+.05):5.2f}   worst 0.1% {(l+.05)/(np.quantile(z,.999)+.05):5.2f}')
