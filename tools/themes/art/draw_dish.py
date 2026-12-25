# The radio telescope, drawn from scratch with flat shapes. Own work.
import cairocffi as C,numpy as np,math
from sunset_tools import *
INK=(.045,.035,.13)
def draw(cx,cy,s,small=False):
    S=2; sf=C.ImageSurface(C.FORMAT_ARGB32,W*S,H*S); g=C.Context(sf); g.scale(S,S); g.translate(cx,cy); g.scale(s,s); g.set_line_join(1); g.set_line_cap(1)
    a=math.radians(214); d=np.array([math.cos(a),math.sin(a)]); p=np.array([-d[1],d[0]]); A,B,D=430,165,235
    P=lambda u,v:tuple(u*p+v*d); hx=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
    def shape(pts,col,line=7):
        g.new_path(); [g.line_to(*q) for q in pts]; g.close_path(); g.set_source_rgb(*hx(col)); g.fill_preserve() if line else g.fill()
        if line: g.set_source_rgb(*INK); g.set_line_width(line); g.stroke()
    def seg(q,r,col,w): g.new_path(); g.move_to(*q); g.line_to(*r); g.set_source_rgb(*hx(col)); g.set_line_width(w); g.stroke()
    def bar(q,r,col,w): seg(q,r,'#0b0921',w+9); seg(q,r,col,w)
    T=np.linspace(0,2*np.pi,161); hub=np.array(P(20,-D-40)); hx0,hy0=hub
    # tower: lit side, dark side, braces, deck
    base=hy0+640; shape([(hx0-62,hy0+60),(hx0+72,hy0+60),(hx0+190,base),(hx0-170,base)],'#4b3f8f'); shape([(hx0+18,hy0+60),(hx0+72,hy0+60),(hx0+190,base),(hx0+62,base)],'#231c58',0)
    for i in range(4):
        y0,y1=hy0+130+i*125,hy0+255+i*125; f=lambda y:(y-hy0-60)/580; l=lambda y:hx0-62-108*f(y); r=lambda y:hx0+72+118*f(y); seg((l(y0),y0),(r(y0),y0),'#0b0921',9); seg((l(y0),y0-6),(hx0+18+44*f(y0),y0-6),'#b9a4f2',4)
    shape([(hx0-112,hy0+62),(hx0+122,hy0+62),(hx0+104,hy0+104),(hx0-94,hy0+104)],'#6f5fc0'); 
    for i in range(9): x=hx0-108+i*28; seg((x,hy0+62),(x,hy0+28),'#0b0921',4)
    seg((hx0-110,hy0+28),(hx0+120,hy0+28),'#0b0921',5)
    # counterweight and yoke
    shape([P(-70,-D-20),P(70,-D-20),P(62,-D-190),P(-62,-D-190)],'#332a72'); shape([P(-70,-D-20),P(-10,-D-20),P(-8,-D-190),P(-62,-D-190)],'#6555b4',0)
    shape([P(-150,-D+45),P(150,-D+45),P(74,-D-70),P(-74,-D-70)],'#231c58'); g.new_path(); g.arc(hx0,hy0,62,0,7); g.set_source_rgb(*hx('#5a4ca8')); g.fill_preserve(); g.set_source_rgb(*INK); g.set_line_width(8); g.stroke(); g.new_path(); g.arc(hx0,hy0,24,0,7); g.set_source_rgb(*hx('#ff6a5a')); g.fill()
    # shell from behind, three tones
    sh=lambda k,l:[P(A*k*math.cos(t),-D*l*math.sin(t)) for t in np.linspace(0,np.pi,81)]
    shape(sh(1,1),'#1d174c',9); g.save(); g.new_path(); [g.line_to(*q) for q in sh(1,1)]; g.close_path(); g.clip()
    g.new_path(); [g.line_to(*q) for q in [P(-A,0)]+[P(A*math.cos(t),-D*math.sin(t)) for t in np.linspace(np.pi,np.pi*.60,40)]+[P(-A*.02,0)]]; g.close_path(); g.set_source_rgb(*hx('#4a3e94')); g.fill()
    for k in (-.66,-.33,0,.33,.66): g.new_path(); [g.line_to(*P(A*k*math.cos(t),-D*math.sin(t))) for t in np.linspace(0,np.pi/2,40)]; g.set_source_rgb(*INK); g.set_line_width(5); g.stroke()
    g.restore()
    # the bowl: big calm planes, light from the moon at the lower inside
    rim=[P(A*math.cos(t),B*math.sin(t)) for t in T]; shape(rim,'#6a59bd',0); g.save(); g.new_path(); [g.line_to(*q) for q in rim]; g.close_path(); g.clip(); V=P(0,-70)
    for i in range(20):
        t0,t1=i*np.pi/10,(i+1)*np.pi/10; m=(t0+t1)/2; l=.5-.5*math.cos(m-.35); col=['#352b78','#4d409a','#7363c8','#a592ec','#d9c9ff'][min(4,int(l*5))]; g.new_path(); g.move_to(*V); [g.line_to(*P(1.03*A*math.cos(t),1.03*B*math.sin(t))) for t in np.linspace(t0,t1,8)]; g.close_path(); g.set_source_rgb(*hx(col)); g.fill()
    for i in range(20): t=i*np.pi/10; g.new_path(); g.move_to(*V); g.line_to(*P(A*math.cos(t),B*math.sin(t))); g.set_source_rgba(*INK,.75); g.set_line_width(3.5); g.stroke()
    for k in (.36,.70): g.new_path(); [g.line_to(*P(A*k*math.cos(t),B*k*math.sin(t)-70*(1-k*k))) for t in T]; g.set_source_rgba(*INK,.75); g.set_line_width(3.5); g.stroke()
    g.restore(); g.new_path(); [g.line_to(*q) for q in rim]; g.close_path(); g.set_source_rgb(*INK); g.set_line_width(24); g.stroke_preserve(); g.set_source_rgb(*hx('#efe4ff')); g.set_line_width(11); g.stroke()
    F=P(0,255)
    for t in (.25,2.2,4.1): bar(P(A*.86*math.cos(t),B*.86*math.sin(t)),F,'#cdbcff',7)
    shape([P(-34,235),P(34,235),P(22,300),P(-22,300)],'#8f7fdc',8)
    q=P(0,304); g.new_path(); g.arc(*q,17,0,7); g.set_source_rgb(*hx('#ff5a4a')); g.fill_preserve(); g.set_source_rgb(*INK); g.set_line_width(6); g.stroke()
    sf.flush(); o=np.frombuffer(sf.get_data(),np.uint8).reshape(H*S,W*S,4); o=cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; return o[...,:3],o[...,3:],(cx+s*q[0],cy+s*q[1])
