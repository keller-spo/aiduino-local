from photo import *
import os,sys
T='/home/claude/src/AI.duino'
def out(b,theme,cuts={},q=86,preview=None):
    os.makedirs(T+f'/tools/themes/src/{theme}',exist_ok=True); save(b,T+f'/installer/look/themes/{theme}/art.webp',q); print(theme,os.path.getsize(T+f'/installer/look/themes/{theme}/art.webp')//1024,'KB')
    for n,(x0,y0,x1,y1,s) in cuts.items():
        c=cv2.resize(b[y0:y1,x0:x1],None,fx=s,fy=s,interpolation=cv2.INTER_AREA); f=T+f'/tools/themes/src/{theme}/{n}.webp'; save(c,f,82); print(' ',n,os.path.getsize(f)//1024,'KB x: %.4f, y: %.4f, w: %.4f, h: %.4f'%(x0/W,y0/H,(x1-x0)/W,(y1-y0)/H))
    see(b,f'/tmp/w/p-{theme}.png')
def polar():
    a=place(load('aurora'),.8,0,-90); b=lin(a); sm=cv2.medianBlur(cv2.resize(a,(W//2,H//2),interpolation=cv2.INTER_AREA),7); sm=lin(cv2.resize(cv2.GaussianBlur(sm,(0,0),3),(W,H))); st=(1-ramp(850,1350)*1.)[...,None]*np.clip((950-np.mgrid[0:H,0:W][0])/120,0,1)[...,None].astype(np.float32); b=b*(1-st*.93)+sm*st*.93; k=ramp(650,1550)[...,None]; b*=(.17+.83*k); g=b.mean(2,keepdims=True); b=np.maximum(g+(b-g)*1.22,0); b*=1.25
    b[:]=b*.94; e=grain(enc(b),.004); out(e,'polar-night'); c=(np.clip(e[40:1080,760:2560],0,1)*255).astype(np.uint8); c=cv2.resize(c,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); c=cv2.medianBlur(c,9); c=cv2.GaussianBlur(c,(0,0),3); f=T+'/tools/themes/src/polar-night/sky.webp'; os.makedirs(os.path.dirname(f),exist_ok=True); cv2.imwrite(f,c,[cv2.IMWRITE_WEBP_QUALITY,80]); print(os.path.getsize(f))
def dish():
    a=load('dish')[:,::-1]; a=place(a,.80,0,-262); b=lin(a); g=b.mean(2,keepdims=True); b=np.maximum(g+(b-g)*1.18,0); k=ramp(620,1330)[...,None]; b*=(.045+1.03*k); b*=np.array([1.02,.95,.86],np.float32)[None,None]; b=np.clip(b*1.27-.010,0,None)
    out(enc(b),'long-range',q=76)
def tokyo():
    s=.58; X=W-int(3200*s); a=place(load('alley'),s,X,-590,soft=40); b=lin(a); k=ramp(X-10,X+330)[...,None]; b*=k
    # the sign of a card company at a door becomes a plain light box
    q=b[585:722,1732:1892]; q[:]=cv2.GaussianBlur(q,(0,0),26)*.8
    # left of the alley: a steel shutter that is down, with the light of the street on its edges
    Y,Xx=np.mgrid[0:H,0:W].astype(np.float32); slat=np.sin(Y*2*np.pi/30.); rib=np.clip(slat,0,1)**5; dirt=cv2.resize(np.random.default_rng(3).random((36,64)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); near=np.exp(-np.clip(X+60-Xx,0,None)/520.); wall=(Y<1130)*(1-ramp(X-90,X+30)); L=(.0022+.0060*rib*near+.0016*np.clip(slat,-.2,1))*(.6+.6*dirt)*wall
    b+=L[...,None]*np.array([1.9,1.35,.95],np.float32); streak=np.exp(-((Xx-(X-110))/8)**2)*wall*.0026; b+=streak[...,None]*np.array([1.6,1.3,1.],np.float32)
    g2=(1-ramp(X-90,X+60))*np.clip((Y-1130)/40,0,1)*(.0024+.003*near); b+=g2[...,None]*np.array([2.2,1.5,.9],np.float32)
    g=b.mean(2,keepdims=True); b=np.maximum(g+(b-g)*1.25,0)
    out(grain(enc(b*1.35),.005),'tokyo-night-rain',{'street':(900,820,2100,1440,.6)})
if __name__=="__main__":
    for n in sys.argv[1:]: globals()[n]()
