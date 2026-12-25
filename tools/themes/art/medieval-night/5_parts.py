"""All interface parts of Medieval Night, forged with relief.py. Every shape is drawn here."""
import sys; sys.path.insert(0,'/home/claude/mn2/source'); from relief import *
only=set(sys.argv[1:]); do=lambda n:not only or n in only
def rr(c,x,y,w,h,r): c.new_sub_path(); c.arc(x+w-r,y+r,r,-pi/2,0); c.arc(x+w-r,y+h-r,r,0,pi/2); c.arc(x+r,y+h-r,r,pi/2,pi); c.arc(x+r,y+r,r,pi,1.5*pi); c.close_path()
def circ(c,x,y,r): c.new_sub_path(); c.arc(x,y,r,0,2*pi)
def fill(f): return lambda c:(f(c),c.fill())
def stroke(f,w): return lambda c:(c.set_line_width(w),f(c),c.stroke())
def rope(H,W,dist_along,amp,k): return amp*np.abs(np.sin(dist_along*k))
YX=lambda w,h:np.mgrid[0:int(h*S),0:int(w*S)].astype(np.float32)/S
# ------------------------------------------------------------------ frames
def corner(c):
    c.move_to(22,-2.5); c.curve_to(38,-3,45,4,54,1.2); c.curve_to(63,-1.6,72,4.5,90,7); c.curve_to(72,9.5,63,15.6,54,12.8); c.curve_to(45,10,34,14,29,21); c.curve_to(33,25,33,30,38,38); c.curve_to(30,33,25,33,21,29); c.curve_to(14,34,10,45,12.8,54); c.curve_to(15.6,63,9.5,72,7,90); c.curve_to(4.5,72,-1.6,63,1.2,54); c.curve_to(4,45,-3,38,-2.5,22); c.curve_to(-3.5,3,3,-3.5,22,-2.5); c.close_path()
def corners(w,h,P,f):
    def d(c):
        for sx,sy,x,y in ((1,1,P,P),(-1,1,w-P,P),(1,-1,P,h-P),(-1,-1,w-P,h-P)): c.save(); c.translate(x,y); c.scale(sx,sy); f(c); c.restore()
    return d
def frame(name,W,H,B=13,P=12):
    w,h=W+2*P,H+2*P; Y,X=YX(w,h)
    out=mask(w,h,fill(lambda c:rr(c,P,P,W,H,5))); inn=mask(w,h,fill(lambda c:rr(c,P+B,P+B,W-2*B,H-2*B,2.5))); band=np.clip(out-inn,0,1)
    lip=mask(w,h,stroke(lambda c:rr(c,P+.9,P+.9,W-1.8,H-1.8,4.4),1.7)); bead=mask(w,h,stroke(lambda c:rr(c,P+B-2.1,P+B-2.1,W-2*B+4.2,H-2*B+4.2,3.6),3.6))
    hg=bevel(band,3.6,2.2)+G(noise(int(h*S),int(w*S),16,11,2),3)*.07*band; tw=np.where((np.abs(X-w/2)/(w/2-P))>(np.abs(Y-h/2)/(h/2-P)),Y,X); side=np.where((np.abs(X-w/2)/(w/2-P))>(np.abs(Y-h/2)/(h/2-P)),X-P,Y-P)
    hg=np.maximum(hg,lip*2.7+bevel(lip,.8,.5)); hg=np.where(bead>.02,np.maximum(hg*(1-bead),bead*(1.6+bevel(bead,1.8,1.5)+.55*np.abs(np.sin((tw+side*1.2)*pi/6.4)))),hg)
    groove=mask(w,h,stroke(lambda c:rr(c,P+5.4,P+5.4,W-10.8,H-10.8,3.),1.)); hg-=groove*.8
    # corner plates
    cp=mask(w,h,corners(w,h,P,fill(corner))); ce=mask(w,h,corners(w,h,P,lambda c:(c.set_line_width(1.7),corner(c),c.stroke()))); ci=np.clip(cp-ce,0,1)
    hg=np.where(cp>.03,hg*(1-cp)+cp*(3.6+bevel(cp,3,2.0)),hg); hg=hg+ce*.9
    def eng(c):
        c.set_line_width(.9); c.move_to(25,4); c.curve_to(38,3,45,8,54,6.6); c.curve_to(63,5,70,6.8,80,7); c.stroke(); c.move_to(4,25); c.curve_to(3,38,8,45,6.6,54); c.curve_to(5,63,6.8,70,7,80); c.stroke(); c.move_to(22,22); c.curve_to(26,25,28,29,31,31); c.stroke()
        for x,y in ((33,5.5),(5.5,33)): circ(c,x,y,1.5); c.stroke()
    hg-=mask(w,h,corners(w,h,P,eng))*ci*1.1
    bs=mask(w,h,corners(w,h,P,fill(lambda c:circ(c,12,12,7.6)))); rg=mask(w,h,corners(w,h,P,lambda c:(c.set_line_width(1.3),circ(c,12,12,9.6),c.stroke()))); hg=np.maximum(hg,bs*(5.4+bevel(bs,7.6,4.2))); hg=hg+rg*.8
    cross=mask(w,h,corners(w,h,P,lambda c:(c.set_line_width(1.2),c.move_to(12,7.6),c.line_to(12,16.4),c.move_to(7.6,12),c.line_to(16.4,12),c.stroke()))); hg-=cross*1.0
    rv=mask(w,h,corners(w,h,P,lambda c:[(circ(c,x,y,2.5),c.fill()) for x,y in ((54,7),(7,54))])); hg=np.maximum(hg,rv*(5.4+bevel(rv,2.5,1.7)))
    a=np.clip(np.maximum(out*(1-inn),cp),0,1); ins=np.clip(inn,0,1); brass=np.clip(lip+bead+ce+bs+rg+rv,0,1)
    rgb=render(hg,[(np.ones_like(a),'steel'),(brass,'brass')],seed=21+len(name),wear=.8,scr=.4,grain=.45,cool=.25*(1-0))
    glow=0; sh=np.clip(shadow(a,1.5,3,5,.75)+shadow(a,0,1,1.2,.55),0,.92); save(name,rgb,a,sh,q=90)
if do('frame'):
    frame('frame-side',290,874); frame('frame-editor',1582,666); frame('frame-output',1582,198)

# ------------------------------------------------------------------ crest
def shield(c,x,y,s=1.): c.move_to(x-15*s,y-17*s); c.curve_to(x-8*s,y-14*s,x-4*s,y-15*s,x,y-19*s); c.curve_to(x+4*s,y-15*s,x+8*s,y-14*s,x+15*s,y-17*s); c.curve_to(x+16.5*s,y-2*s,x+14*s,y+11*s,x,y+20*s); c.curve_to(x-14*s,y+11*s,x-16.5*s,y-2*s,x-15*s,y-17*s); c.close_path()
def tower(c,x,y,s=1.):
    for a,b,w,h in ((-4,-6,8,14),(-8,0,4,8),(4,0,4,8)): c.rectangle(x+a*s,y+b*s,w*s,h*s)
    for a in (-5.2,-1.4,2.4): c.rectangle(x+a*s,y-9.2*s,2.8*s,3.4*s)
    c.rectangle(x-5.2*s,y-6.8*s,10.4*s,1.8*s)
    for a in (-9,-5.6,3.4,6.6): c.rectangle(x+a*s,y-2.2*s,2.2*s,2.6*s)
def leaf(c,x,y,l,ang,w=.30):
    c.save(); c.translate(x,y); c.rotate(ang); c.move_to(0,0); c.curve_to(l*.3,-l*w,l*.7,-l*w*.9,l,0); c.curve_to(l*.7,l*w*.5,l*.3,l*w*.6,0,0); c.close_path(); c.restore()
if do('crest'):
    w,h=230,60; cx,cy=115,28; m=[mask(w,h,fill(lambda c:shield(c,cx,cy,1.12))),mask(w,h,lambda c:(c.set_line_width(2.4),shield(c,cx,cy,1.08),c.stroke()))]
    def wings(c):
        for s in (-1,1):
            c.save(); c.translate(cx,cy); c.scale(s,1)
            for i in range(6): leaf(c,19+12.5*i,3.5-.9*i+(1.3 if i%2 else -.0),19-1.5*i,-.42+.04*i); c.fill(); leaf(c,19+12.5*i,4.5-.9*i,17-1.4*i,.44-.05*i); c.fill()
            c.set_line_width(2.); c.move_to(12,5); c.curve_to(40,4,70,-3,103,-1.5); c.stroke(); circ(c,104,-1.4,2.2); c.fill(); c.restore()
    wg=mask(w,h,wings); vein=mask(w,h,lambda c:[(c.save(),c.translate(cx,cy),c.scale(s,1),c.set_line_width(.7),[(c.move_to(19+12.5*i,3.5-.9*i),c.rel_line_to((17-1.5*i)*.8,-(17-1.5*i)*.32),c.move_to(19+12.5*i,4.5-.9*i),c.rel_line_to((16-1.4*i)*.8,(16-1.4*i)*.33),c.stroke()) for i in range(6)],c.restore()) for s in (-1,1)])
    tw=mask(w,h,fill(lambda c:tower(c,cx,cy+3,.92))); rays=mask(w,h,lambda c:[(c.set_line_width(1.),c.move_to(cx+9.5*math.cos(a),cy-1+9.5*math.sin(a)),c.line_to(cx+20*math.cos(a),cy-1+20*math.sin(a)),c.stroke()) for a in np.linspace(-pi*.97,-.03*pi,11)])*np.clip(m[0]-m[1],0,1); gate=mask(w,h,lambda c:(c.arc(cx,cy+8,1.9,pi,0),c.line_to(cx+1.9,cy+11),c.line_to(cx-1.9,cy+11),c.close_path(),c.fill()))
    hg=wg*(1.2+bevel(wg,4.,2.6))-vein*wg*.9; hg=np.where(m[0]>.03,m[0]*(4+bevel(m[0],3,1.6)),hg)+m[1]*1.5; hg+=np.clip(tw-gate,0,1)*1.5+rays*.7-gate*.8
    a=np.clip(np.maximum(m[0],np.maximum(m[1],wg)),0,1); f=np.clip(m[0]-m[1],0,1)
    save('crest',render(hg,[(a,'brass'),(f,'enamel'),(np.clip(tw-gate+rays,0,1),'brass'),(gate,'dark')],seed=5,wear=.8,scr=.3),a,np.clip(shadow(a,1,3,3.5,.85),0,.9))
# ------------------------------------------------------------------ round buttons
def boss(name,icon,cold=False):
    w=h=60; c0=30; Y,X=YX(w,h); r=np.hypot(X-c0,Y-c0); ang=np.arctan2(Y-c0,X-c0); d=mask(w,h,fill(lambda c:circ(c,c0,c0,23))); inn=mask(w,h,fill(lambda c:circ(c,c0,c0,17.4)))
    ring=np.clip(d-inn,0,1); hg=ring*(2+2.6*np.sqrt(np.clip(1-((r-20.2)/2.8)**2,0,1)))+ring*.7*np.abs(np.sin(ang*24+(r-20)*.55))*np.clip(1-((r-20.2)/2.8)**2,0,1)
    hg+=inn*(1.0+3.2*(1-(r/17.4)**2)); gv=mask(w,h,stroke(lambda c:circ(c,c0,c0,15.4),.9)); hg-=gv*.7
    ic=mask(w,h,icon); hg+=ic*.9+bevel(ic,1.4,.8); body='iron' if cold else 'steel'
    rgb=render(hg,[(d,body),(ring,'iron' if cold else 'brass'),(ic,'iron' if cold else 'brass')],seed=31+len(name),wear=.6 if cold else .75,scr=.5,bright=.55 if cold else 1.12); 
    if not cold: rgb=rgb*(1+.7*ic[...,None])
    save(name,rgb,d,np.clip(shadow(d,1,3,3,.8)+shadow(d,0,1,1,.5),0,.9))
def i_check(c): c.set_line_width(3.8); c.move_to(22.4,30.8); c.line_to(27.8,36.2); c.line_to(38,24.4); c.stroke()
def i_debug(c):
    c.set_line_width(2.3); c.move_to(27.5,22); c.line_to(40.5,30); c.line_to(32,35.4); c.stroke(); c.move_to(27.5,22); c.line_to(27.5,26); c.stroke(); c.save(); c.translate(24.8,33.6); c.scale(1,1.25); circ(c,0,0,3.4); c.restore(); c.stroke()
    for s in (-1,1):
        for y in (31,34,37): c.move_to(24.8+s*3.6,y); c.line_to(24.8+s*6.6,y+(y-34)*.4)
    c.set_line_width(1.5); c.stroke()
def i_plot(c): c.set_line_width(3.1); c.move_to(20.4,34); c.line_to(24.2,34); c.line_to(28.4,23); c.line_to(32.,37.4); c.line_to(35.6,27); c.line_to(39.6,27); c.stroke()
def i_mon(c): c.set_line_width(3.); circ(c,28.8,28.6,6.8); c.stroke(); c.move_to(34.2,34); c.line_to(39,38.8); c.stroke(); circ(c,28.8,28.6,1.9); c.fill()
if do('buttons'):
    boss('btn-verify',i_check); boss('btn-debug',i_debug,True); boss('btn-plotter',i_plot); boss('btn-monitor',i_mon)
    # upload: a wax seal
    w=h=60; Y,X=YX(w,h); ang=np.arctan2(Y-30,X-30); r=np.hypot(X-30,Y-30); R=23.2+1.15*np.sin(3*ang+.6)+.85*np.sin(5*ang+2)+.55*np.sin(9*ang)+.5*np.sin(14*ang+1); a=np.clip((R-r)*S+.5,0,1); e=np.clip((R-r)/6.5,0,1); hg=6.*np.sqrt(np.clip(1-(1-e)**2,0,1)); p=sm(16.6,15.,r); hg=hg*(1-p)+p*3.0+1.3*np.exp(-((r-17.2)/1.1)**2)
    ar=mask(w,h,lambda c:(c.set_line_width(3.7),c.move_to(21,30),c.line_to(38,30),c.move_to(31.6,23.2),c.line_to(38.6,30),c.line_to(31.6,36.8),c.stroke())); dots=mask(w,h,lambda c:[(circ(c,30+13.4*math.cos(q),30+13.4*math.sin(q),.8),c.fill()) for q in np.arange(28)*2*pi/28]); hg+=ar*1.1+bevel(ar,1.8,1.3)+dots*.7+G(noise(120,120,8,3,3),1.5)*.16
    rgb=render(hg,[(a,'wax')],seed=3,wear=.2,bright=1.25); rgb*=(1+1.0*ar)[...,None]; rgb+=np.array([.10,.004,.002])*(ar*.8)[...,None]; save('btn-upload',rgb,a,np.clip(shadow(a,1,3,3,.8)+shadow(a,0,1,1,.5),0,.9))
# ------------------------------------------------------------------ tab, shield for the active icon, scroll thumb, slot
def tabshape(c,w,h,i=0): c.move_to(6+i,h+4); c.line_to(6+i,16); c.curve_to(6+i,12,10+i,11,12+i,6+i); c.line_to(w-12-i,6+i); c.curve_to(w-10-i,11,w-6-i,12,w-6-i,16); c.line_to(w-6-i,h+4); c.close_path()
if do('tab'):
    for nm,mt,br in (('tab-on','enamel',1.35),('tab-off','steel',.75)):
        w,h=140,38; a=mask(w,h,fill(lambda c:tabshape(c,w,h))); e=mask(w,h,lambda c:(c.set_line_width(1.8),tabshape(c,w,h,1),c.stroke())); e2=mask(w,h,lambda c:(c.set_line_width(.8),tabshape(c,w,h,4),c.stroke())); hg=bevel(a,3,2.2)+e*1.+e2*.3
        Y,X=YX(w,h); g2=(1.55-.032*Y)[...,None]; bz=np.clip(e+e2,0,1)[...,None]; rgb=render(hg,[(a,mt),(e,'brass'),(e2,'brass' if nm=='tab-on' else 'steel')],seed=41,wear=.8,bright=br,scr=.3,grain=.4); save(nm,rgb*(bz+(1-bz)*g2),a,np.clip(shadow(a,0,1,3,.6),0,.8))
if do('small'):
    w=h=52; a=mask(w,h,fill(lambda c:shield(c,26,26,1.2))); e=mask(w,h,lambda c:(c.set_line_width(2.),shield(c,26,26,1.15),c.stroke())); Y,X=YX(w,h); hg=bevel(a,9,4.)+e*1.4; save('nav-on',render(hg,[(a,'enamel'),(e,'brass')],seed=51,wear=.8,bright=1.4,scr=.3),a,np.clip(shadow(a,1,2.5,3,.8),0,.9))
    w,h=14,96; a=mask(w,h,fill(lambda c:(c.move_to(7,1),c.curve_to(10,9,11.5,12,11.5,18),c.line_to(11.5,h-18),c.curve_to(11.5,h-12,10,h-9,7,h-1),c.curve_to(4,h-9,2.5,h-12,2.5,h-18),c.line_to(2.5,18),c.curve_to(2.5,12,4,9,7,1),c.close_path()))); g=mask(w,h,stroke(lambda c:(c.move_to(7,20),c.line_to(7,h-20)),1.2)); save('thumb',render(bevel(a,4.5,3.4)-g*.9,[(a,'brass')],seed=6,wear=1.,bright=.8),a,None)
    w,h=234,38; a=mask(w,h,fill(lambda c:rr(c,2,2,w-4,h-4,3))); e=mask(w,h,lambda c:(c.set_line_width(1.8),rr(c,3,3,w-6,h-6,2.6),c.stroke())); Y,X=YX(w,h); hg=e*1.6+bevel(e,.9,.6); rgb=render(hg,[(a,'dark'),(e,'brass')],seed=8,wear=1.,bright=.85); save('slot',rgb,a,None)
# ------------------------------------------------------------------ etching for the empty part of the side panel
if do('etching'):
    w,h=232,360; r=np.random.default_rng(12)
    def et(c):
        cx=116; c.set_line_width(1.25)
        def arch(i): c.move_to(12+i,h-14-i); c.line_to(12+i,132); c.curve_to(12+i,74,62,34+i*.7,cx,12+i*1.35); c.curve_to(w-62,34+i*.7,w-12-i,74,w-12-i,132); c.line_to(w-12-i,h-14-i); c.close_path(); c.stroke()
        arch(0); c.set_line_width(.7); arch(4); arch(9); c.set_line_width(1.)
        sy=150
        for k,a in enumerate(np.linspace(-pi,0,49)):     # sun, half behind the hill
            q=40; l=(96 if k%4==0 else 74 if k%2==0 else 58); l=min(l,(sy-42)/max(.01,-math.sin(a)) if math.sin(a)<-.05 else 99,82/max(.02,abs(math.cos(a)))); c.set_line_width(1.2 if k%4==0 else .7); c.move_to(cx+q*math.cos(a),sy+q*math.sin(a)); c.line_to(cx+l*math.cos(a),sy+l*math.sin(a)); c.stroke()
        c.set_line_width(1.2); c.arc(cx,sy,35,pi,0); c.stroke(); c.set_line_width(.6)
        for i in range(1,9): yy=sy-i*3.7; q=math.sqrt(max(0,35**2-(i*3.7)**2)); c.move_to(cx-q,yy); c.line_to(cx-17,yy); c.move_to(cx+17,yy); c.line_to(cx+q,yy); c.stroke()
        # castle
        c.set_line_width(1.1); T=[(1,14,84),(-14,12,62),(16,11,56),(-28,15,42),(28,14,37),(7,11,46),(-7,12,34)]
        for x,ww,hh in T:
            X0=cx+x-ww/2; b=sy+30; c.set_operator(C.OPERATOR_CLEAR); c.rectangle(X0-1,b-hh,ww+2,hh-4); c.fill(); c.move_to(X0-2.4,b-hh); c.line_to(X0+ww/2,b-hh-ww*1.9); c.line_to(X0+ww+2.4,b-hh); c.fill(); c.set_operator(C.OPERATOR_OVER); c.rectangle(X0,b-hh,ww,hh-6); c.move_to(X0-2.4,b-hh); c.line_to(X0+ww/2,b-hh-ww*1.9); c.line_to(X0+ww+2.4,b-hh); c.close_path(); c.stroke()
            c.set_line_width(.55)
            for q in np.arange(X0+ww*.6,X0+ww,1.7): c.move_to(q,b-hh+2); c.line_to(q,b-8); c.stroke()
            c.rectangle(X0+ww*.24,b-hh+9,1.7,5); c.fill(); c.set_line_width(1.1)
        # hill hatched
        hill=lambda x:sy+24+14*((x-cx)/70)**2+2*math.sin(x*.22)
        c.move_to(22,hill(22)); [c.line_to(x,hill(x)) for x in range(22,w-20)]; c.stroke(); c.set_line_width(.6)
        for x in np.arange(24,w-22,3.1): y=hill(x)+3; l=10+15*r.random()+.05*abs(x-cx); c.move_to(x,y); c.line_to(x-4,y+l); c.stroke()
        # sword, point down, through the meadow
        c.set_line_width(1.2); y0=218; c.move_to(cx-4,y0+22); c.line_to(cx-3,h-42); c.line_to(cx,h-32); c.line_to(cx+3,h-42); c.line_to(cx+4,y0+22); c.stroke(); c.move_to(cx,y0+26); c.line_to(cx,h-52); c.stroke()
        c.move_to(cx-27,y0+16); c.curve_to(cx-12,y0+21,cx+12,y0+21,cx+27,y0+16); c.line_to(cx+27,y0+20); c.curve_to(cx+12,y0+25,cx-12,y0+25,cx-27,y0+20); c.close_path(); c.stroke(); c.rectangle(cx-2.6,y0-6,5.2,24); c.stroke(); circ(c,cx,y0-12,5.6); c.stroke(); circ(c,cx,y0-12,2.2); c.stroke()
        for q in range(6): c.move_to(cx-2.6,y0-2+q*3.4); c.line_to(cx+2.6,y0-4+q*3.4); c.stroke()
        for s in (-1,1):     # laurel both sides
            c.save(); c.translate(cx,0); c.scale(s,1); c.set_line_width(1.); c.move_to(10,h-36); c.curve_to(52,h-46,70,h-84,66,y0+4); c.stroke()
            for i in range(9):
                t=.12+.095*i; p=[10*(1-t)**3+3*52*t*(1-t)**2+3*70*t*t*(1-t)+66*t**3,(h-36)*(1-t)**3+3*(h-46)*t*(1-t)**2+3*(h-84)*t*t*(1-t)+(y0+4)*t**3]; an=-.35-1.35*t
                for dq in (.55,-.62): leaf(c,p[0],p[1],15,an+dq,.26); c.stroke()
            c.restore()
        for x,y,q in ((44,104,3.2),(188,104,3.2),(66,70,2.2),(166,70,2.2),(34,214,2.6),(198,214,2.6)): leaf(c,x,y,q*1.9,0,.2); leaf(c,x,y,q*1.9,pi/2,.2); leaf(c,x,y,q*1.9,pi,.2); leaf(c,x,y,q*1.9,-pi/2,.2); c.fill()
    m=mask(w,h,et); n=noise(h*S,w*S,22,7,4); wearm=np.clip(.75+.28*n,.15,1); from PIL import Image
    col=np.zeros((h*S,w*S,4),np.float32); col[...,:3]=np.array([.80,.50,.24]); col[...,3]=m*wearm; Image.fromarray((col*255).astype(np.uint8),'RGBA').save('/home/claude/mn2/ui/assets/etching.webp',quality=90)
# ------------------------------------------------------------------ backgrounds
if do('bg'):
    from PIL import Image
    w,h=1920,1005; Y,X=YX(w,h); p=64.; u,v=(X+Y*1.)/p,(X-Y*1.)/p; fu,fv=u-np.floor(u),v-np.floor(v); lat=np.maximum(np.exp(-((np.minimum(fu,1-fu))*p/1.5)**2),np.exp(-((np.minimum(fv,1-fv))*p/1.5)**2))
    def orn(c):
        for j in range(-1,int(2*h/p)+3):
            for i in range(-1,int(w/p)+2):
                x=(i+(.5 if j%2 else 0))*p; y=j*p/2; k=j%2
                if k: [ (leaf(c,x,y,7.5,q*pi/2-pi/2,.30),c.fill()) for q in range(4)]
                else:
                    leaf(c,x,y+3,15,-pi/2,.26); c.fill(); leaf(c,x,y+4,12,-pi/2-.80,.30); c.fill(); leaf(c,x,y+4,12,-pi/2+.80,.30); c.fill(); c.rectangle(x-6,y+4.4,12,2.); c.fill(); leaf(c,x,y+6.4,8,pi/2,.3); c.fill()
    o=mask(w,h,orn); g=noise(h*S,w*S,3,2,3); cr=noise(h*S,w*S,120,6,5); hg=G(o,1.8)*.85-lat*.28+g*.055+np.minimum(0,cr+1.5)*.0; wearp=sm(-.8,1.1,cr)
    rgb=render(hg*(.35+.65*wearp),[(np.ones_like(X),'leather')],seed=60,bright=1.); rgb=rgb*np.array([.62,.50,.50]); rgb*=(.62+.38*sm(1.6,-1.2,cr))[...,None]; vx,vy=(X/w-.62),(Y/h-.45); rgb*=(1.25*np.exp(-(vx/.75)**2-(vy/.8)**2)+.30)[...,None]
    Image.fromarray((tone(rgb*.95)*255+.5).astype(np.uint8)).resize((2880,1508),Image.LANCZOS).save('/home/claude/mn2/ui/assets/leather.webp',quality=84,method=6)
    w=h=320; s=w*S; r=np.random.default_rng(2); q=np.tile(r.random((s,s)).astype(np.float32),(3,3)); a1=cv2.GaussianBlur(q,(0,0),sigmaX=22,sigmaY=.6)[s:2*s,s:2*s]; a2=G(q,14)[s:2*s,s:2*s]; a3=G(q,1.)[s:2*s,s:2*s]; f=lambda a:(a-a.mean())/a.std(); t=f(a1)*.5+f(a2)*.9+f(a3)*.4; im=np.array([15.,9.5,9.])[None,None]*(1+.10*t[...,None]); Image.fromarray(np.clip(im+r.random((s,s,1)),0,255).astype(np.uint8)).save('/home/claude/mn2/ui/assets/panel.webp',quality=92,method=6)
