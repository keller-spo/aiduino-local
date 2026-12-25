# The whole window: rose above, six tall lights below, amber and clear glass with cobalt and ruby. Own design.
import re
src=open('glass.py').read()
src=src.replace("BLUE=['#0a2fd0','#0d49e8','#0a1f9a','#1a6af0','#0838b0']","BLUE=['#0a2ec0','#0e48e0','#08207e','#1c6cf0','#0636a0']; AMB=['#ffc45a','#ffd98a','#f7a83a','#ffe9bc','#e8912a','#ffd070','#fff0d0']; CLR=['#fff2d6','#ffe2a8','#ffd48a','#fbe8c8','#f4c878']")
src=src.replace("(BLUE,RED,GOLD,WHITE,RED+GOLD),6,.21","(AMB,RED,BLUE,WHITE,RED+GOLD),6,.21").replace("(RED+['#8a0a30'],BLUE+TEAL,GOLD,WHITE,BLUE+GOLD),22)","(RED+['#8a0a30'],GOLD+AMB,BLUE,WHITE,BLUE+GOLD),22)").replace("(GREEN+TEAL,VIO+RED,GOLD,WHITE,GOLD+GREEN)","(GREEN,GOLD,RED,WHITE,GOLD+GREEN)").replace("(BLUE+VIO,GOLD+RED,RED,WHITE,RED+GOLD),41)","(AMB,BLUE,RED,WHITE,RED+GOLD),41)").replace("(RED,BLUE+TEAL,GOLD,WHITE,BLUE+GREEN),42)","(BLUE,GOLD+AMB,RED,WHITE,BLUE+GOLD),42)").replace("(TEAL+BLUE,GOLD+RED,RED,WHITE,VIO+BLUE)","(CLR+AMB,RED,BLUE,WHITE,GOLD+RED)")
i=src.index("im=np.dstack([(np.clip(out")
exec(src[:i])
PM=200; X0,X1,Z0,Z1=-6.,6.,1.0,18.0; TW,TH=int((X1-X0)*PM),int((Z1-Z0)*PM); RC,RR=12.6,4.95
rose=np.dstack([out,glass.astype(np.float32)]); q=int(2*RR*PM); rose=cv2.resize(rose,(q,q),interpolation=cv2.INTER_AREA); rg=rose[...,3]>.5
S=0; yy,xx=np.mgrid[0:TH,0:TW].astype(np.float32); x=(xx+.5)/PM+X0; y=Z1-(yy+.5)/PM; out=np.zeros((TH,TW,3),np.float32); glass=np.zeros((TH,TW),bool)
px0,py0=int((-RR-X0)*PM),int((Z1-RC-RR)*PM); out[py0:py0+q,px0:px0+q]=rose[...,:3]*rg[...,None]; glass[py0:py0+q,px0:px0+q]=rg
circ=np.hypot(x,y-RC)-RR*.985
def P(m,pal,idd,lead,w=.012,gain=1.): paint(m,pal,idd,lead,w,gain)
def quarry(u,v,s): a=(u+v*.62)/s; b=(u-v*.62)/s; ia,ib=np.floor(a),np.floor(b); fa,fb=a-ia,b-ib; e=np.minimum(np.minimum(fa,1-fa),np.minimum(fb,1-fb))*s*.7; return ((np.sin(ia*12.98+ib*78.2)*43758.5)%1),e
def flower(m,u,v,rad,n,c1,c2,rot=0):
    q=np.hypot(u,v); a=np.arctan2(v,u)+rot; f=rad*(.66+.34*np.cos(a*n)); t=(a/(2*np.pi)*n+.5); e=t-np.floor(t); k=(np.floor(t)%n)/n; P(m&(q<f),c1,(k*3.7)%1,np.minimum(f-q,np.minimum(e,1-e)*2*np.pi/n*q),.012,1.05); f2=rad*.5*(.75+.25*np.cos(a*n+np.pi)); P(m&(q<f2),c2,k,f2-q,.012,1.1); P(m&(q<rad*.17),WHITE,np.zeros_like(q)+.3,rad*.17-q,.012,1.2)
def leaf(m,u,v,l,w,ang,pal,sd):
    c,s=np.cos(ang),np.sin(ang); a=u*c+v*s; b=-u*s+v*c; h=w*np.sin(np.clip(a/l,0,1)*np.pi)**.8*(1.15-.4*a/l); d=np.where((a>0)&(a<l),h-np.abs(b),-1); P(m&(d>0),pal,np.where(b>0,sd,1-sd)*np.ones_like(u),np.minimum(d,np.abs(b)),.011,1.08)
for i,cx in enumerate((-4.32,-2.59,-.865,.865,2.59,4.32)):
    hw=.735; u=x-cx; top=RC-np.sqrt(max(0,(RR+.16)**2-(abs(cx)+hw*.35)**2))-.04; Rk=hw*2*.95; ah=np.sqrt(Rk**2-(Rk-hw)**2); sp=top-ah; d=np.minimum(hw-np.abs(u),y-1.55); d=np.where(y>sp,np.minimum(Rk-np.hypot(np.abs(u)+(Rk-hw),y-sp),d),d); d=np.minimum(d,circ-.12); m=d>0; glass|=m; w=y-1.55
    odd_=i%2==0; main,sec=(BLUE,RED) if odd_ else (RED,BLUE)
    idd,e=quarry(u,w,.21); P(m,CLR+AMB,idd,e)
    p=1.62; k=np.floor(w/p); v=w-(k+.5)*p; kk=(k+i)%2
    # stem with leaves from the bottom to the top
    st=m&(np.abs(u)<.028); P(st,GREEN,(w*3)%1,.028-np.abs(u),.008)
    for s in (-1,1):
        for a0,l,wd,pal,sd in ((.95,.52,.10,GREEN,.2),(.45,.46,.085,GOLD+AMB,.6)): leaf(m,u*s,v+.78,l,wd,a0,pal,sd); leaf(m,u*s,-(v-.78)*1.0,l,wd,a0,pal,1-sd)
    # medallions: a round one and a four-sided one take turns
    q0=np.hypot(u,v); r0=.50; dd=np.where(kk==0,r0-q0,(.60-np.abs(u)-np.abs(v)*.86)*.74); mm=m&(dd>0); c_,l_=cells(u+3,v+3,7.5,60+i); P(mm,main,c_,np.minimum(l_,dd)); bd=mm&(dd<.085); aa=np.arctan2(v,u)/(2*np.pi)*22; e2=aa-np.floor(aa); P(bd,GOLD+AMB if odd_ else AMB+BLUE,((np.floor(aa)*.37)%1),np.minimum(np.minimum(e2,1-e2)*2*np.pi/22*q0,np.minimum(dd,.085-dd)),.010)
    flower(mm,u,v,.36,8,GOLD+AMB,sec)
    # head: a small round flower
    hz=top-.62; dd=.30-np.hypot(u,y-hz); mm=m&(dd>-.0)&(y>hz-.31); P(mm,main,np.zeros_like(u)+.5,dd); flower(mm,u,y-hz,.25,6,GOLD+AMB,sec)
    # border
    b=m&(d<.105); t=w/.215; ft=t-np.floor(t); P(b,(sec+GOLD) if odd_ else (BLUE+GOLD),(np.floor(t)*.61803)%1,np.minimum(np.minimum(ft,1-ft)*.215,np.minimum(d,.105-d)),.010,1.05)
    P(m&(d>.105)&(d<.135),WHITE,np.zeros_like(u)+.2,np.minimum(d-.105,.135-d),.007,.9)
    # iron bars
    for h_ in np.arange(1.55+.81,top-.3,1.62): out[m&(np.abs(y-h_)<.022)]=0
# round lights and small gaps in the corners
def spand(cx,cz,r_,main,sec,n):
    u,v=x-cx,y-cz; q0=np.hypot(u,v); a=np.arctan2(v,u); a4=((a+np.pi/4)%(np.pi/2))-np.pi/4; d=np.maximum(r_*.56-np.hypot(q0*np.cos(a4)-r_*.46,q0*np.sin(a4)),r_*.5-q0); d=np.minimum(d,circ-.10); m=d>0; glass[m]=True; c_,l_=cells(u+3,v+3,8.,90+int(abs(cx)*7)); P(m,main,c_,np.minimum(l_,d)); b=d<.07; P(m&b,GOLD+AMB,(np.floor(a*5)*.37)%1,np.minimum(d,.07-d),.01); flower(m,u,v,r_*.62,8,GOLD+AMB,sec)

def nzr(s,seed): g=np.random.default_rng(seed).random((max(2,int(TH/s)),max(2,int(TW/s)))).astype(np.float32); return cv2.resize(g,(TW,TH),interpolation=cv2.INTER_CUBIC)
old=(.66+.7*nzr(90,1))*(.80+.40*nzr(12,2))*(.88+.24*nzr(4,3)); L=glass&(y<RC-RR*.2)&(circ>0); out[L]*=old[L][:,None]; out*=glass[...,None]
np.dstack([out,glass]).astype(np.float32).tofile('window.raw'); im=(np.clip(out,0,1)**(1/2.2)*255)[...,::-1].astype(np.uint8); cv2.imwrite('/tmp/w/g.png',cv2.resize(np.where(glass[...,None],im,60).astype(np.uint8),(1080,1530),interpolation=cv2.INTER_AREA))
g2=cv2.resize(glass.astype(np.uint8)*255,(TW//2,TH//2),interpolation=cv2.INTER_AREA); cs,_=cv2.findContours((g2>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); np.savez('outline.npz',*[np.stack([c[:,0,0]/100.+X0,Z1-c[:,0,1]/100.],1) for c in cs if len(c)>50]); print(TW,TH,len(cs))
