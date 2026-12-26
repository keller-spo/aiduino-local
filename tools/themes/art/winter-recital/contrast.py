import json,numpy as np,cv2
C=json.load(open('colours.json'));a=cv2.imread('art.png')[86:1096,55:950,::-1].astype('f4')/255
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);lum=lambda x:(lin(x)*np.array([.2126,.7152,.0722])).sum(-1)
A=cv2.blur(lum(a).astype('f4'),(9,9))
for k in('text','comment','keyword','type','call','string','number'):
    L=lum(np.array([int(C[k][i:i+2],16) for i in(1,3,5)])/255);print(k,'worst %.1f  typical %.1f'%((L+.05)/(A.max()+.05),(L+.05)/(np.median(A)+.05)))
