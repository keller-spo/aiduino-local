"""Cuts the renders into web parts, packs one preview file, takes test pictures and measures the code contrast."""
import re,base64,os,sys,json,io; os.chdir('/home/claude/ch'); from PIL import Image; import numpy as np
exec(open('page.py').read().split('def body')[0])
if '--art' in sys.argv:
    a=Image.open('r/lily2x.png').convert('RGBA'); print(a.size); a.crop((2320,0,3840,2010)).save('ui/assets/lily.webp',quality=90,method=6)
    for i in range(24): Image.open(f'bloom/{i:02d}.png').convert('RGBA').save(f'ui/assets/bloom-{i:02d}.webp',quality=86,method=6)
b=lambda p:f'data:{"font/woff2" if p.endswith("2") else "image/webp"};base64,'+base64.b64encode(open('ui/'+p,'rb').read()).decode()
h=open('ui/preview.src.html').read()
for n in ic: h=re.sub('#'+n+r'(?=</button>)',lambda m:sv(n),h)
h=h.replace('CODE',code.replace('<b class="caret"></b>',''))
css=re.sub(r'url\(((?:assets|fonts)/[^)]+)\)',lambda m:f'url({b(m[1])})',open('ui/theme.css').read())
h=h.replace('<link rel="stylesheet" href="theme.css">','<style>'+css+'</style>').replace('<script src="theme.js"></script>','<script>'+open('ui/theme.js').read()+'</script>').replace('LILY_URL',b('assets/lily.webp')).replace('FRAMES)','['+','.join('"'+b(f'assets/bloom-{i:02d}.webp')+'"' for i in range(24))+'])')
open('ui/preview.html','w').write(h); print('preview',len(h)//1024,'KB')
from playwright.sync_api import sync_playwright
U='file:///home/claude/ch/ui/preview.html'; still='.lily,.caret{animation:none!important}.glint{animation:none!important;opacity:.9}'
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]
    def page(w=1920,hh=1005,d=1,s=True):
        q=br.new_page(viewport={'width':w,'height':hh},device_scale_factor=d); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' else None); q.goto(U)
        if s: q.add_style_tag(content=still)
        q.evaluate('async()=>{await document.fonts.ready;await flower.ready}'); q.wait_for_timeout(400); return q
    g=page(); g.screenshot(path='/tmp/c1.png'); J="[document.getElementById('num').textContent,document.getElementById('ide').className,document.getElementById('pos').textContent,document.getElementById('log').textContent.slice(0,60)]"
    # contrast: background without text, against every code colour
    g.add_style_tag(content='.code div,.code s,.log,.tab{color:#0000!important;text-shadow:none!important}.code span{color:#0000!important}'); bg=np.asarray(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))/255.
    g=page(); g.click('#verify'); g.wait_for_timeout(500); g.screenshot(path='/tmp/c2.png'); print('no board',g.evaluate(J))
    g.click('#board'); g.click('#menu button:nth-child(1)'); g.click('#upload'); seen=[]
    for k in range(9): g.wait_for_timeout(700); seen.append(g.evaluate("+document.getElementById('num').textContent")); (k==4) and g.screenshot(path='/tmp/c3.png')
    print('percent',seen); g.wait_for_timeout(1500); print('after',g.evaluate(J)); g.click('.code>div:nth-child(7)'); print('click 7',g.evaluate(J)[:3]); g.focus('#code'); g.keyboard.press('ArrowDown'); g.keyboard.press('ArrowDown'); print('2x down',g.evaluate(J)[:3]); g.click('.code>div:nth-child(25)'); g.focus('#code'); g.keyboard.press('Control+Space'); g.wait_for_timeout(200); g.screenshot(path='/tmp/c4.png')
    g=page(1366,768); g.screenshot(path='/tmp/c5.png'); g=page(1920,1005,2); g.screenshot(path='/tmp/c6.png'); g=page(2560,1300); g.screenshot(path='/tmp/c7.png')
    g=page(1920,1005,2); g.add_style_tag(content='.num,.top,.side,.ed,.out,.st,.pop,.glint{display:none!important}'); g.screenshot(path='/tmp/art.png'); print('errors',er); br.close()
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); K_=np.array([.2126,.7152,.0722]); Lb=lin(bg)@K_; hx=lambda s:float(lin(np.array([int(s[i:i+2],16) for i in (1,3,5)])/255)@K_)
col=dict(text='#0d1a33',comment='#4a5c79',keyword='#b32000',type='#0b4aa8',string='#7f4500',lineno='#4a5c79')
for nm,(x0,x1,y0,y1) in {'code to x=900':(390,900,130,735),'code to x=1150':(390,1150,130,735),'gutter':(330,380,130,735),'output':(340,1150,810,940)}.items(): z=np.quantile(Lb[y0:y1,x0:x1],.001); print(nm,{k:round((z+.05)/(hx(v)+.05),2) for k,v in col.items()})
