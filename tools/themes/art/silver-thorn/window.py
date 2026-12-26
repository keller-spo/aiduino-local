"""window.py - the whole window, 1920 x 1005, with the interface drawn on the art."""
import json,re,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
th=json.load(open('../theme.json')); C,K=th['colours'],th['code']; hx=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5))
A=Image.open(sys.argv[1]).resize((1920,1080),Image.LANCZOS).crop((0,37,1920,1042)).convert('RGBA'); S=4
L=Image.new('RGBA',(1920*S,1005*S)); d=ImageDraw.Draw(L)
def thorn(cx,cy,R,r,k=4,a0=0,fill=(0,0,0,255),w=1.4,al=255):
    "round body with needle points, chrome rim: bright below right, dark above left"
    p=[]; T=[np.array([np.cos(a0+2*np.pi*i/k),np.sin(a0+2*np.pi*i/k)]) for i in range(k)]
    for a,b in zip(T,T[1:]+T[:1]):
        for t in np.linspace(0,1,24,endpoint=False): v=(1-t)**3*a*R+3*(1-t)**2*t*a*r+3*(1-t)*t*t*b*r+t**3*b*R; p.append((cx+v[0],cy+v[1]))
    d.polygon([(x*S,y*S) for x,y in p],fill=fill)
    for m,n in zip(p,p[1:]+p[:1]): q=np.array([(m[0]+n[0])/2-cx,(m[1]+n[1])/2-cy]); q/=np.hypot(*q)+1e-6; v=int(95+160*max(0,q@np.array([.5,.866]))**1.2); d.line([m[0]*S,m[1]*S,n[0]*S,n[1]*S],fill=(v,v+3 if v<250 else v,min(255,v+8),al),width=int(w*S))
def ln(p,c,w=2): d.line([(x*S,y*S) for x,y in p],fill=hx(c),width=int(w*S),joint='curve')
def btn(cx,cy,ic,on=True):
    thorn(cx,cy,36,27,4,0,al=255 if on else 90); c=C['text'] if on else '#59606C'; o=lambda *q:[(cx+a,cy+b) for a,b in q]
    if ic=='ok': ln(o((-7,0),(-2,5),(7,-5)),c)
    if ic=='up': ln(o((-7,0),(7,0)),c); ln(o((2,-5),(7,0),(2,5)),c)
    if ic=='dbg': ln(o((-4,-6),(6,0),(-4,6),(-4,-6)),c)
    if ic=='plot': ln(o((-8,4),(-4,-4),(1,4),(4,-3),(8,0)),c)
    if ic=='mon': ln(o((-7,-5),(7,-5),(7,3),(-7,3),(-7,-5)),c); ln(o((-4,7),(4,7)),c)
for x,i,o in ((56,'ok',1),(132,'up',1),(208,'dbg',0),(1796,'plot',1),(1872,'mon',1)): btn(x,42,i,o)
def blade(x,y,w,h):                                                # field: a bar that ends in two points
    p=[(x-14,y+h/2),(x+8,y),(x+w-8,y),(x+w+14,y+h/2),(x+w-8,y+h),(x+8,y+h),(x-14,y+h/2)]; d.polygon([(a*S,b*S) for a,b in p],fill=(0,0,0,235)); ln(p[:4],C['line'],1.2); ln(p[3:],C['accent2'],1.2)
blade(276,24,250,36); blade(98,140,190,32); blade(1322,962,566,30)
for k,i in enumerate(('f','b','l','d','s')):
    y=126+k*58; o=lambda *q:[(42+a,y+b) for a,b in q]; c=C['text'] if i=='l' else C['dim']
    if i=='l': thorn(42,y,33,25,4)
    if i=='f': ln(o((-9,7),(-9,-7),(-3,-7),(0,-4),(9,-4),(9,7),(-9,7)),c,1.8)
    if i=='b': ln(o((-9,-6),(9,-6),(9,6),(-9,6),(-9,-6)),c,1.8); ln(o((-5,0),(1,0)),c,1.8)
    if i=='l': [ln(o((q,-7),(q,7)),c,2) for q in (-6,-1)]; ln(o((3,-6),(7,7)),c,2)
    if i=='d': ln(o((-6,-7),(7,0),(-6,7),(-6,-7)),c,1.8)
    if i=='s': d.ellipse([v*S for v in (34,y-8,46,y+4)],outline=hx(c),width=int(1.8*S)); ln(o((2,2),(9,8)),c,1.8)
def needle(x0,x1,y,h=3.2): d.polygon([(x0*S,y*S),((x0+(x1-x0)*.12)*S,(y-h/2)*S),(x1*S,y*S),((x0+(x1-x0)*.12)*S,(y+h/2)*S)],fill=hx(C['accent2']))
needle(330,900,760); needle(338,470,117,3)
thorn(371,136+23*24+10,7,1.5,4,fill=hx(C['cursor'])+(255,),w=0.01) if 0 else None
I=Image.alpha_composite(A,L.resize((1920,1005),Image.LANCZOS)); t=ImageDraw.Draw(I)
F=lambda w,s:ImageFont.truetype(f'/home/claude/work/jb{w}.ttf',s); G=lambda s:ImageFont.truetype('PirataOne.ttf',s)
t.text((290,33),'Select Board',fill=C['text'],font=F(500,15)); t.text((84,98),'Library Manager',fill=C['text'],font=G(27)); t.text((106,147),'Filter your search...',fill=C['dim'],font=F(500,13)); t.text((86,190),'Type   All',fill=C['dim'],font=F(500,13)); t.text((86,214),'Topic  All',fill=C['dim'],font=F(500,13)); t.text((342,84),'ai_test.ino',fill=C['text'],font=G(26))
exec(re.search(r'^SRC=.*$',open('/home/claude/work/source/mock_dressed.py').read(),re.M).group(0))
for i,l in enumerate(SRC[:26]):
    y=136+i*23; t.text((352-6*len(str(i+1)),y),str(i+1),fill=C['cursor'] if i==24 else K['comment'],font=F(500,14)); x=390
    for q,k in l: f=F(700 if k in('keyword','type') else 500,15); t.text((x,y),q,fill=K[k],font=f); x+=t.textlength(q,font=f)
    if i==24: t.rectangle((x+1,y,x+3,y+19),fill=C['cursor'])
t.text((342,772),'Output',fill=C['text'],font=G(26)); t.text((342,812),'Compilation error: Missing FQBN',fill=C['error'],font=F(500,14))
t.text((1340,968),'Ln 25, Col 6     AI.duino     Ghost text     No board selected',fill=C['text'],font=F(500,14)); I.convert('RGB').save(sys.argv[2])
