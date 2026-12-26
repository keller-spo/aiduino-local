"""The owner's picture stands on the right of the window at full strength. Left of it the same room goes on:
shelf, counter, table corner and shadow follow the lines of the picture; colours at the seam are measured, not guessed."""
import numpy as np,cv2
import ink as K
from ink import *
KW=W/1920.; PS,PX,PY=.87,1920-1169*.87,430.                          # picture scale and place, in window px
S=PS*KW; X0=PX*KW
def P(x,y): return (X0+x*S,(y-PY)*S)
def L(*q): return [P(*a) for a in q]
def picture():
    up=cv2.imread('../work/up4.png')[...,::-1].astype(f)/255; o=cv2.imread('../work/orig.png')[...,::-1].astype(f)/255
    M=np.float32([[S/4,0,X0],[0,S/4,-PY*S]]); a=cv2.warpAffine(cv2.GaussianBlur(up,(0,0),1.1),M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
    b=cv2.warpAffine(o,np.float32([[S,0,X0],[0,S,-PY*S]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT_101); return a*.80+b*.20
def prof(pic):
    """colour of the picture along its left edge, by picture row"""
    ys=np.arange(431,1556); c=int(X0)+3; col=np.median(pic[:,c:c+9],1); return ys,np.stack([np.interp((ys-PY)*S,np.arange(H),cv2.GaussianBlur(col,(1,0),0,sigmaY=2)[:,i]) for i in range(3)],1)
def main():
    pic=picture(); ys,pc=prof(pic); at=lambda y:pc[int(np.clip(round(y),431,1555))-431].astype(f); xi=(XX-X0)/S; yi=YY/S+PY
    def along(y): return np.stack([np.interp(y,ys,pc[:,i]) for i in range(3)],-1).astype(f)
    good=(ys>1012)&(ys<1387)&~((ys>1116)&(ys<1162))&~((ys>1208)&(ys<1256)); tc=np.stack([np.poly1d(np.polyfit(ys[good],pc[good,i],3))(np.clip(ys,1012,1387)) for i in range(3)],1)
    def table(y): return np.stack([np.interp(y,ys,tc[:,i]) for i in range(3)],-1).astype(f)
    new(WARM); E=-470                                                                                             # the lit shelf ends here
    paint(mask([L((-1100,300),(4,300),(4,1100),(-1100,1100))]),lin(P(-900,0),P(0,0),(0,C('#0b0c1c')),(.45,C('#1a1f5a')),(1,at(434)*.0+np.array([.176,.200,.44],f))))
    top=lambda x,a,b:a+b*x
    # light through the high window, a hard wedge on the wall
    paint(mask([L((-1040,560),(-560,420),(-560,560),(-1040,730))]),C('#28338f'),.75); paint(mask([L((-1040,790),(-560,610),(-560,660),(-1040,850))]),C('#28338f'),.60)
    # niche
    paint(mask([L((4,443),(E,top(E,443,.317)),(E,900),(4,900))]),BLK); g=lambda x:465+.37*x; ni=mask([L((4,g(4)),(-300,g(-300)),(-300,g(-300)-40),(E,300),(E,900),(4,900))]); t=np.clip((yi-np.maximum(465+.37*xi,330))/235,0,1)
    col=along(np.clip(465+t*235+0*yi,465,700)); low=along(np.clip(yi,700,872)); k=sm(690,715,yi)[...,None]; nc=col*(1-k)+np.array([.115,.105,.03],f)*k; bg=np.exp(-((yi-800)/62)**2)*sm(690,760,yi); paint(ni,nc); paint(ni,C('#b9b531'),(bg*(.55*np.exp(-((xi+85)/60)**2)+.62*np.exp(-((xi+235)/75)**2)+.35*np.exp(-((xi+375)/50)**2))).astype(f)); del low
    paint(mask([L((4,430+.307*4),(E-14,430+.307*(E-14)),(E-14,900),(E,900),(E,443+.317*E),(4,443+.317*4))]),ramp(np.clip(-xi/500,0,1),(0,at(436)),(1,C('#2f49c0')))) 
    paint(mask([L((E-14,250),(E-86,225),(E-86,1000),(E-14,1000))]),lin(P(E-86,0),P(E-14,0),(0,BLK),(1,WARM)))
    # bottles, by hand
    r=np.random.default_rng(12)
    for x,h,w,lab in ((-29,142,16,'y'),(-66,128,15,'b'),(-101,150,14,None),(-142,122,18,'y'),(-186,146,15,None),(-223,130,16,'b'),(-262,150,14,'y'),(-305,126,17,None),(-346,140,15,'y'),(-385,132,15,'b')):
        b=876-.045*x; pr=np.array([(w,0),(w,h*.56),(w*.80,h*.64),(w*.38,h*.71),(w*.34,h*.97),(w*.40,h*.975),(w*.40,h)]); q=L(*[(x-a,b-c) for a,c in pr],*[(x+a,b-c) for a,c in pr[::-1]]); m=mask([q]); paint(m,BLK); u=(xi-x)/w; body=(yi>b-h*.60)*1.
        paint(m*np.clip((.09-np.abs(u+.80))*18,0,1)*body,C('#8aa03a'),.85); paint(m*np.clip((.07-np.abs(u-.78))*18,0,1)*body,C('#6fa6d8'),.8); neck=(yi<b-h*.74)*1.; paint(m*neck*np.clip((.10-np.abs(u+.20))*14,0,1),C('#7fb4e6') if lab=='b' else C('#a9b248'),.9)
        if lab: lc=C('#aaa42c') if lab=='y' else C('#4a6cc4'); lm=m*(np.abs(u)<.86)*(yi>b-h*.46)*(yi<b-h*.10); paint(lm,lc*(1-.35*np.abs(np.clip(u,-1,1)))[...,None]); stroke([L((x-w*.55,b-h*q_),(x+w*r.uniform(.2,.6),b-h*q_)) for q_ in (.38,.31,.20)],1.6,BLK,.75)
    # counter: ledge, black groove, soot, panel
    paint(mask([L((4,876),(-1100,876+.045*1100),(-1100,1400),(4,1400))]),along(np.clip(yi+.07*xi,878,905))); paint(mask([L((4,909),(-1100,909+.10*1100),(-1100,1500),(4,1500))]),BLK); paint(mask([L((4,918),(-1100,918+.10*1100),(-1100,1500),(4,1500))]),along(np.clip(yi+.095*xi,922,948)))
    for a,b in ((4,-318),(-346,-740),(-768,-1100)): paint(mask([L((a,953-.09*a),(b,953-.09*b),(b,1300),(a,1300))]),along(np.clip(yi+.09*xi,956,1008))*(1-.70*sm(1020,1240,yi))[...,None])
    paint(mask([L((-1100,1262),(4,1160),(4,1700),(-1100,1700))]),lin(P(-300,1180),P(-420,1500),(0,C('#0c0d20')),(1,BLK)))
    # the table comes to its corner
    tip=(-322,1040); tb=mask([np.vstack([L((4,1012)),bez(P(-270,1034),P(-322,1038),P(-326,1052),P(-300,1081)),L((4,1397))])]); prf=table(yi); paint(tb,prf); 
    low=mask([np.vstack([bez(P(-270,1034),P(-322,1038),P(-326,1052),P(-300,1081)),L((4,1397),(4,1406),(-302,1091)),bez(P(-309,1084),P(-332,1058),P(-327,1037),P(-270,1034))])])*(1-tb); paint(low,BLK)
    paint(mask([L((4,1224),(-101,1283),(-112,1277),(-117,1271),(4,1238+0))])*0+mask([L((4,1221),(-117,1277),(-104,1288),(4,1237))])*tb,at(1231))
    ext=np.clip(K.img.copy(),0,1)
    edge=sm(-1.5,4.5,xi)[...,None]; c=int(X0)+4; dif=cv2.GaussianBlur(np.median(pic[:,c+1:c+7],1)-np.median(ext[:,c-7:c-2],1),(1,0),0,sigmaY=6)[:,None]; rw=np.arange(H)/S+PY; bad=np.clip(sm(1100,1112,rw)*(1-sm(1160,1172,rw))+sm(1200,1210,rw)*(1-sm(1254,1264,rw))+sm(1372,1380,rw),0,1); dif=np.clip(dif,-.16,.16)*(1-bad)[:,None,None].astype(f); ext=np.clip(ext+dif*(np.exp(-np.maximum(-xi,0)/55)*(xi<6))[...,None],0,1); out=ext*(1-edge)+pic*edge
    # the light falls off towards the code; the cocktail glass itself stays bright
    t=np.where(xi<38,sm(-150,165,xi),0); t38=float(sm(-150,165,np.float32(38))); t=np.where(xi>=38,t38+(1-t38)*sm(38,92,xi),t)[...,None]; lo=np.array([.23,.23,.32],f); out=out*(lo+(1-lo)*t)
    kb=mask([L((60,1556),(156.5,1556),(194,1595),(60,1595))]); out=out*(1-kb[...,None])+BLK*kb[...,None]
    # the picture itself steps back only a little in the last centimetre before the code
    r=np.random.default_rng(5); n=cv2.GaussianBlur(r.standard_normal((H,W)).astype(f),(0,0),1.0); n/=n.std(); l=out.max(-1); w=.60; out=np.clip(out+(n*(.004+.014*np.sqrt(np.clip(l,0,1)))*w)[...,None],0,1)
    cv2.imwrite('../work/full.png',(out*255+.5).astype(np.uint8)[...,::-1])
if __name__=='__main__': main()
