import numpy as np,cv2,sys
CW,CH,OX,OY=4960,2640,1200,1800
s=np.fromfile('sky.raw',np.float32).reshape(CH,CW,3); s=cv2.GaussianBlur(s,(0,0),2.2)
b=sum(cv2.resize(cv2.GaussianBlur(cv2.resize(s,(CW//8,CH//8),interpolation=cv2.INTER_AREA),(0,0),k/8),(CW,CH),interpolation=cv2.INTER_CUBIC)*w for k,w in ((18,.30),(70,.24),(220,.20)))
s=s*.62+b; k=1/np.percentile(s[OY:OY+690,OX+1100:OX+2560].max(2),99.5); s*=k*.95
y=(np.arange(CH)-OY)/690.; v=np.clip(1-y,0,1)[:,None,None]; s+=np.array([.0042,.0100,.0230])*v+np.array([.0150,.0260,.0420])*(1-v)**1.6; s.astype(np.float32).tofile('sky2.raw'); print(s.max())
o=s[OY:OY+700,OX:OX+2560]*1.25; o=o*(2.51*o+.03)/(o*(2.43*o+.59)+.14); cv2.imwrite('/tmp/w/z.png',cv2.resize((np.clip(o,0,1)**(1/2.2)*255)[...,::-1].astype(np.uint8),(1600,438),interpolation=3))
