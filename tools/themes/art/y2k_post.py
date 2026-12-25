import sys; sys.path.insert(0,'.')
from post import *
from PIL import Image,ImageDraw,ImageFont
W,H=2880,1620
a=load('c2_big.raw',W,H); a=cv2.resize(a,(2560,1440),interpolation=cv2.INTER_AREA); W,H=2560,1440
a=bloom(a,1.15,k=(.30,.26,.20))
g=(1.6,1.35,1.1)  # bgr of the glints
for x,y,r,k in [(1745,190,330,1.5),(2128,412,170,1.1),(1270,565,120,1.0),(1105,520,90,.8),(980,870,120,1.),(2200,985,190,1.2),(1610,1290,130,.9),(690,790,60,.7),(560,570,40,.6)]: star(a,x,y,r,g,k)
a=srgb(aces(a*.92))
im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)[...,::-1]).convert('RGB')
o=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(o); F=lambda s:ImageFont.truetype('/home/claude/fonts/michroma.ttf',s*2)
def t(x,y,s,txt,v=200): d.text((x*2,y*2),txt,fill=v,font=F(s))
def cross(x,y,s=16,v=190): d.line([(x-s)*2,y*2,(x+s)*2,y*2],fill=v,width=3); d.line([x*2,(y-s)*2,x*2,(y+s)*2],fill=v,width=3)
for x,y in [(1290,150),(2430,150),(1290,1290),(2430,1290),(1010,720)]: cross(x,y)
t(1320,140,13,'LIQUID METAL / 01'); t(2150,1300,11,'FIG. 7  SURFACE TENSION',170); t(1320,1282,11,'47.6 / 74.9',170)
import random; random.seed(7); x=2290
while x<2420: w=random.choice([2,2,3,5]); d.rectangle([x*2,1238*2,(x+w)*2,1276*2],fill=170); x+=w+random.choice([2,3,4])
for i in range(41): d.line([(1290+i*8)*2,1240*2,(1290+i*8)*2,(1240+(14 if i%5==0 else 7))*2],fill=150,width=2)
o=o.resize((W,H),Image.LANCZOS); im.paste(Image.new('RGB',(W,H),(226,240,255)),mask=o.point(lambda v:int(v*.8)))
im=np.asarray(im).astype(np.float32)/255; im=grain(im[...,::-1],.010); save(im,'y2k.webp',88); save(cv2.resize(im,(1280,720),interpolation=cv2.INTER_AREA),'y2k_s.png')
