# Paints the walls and signs of a small street in Tokyo. Own drawing, own signs. Free fonts (OFL).
from fontTools.ttLib import TTFont
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random,os,math
S='/home/claude/fonts/node_modules/@fontsource/'
def font(n,px):
    p=f'tex/{n}.ttf'
    if not os.path.exists(p):
        f=TTFont(f'{S}{n}/files/{n}-japanese-400-normal.woff'); f.flavor=None; f.save(p)
    return ImageFont.truetype(p,px)
R=random.Random(7); P=150   # points for one metre
quads=[]
def add(img,axis,pos,a0,a1,y0,y1,em=1.,kind=0):
    n=f'q{len(quads)}'; img=img.convert('RGBA'); open(f'tex/{n}.rgba','wb').write(img.tobytes()); quads.append((n,img.width,img.height,axis,pos,a0,a1,y0,y1,em,kind))
def sign(text,fnt,fg,bg,vertical=True,cell=120,pad=16,rim=None,glow=False):
    f=font(fnt,int(cell*.86)); n=len(text); W,H=(cell+2*pad,cell*n+2*pad) if vertical else (cell*n+2*pad,cell+2*pad)
    im=Image.new('RGBA',(W,H),bg+(255,)); d=ImageDraw.Draw(im)
    if rim: d.rectangle([4,4,W-5,H-5],outline=rim+(255,),width=5)
    for i,c in enumerate(text):
        x,y=(W/2,pad+cell*(i+.5)) if vertical else (pad+cell*(i+.5),H/2)
        if vertical and c=='ー':
            t=Image.new('L',(cell,cell),0); ImageDraw.Draw(t).text((cell/2,cell/2),c,font=f,fill=255,anchor='mm'); t=t.rotate(-90).transpose(Image.FLIP_LEFT_RIGHT); im.paste(Image.new('RGBA',t.size,fg+(255,)),(int(x-cell/2),int(y-cell/2)),t); continue
        d.text((x,y),c,font=f,fill=fg+(255,),anchor='mm')
    return im
def facade(L,H,seed,side):
    r=random.Random(seed); W=int(L*P); Hh=int(H*P); al=Image.new('RGB',(W,Hh),(40,38,44)); em=Image.new('RGB',(W,Hh),(0,0,0)); d=ImageDraw.Draw(al); e=ImageDraw.Draw(em); Y=lambda m:Hh-int(m*P)
    x=0.
    while x<L-.01:
        w=min(L-x,r.uniform(2.6,4.4)); X0=int(x*P); X1=int((x+w)*P); tone=r.choice([(66,60,62),(52,56,66),(74,62,54),(46,46,52),(60,52,58)]); d.rectangle([X0,0,X1,Hh],fill=tone)
        for yy in range(0,Hh,9): d.line([X0,yy,X1,yy],fill=tuple(int(c*.86) for c in tone))
        d.rectangle([X0,0,X0+6,Hh],fill=(16,16,20))
        # ground floor
        k=r.random(); g0,g1=Y(0),Y(2.6); d.rectangle([X0+14,g1,X1-10,g0],fill=(24,22,26))
        if k<.62:  # open shop with warm light
            c=r.choice([(255,186,96),(255,206,130),(255,164,88),(214,236,255)]); a0,a1=X0+int(.25*P),X1-int(.25*P); e.rectangle([a0,Y(2.05),a1,Y(.55)],fill=tuple(int(v*.62) for v in c)); 
            for i in range(int((a1-a0)/26)):  # things on shelves
                sx=a0+i*26+r.randint(0,8); 
                for sh in (.62,1.02,1.42):
                    hh=r.uniform(.12,.30); q=r.random(); e.rectangle([sx,Y(sh+hh),sx+r.randint(9,19),Y(sh)],fill=tuple(int(v*q*.45) for v in r.choice([(255,90,60),(255,220,150),(90,190,255),(255,255,240),(120,255,170)])))
            for bx in range(a0,a1,int(.62*P)): d.rectangle([bx-3,Y(2.1),bx+3,Y(.5)],fill=(18,14,12)); e.rectangle([bx-3,Y(2.1),bx+3,Y(.5)],fill=(0,0,0))
            # curtain
            nc=r.choice([(150,24,30),(28,44,110),(30,84,60)]); nn=4; nw=(a1-a0)/nn
            for i in range(nn): d.rectangle([a0+i*nw+3,Y(2.12),a0+(i+1)*nw-3,Y(1.62)],fill=nc); e.rectangle([a0+i*nw+3,Y(2.12),a0+(i+1)*nw-3,Y(1.62)],fill=tuple(int(v*.28) for v in nc)); 
            f=font('yusei-magic',int(.38*P)); t=r.choice(['ら','酒','そば','部品','茶']); 
            for i,ch in enumerate((t*4)[:nn]): e.text((a0+(i+.5)*nw,Y(1.87)),ch,font=f,fill=(190,182,170),anchor='mm')
        elif k<.85: # shutter
            for yy in range(g1,g0,8): d.line([X0+20,yy,X1-16,yy],fill=(70,72,80),width=4)
            f=font('reggae-one',int(.5*P)); d.text(((X0+X1)/2,Y(1.3)),r.choice(['回路','夜','東']),font=f,fill=(120,60,90),anchor='mm')
        # shop board above
        bc=r.choice([(255,236,200),(255,80,60),(60,190,255),(255,210,60),(130,255,190)]); e.rectangle([X0+24,Y(2.98),X1-20,Y(2.62)],fill=tuple(int(v*.70) for v in bc)); t=r.choice(['電子部品','はんだ工房','中古基板','らーめん','やきとり','深夜食堂','無線と真空管','抵抗専門店','古本']); f=font(r.choice(['dela-gothic-one','rocknroll-one']),int(.27*P)); dark=(22,12,10) if sum(bc)>560 else (255,250,240); e.text(((X0+X1)/2,Y(2.80)),t,font=f,fill=dark,anchor='mm')
        # floors above
        for fl in range(int((H-3.2)/2.7)+1):
            by=3.5+fl*2.7; n=max(1,int(w/1.15)); 
            for i in range(n):
                wx=x+(i+.5)*w/n; a,b=int((wx-.38)*P),int((wx+.38)*P); lit=r.random(); d.rectangle([a-6,Y(by+1.36),b+6,Y(by+.04)],fill=(20,20,24))
                if lit<.40:
                    c=r.choice([(255,190,110),(255,214,150),(190,220,255),(255,150,110)]); v=r.uniform(.20,.58); e.rectangle([a,Y(by+1.3),b,Y(by+.1)],fill=tuple(int(q*v) for q in c)); 
                    if r.random()<.6: e.rectangle([a,Y(by+1.3),a+int((b-a)*r.uniform(.2,.5)),Y(by+.1)],fill=tuple(int(q*v*.55) for q in c))
                    e.line([(a+b)//2,Y(by+1.3),(a+b)//2,Y(by+.1)],fill=(0,0,0),width=5); 
                else: d.rectangle([a,Y(by+1.3),b,Y(by+.1)],fill=(30,36,52)); d.line([a,Y(by+1.1),b,Y(by+.9)],fill=(60,70,96),width=3)
                if r.random()<.45: d.rectangle([a+4,Y(by-.08),a+int(.62*P),Y(by-.60)],fill=(150,150,154)); d.ellipse([a+12,Y(by-.12),a+12+int(.42*P),Y(by-.12)+int(.42*P)],fill=(60,62,68))
            if r.random()<.5:
                d.rectangle([X0+10,Y(by+.25),X1-10,Y(by-.12)],fill=tuple(int(c*.8) for c in tone)); [d.line([q,Y(by+.72),q,Y(by+.2)],fill=(96,96,104),width=3) for q in range(X0+14,X1-10,18)]; d.line([X0+10,Y(by+.72),X1-10,Y(by+.72)],fill=(120,120,128),width=5)
        px=X0+r.randint(14,30); d.rectangle([px,0,px+9,Y(2.7)],fill=(88,84,84)); x+=w
    # rain dirt
    noise=Image.effect_noise((W//3,Hh//40),60).resize((W,Hh)); al=Image.composite(al,Image.new('RGB',al.size,(14,14,18)),noise.point(lambda v:min(255,int(v*1.5)))); return al,em
def wall(L,H,seed,x,z0):
    al,em=facade(L,H,seed,x); n=len(quads); add(al,0,x,z0,z0+L,0,H,1.,1); add(em,0,x,z0,z0+L,0,H,2.2,2)
wall(16,11,3,-1.95,-1.0); wall(18,12,8,-2.15,15.0); wall(17,12,5,1.95,-1.0); wall(20,11,14,2.2,16.0)
RED,WHITE,YEL,CY,PINK,GRN,INK,BLU=(255,40,44),(255,250,240),(255,206,44),(60,214,255),(255,60,150),(50,240,150),(16,10,14),(30,70,255)
def hang(text,fnt,fg,bg,side,z,y1,w=.62,rim=None,em=2.4,out=.12):
    im=sign(text,fnt,fg,bg,rim=rim); h=w*im.height/im.width; x0=(-1.95+out) if side<0 else (1.95-out-w); add(im,2,z,x0,x0+w,y1-h,y1,em,2)
hang('ラーメン','dela-gothic-one',WHITE,RED,-1,3.6,5.3,.66,WHITE,1.7); hang('電子部品','dela-gothic-one',INK,YEL,1,4.6,6.1,.74,INK,1.5); hang('抵抗','rampart-one',CY,(6,14,34),1,3.1,3.75,.52,CY,2.6); hang('酒場','reggae-one',WHITE,(20,20,120),-1,6.0,4.6,.60,CY,2.2)
hang('カラオケ','rocknroll-one',PINK,(30,4,24),1,7.6,6.9,.74,PINK,2.8); hang('喫茶','kaisei-tokumin',WHITE,(20,110,70),-1,8.4,6.8,.70,WHITE,1.8); hang('発光素子','dotgothic16',GRN,(4,26,18),1,10.6,5.2,.66,GRN,2.8); hang('焼鳥','yusei-magic',WHITE,RED,-1,10.8,5.4,.66,YEL,1.9)
hang('薬','dela-gothic-one',WHITE,(20,160,80),1,13.4,7.6,1.0,WHITE,1.9); hang('半田付け','dela-gothic-one',WHITE,BLU,-1,13.6,7.6,.8,CY,2.0); hang('古本','kaisei-tokumin',INK,(255,236,200),1,16.4,5.2,.8,RED,1.4); hang('夜','rampart-one',PINK,(24,4,30),-1,17.2,5.0,.9,PINK,2.8); hang('真空管','dela-gothic-one',YEL,(120,20,10),1,20.,8.4,1.0,YEL,2.0); hang('回路横丁','reggae-one',WHITE,RED,-1,22.,8.8,1.1,WHITE,1.9); hang('ゲーム','rocknroll-one',CY,(6,12,40),1,25.,7.,1.1,CY,2.8)
# lanterns in two rows
def lantern(ch):
    im=Image.new('RGBA',(120,170),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle([38,4,82,14],fill=(20,14,12,255)); d.rectangle([38,154,82,166],fill=(20,14,12,255))
    for y in range(12,156):
        t=(y-84)/72; w=54*math.sqrt(max(0,1-t*t*.72)); 
        for x in range(int(60-w),int(60+w)): u=(x-60)/54; k=max(0,1-u*u*.8-.25*t*t)*(.86 if y%12<2 else 1); d.point((x,y),fill=(int(255*min(1,k*1.05)),int(74*k*k),int(36*k*k),255))
    d.text((60,84),ch,font=font('yusei-magic',66),fill=(20,6,6,255),anchor='mm'); return im
for i in range(9):
    z=2.6+i*1.75; ch='夜市回路横丁祭灯光'[i%9]
    add(lantern(ch),2,z,-1.55,-1.27,2.62-.0*i,3.02,2.1,2); add(lantern(ch),2,z+.8,1.24,1.52,2.70,3.10,2.1,2)
# wires over the street
for z,y,sg in ((3.2,6.6,.4),(5.4,7.4,-.3),(8.,7.,.5),(11.5,8.2,.2),(15.,8.6,-.4)):
    im=Image.new('RGBA',(800,160),(0,0,0,0)); d=ImageDraw.Draw(im); 
    for k in range(4): d.line([(x,20+k*13+int(70*(1-((x-400)/400)**2)*(.6+.13*k))) for x in range(0,801,10)],fill=(6,6,10,255),width=3)
    add(im,2,z,-1.95,1.95,y-.6,y+.4,0.,3)
# vending machine at the right
im=Image.new('RGBA',(180,340),(200,24,34,255)); d=ImageDraw.Draw(im); d.rectangle([14,16,166,196],fill=(255,252,240,255)); 
for r_ in range(4):
    for c in range(7): d.rectangle([20+c*21,24+r_*43,34+c*21,54+r_*43],fill=R.choice([(30,120,220),(220,40,40),(40,160,80),(250,190,40),(60,40,30),(240,120,180)])+(255,)); d.rectangle([20+c*21,58+r_*43,34+c*21,62+r_*43],fill=(120,200,255,255))
d.rectangle([28,260,150,310],fill=(20,20,24,255)); d.rectangle([120,206,160,244],fill=(60,60,66,255)); add(im,2,5.2,1.02,1.90,.05,1.80,1.25,2)
sd=Image.new('RGB',(140,340),(120,14,22)); add(sd,0,1.02,5.2,5.9,.05,1.80,1.,1)
# somebody with a clear umbrella
im=Image.new('RGBA',(420,640),(0,0,0,0)); d=ImageDraw.Draw(im); d.pieslice([30,20,390,330],180,360,fill=(120,150,190,110)); 
for a in (0,60,120,180,240,300,360): d.line([(210,22),(30+a,176)],fill=(210,225,255,190),width=3)
d.arc([30,20,390,330],180,360,fill=(225,238,255,255),width=5); d.line([(210,10),(210,300)],fill=(190,200,215,255),width=4)
C=(12,12,18,255); d.ellipse([172,150,248,236],fill=C); d.rounded_rectangle([140,226,280,440],46,fill=C); d.polygon([(142,300),(278,300),(292,470),(130,470)],fill=C); d.rounded_rectangle([156,440,204,622],14,fill=C); d.rounded_rectangle([216,440,264,622],14,fill=C); d.rounded_rectangle([256,240,296,330],18,fill=C); add(im,2,7.4,-.42,.58,.0,1.62,.16,3)
# the end of the street: towers far away
im=Image.new('RGBA',(900,1100),(0,0,0,0)); d=ImageDraw.Draw(im); 
for i in range(26):
    w=R.randint(50,130); x=R.randint(-30,870); h=R.randint(300,860); d.rectangle([x,1100-h,x+w,1100],fill=(20+R.randint(0,14),24+R.randint(0,14),48+R.randint(0,20),255))
    for yy in range(1100-h+14,1100,17):
        for xx in range(x+7,x+w-8,13):
            if R.random()<.36: d.rectangle([xx,yy,xx+6,yy+8],fill=R.choice([(255,200,120),(180,215,255),(255,170,110)])+(255,))
    if h>640: d.ellipse([x+w//2-5,1100-h-8,x+w//2+5,1100-h+2],fill=(255,40,40,255))
add(im,2,48.,-9.,9.,0,21.,.50,2)
open('tex/scene.txt','w').write(f'{len(quads)}\n'+'\n'.join(' '.join(map(str,q)) for q in quads)); print(len(quads))
