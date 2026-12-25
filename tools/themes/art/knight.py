import sys; sys.path.insert(0,'.')
from post import *
import cairosvg
W,H=int(sys.argv[1]),int(sys.argv[2]); a=load('k.raw',W,H); a=bloom(a,.7,k=(.30,.26,.26)); a=srgb(aces(a*1.02)); k=W/2560
X=np.linspace(-1,1,W,dtype=np.float32); Y=np.linspace(-1,1,H,dtype=np.float32)[:,None]; a*=(1-.22*(X*X*.7+Y*Y*.6))[...,None]
# the rock he stands on
rng=np.random.default_rng(3); xs=np.arange(W)/k; line=np.full(W,1e4,np.float32); c=1380
for i,x in enumerate(xs):
    d=abs(x-c)/330; line[i]=1012+260*max(0,d-.22)**1.25+14*np.sin(x*.021)+9*np.sin(x*.057+1)+5*np.sin(x*.13)
yy=np.arange(H)[:,None]/k; m=np.clip((yy-line[None,:])*k,0,1).astype(np.float32); depth=np.clip((yy-line[None,:])/260,0,1); n=cv2.resize(rng.random((H//10,W//5)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); n2=cv2.resize(rng.random((H//40,W//24)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
rock=np.stack([.115+0*n,.085+0*n,.062+0*n],-1)*(.35+.6*n[...,None]*n2[...,None]+.55*n2[...,None])*(1-.75*depth[...,None]); edge=np.exp(-np.maximum(0,(yy-line[None,:]))/7)*np.clip((X[None,:]*0+1),0,1); rock+=edge[...,None]*np.array([.34,.27,.20])*.55*(.3+.9*n[...,None])
a=a*(1-m[...,None])+rock*m[...,None]
# grass on it
img=(np.clip(a,0,1)*255).astype(np.uint8).copy()
for i in range(700):
    x=c+rng.normal(0,300); q=int(np.clip(x*k,0,W-1)); y=line[q]+rng.uniform(0,10); h=rng.uniform(8,34); l=rng.uniform(-12,16); s=rng.uniform(.3,1); col=(int(46*s+10),int(44*s+8),int(26*s+6)); cv2.polylines(img,[np.array([[x*k,y*k],[(x+l*.35)*k,(y-h*.6)*k],[(x+l)*k,(y-h)*k]],np.float32).astype(np.int32)],False,col,max(1,int(2*k)),cv2.LINE_AA)
a=img.astype(np.float32)/255
# the knight
Hk=int(640*k); png=cairosvg.svg2png(url='knight.svg',output_height=Hk,output_width=int(Hk*400/720)); s=cv2.imdecode(np.frombuffer(png,np.uint8),cv2.IMREAD_UNCHANGED).astype(np.float32)/255; al=s[...,3:]; rgb=s[...,:3]*np.where(al>0,1,0); A=al[...,0]; t=max(1,int(5*k)); sh=np.zeros_like(A); sh[t:,:-t]=A[:-t,t:]; rim=np.clip(cv2.GaussianBlur(A,(0,0),1.2*k)-cv2.GaussianBlur(sh,(0,0),2.6*k),0,1)*A; body=rgb*.62+rim[...,None]*np.array([1.0,.90,.74])*.95
x0=int((c-40)*k-body.shape[1]*.5); y0=int(1036*k-Hk*.945); R=a[y0:y0+Hk,x0:x0+body.shape[1]]; R[:]=R*(1-al)+body*al
a=grain(a,.006); save(a,sys.argv[3],86)
