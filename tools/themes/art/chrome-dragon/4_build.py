"""Cuts the renders into web parts, packs one preview file, takes test pictures and measures the code contrast."""
import re,base64,os,sys,json,io; os.chdir('/home/claude/ch'); from PIL import Image; import numpy as np
exec(open('page.py').read().split('def body')[0])
b=lambda p:f'data:{"font/woff2" if p.endswith("2") else "image/webp"};base64,'+base64.b64encode(open('/home/claude/cd/ui/'+p,'rb').read()).decode()
h=open('/home/claude/cd/ui/preview.src.html').read()
for n in ic: h=re.sub('#'+n+r'(?=</button>)',lambda m:sv(n),h)
h=h.replace('CODE',code.replace('<b class="caret"></b>',''))
css=re.sub(r'url\(((?:assets|fonts)/[^)]+)\)',lambda m:f'url({b(m[1])})',open('/home/claude/cd/ui/theme.css').read())
h=h.replace('<link rel="stylesheet" href="theme.css">','<style>'+css+'</style>').replace('DRAGON_URL',b('assets/dragon.webp'))
open('/home/claude/cd/ui/preview.html','w').write(h); print('preview',len(h)//1024,'KB')
from playwright.sync_api import sync_playwright
U='file:///home/claude/cd/ui/preview.html'; still='.dragon,.caret,.gleam::before{animation:none!important}.glint{animation:none!important;opacity:.55}'
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]
    def page(w=1920,hh=1005,d=1,s=True):
        q=br.new_page(viewport={'width':w,'height':hh},device_scale_factor=d); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' else None); q.goto(U)
        if s: q.add_style_tag(content=still)
        q.evaluate('async()=>{await document.fonts.ready;for(const i of document.images)await i.decode()}'); q.wait_for_timeout(400); return q
    g=page(); g.screenshot(path='/tmp/e1.png'); J="[document.getElementById('np').textContent,document.getElementById('ide').className,document.getElementById('pos').textContent,document.getElementById('log').textContent.slice(0,60)]"
    # contrast: background without text, against every code colour
    g.add_style_tag(content='.code div,.code s,.log,.tab{color:#0000!important;text-shadow:none!important}.code span{color:#0000!important}'); bg=np.asarray(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))/255.
    g=page(); g.click('#verify'); g.wait_for_timeout(500); g.screenshot(path='/tmp/e2.png'); print('no board',g.evaluate(J))
    g.click('#board'); g.click('#menu button:nth-child(1)'); g.click('#upload'); seen=[]
    for k in range(2): g.wait_for_timeout(1500); seen.append(g.evaluate("document.getElementById('np').textContent")); g.screenshot(path=f'/tmp/h{k}.png')
    print('percent',seen); g.wait_for_timeout(1500); print('after',g.evaluate(J)); g.click('.code>div:nth-child(7)'); print('click 7',g.evaluate(J)[:3]); g.focus('#code'); g.keyboard.press('ArrowDown'); g.keyboard.press('ArrowDown'); print('2x down',g.evaluate(J)[:3]); g.click('.code>div:nth-child(25)'); g.focus('#code'); g.keyboard.press('Control+Space'); g.wait_for_timeout(200); g.screenshot(path='/tmp/e4.png')
    g=page(1366,768); g.screenshot(path='/tmp/e5.png'); g=page(1920,1005,2); g.screenshot(path='/tmp/e6.png'); g=page(2560,1300); g.screenshot(path='/tmp/e7.png')
    g=page(1920,1005,2); g.add_style_tag(content='.top,.txt,.box,.st,.pop,.glint{display:none!important}'); g.screenshot(path='/tmp/eart.png'); print('errors',er); br.close()
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); K_=np.array([.2126,.7152,.0722]); Lb=lin(bg)@K_; hx=lambda s:float(lin(np.array([int(s[i:i+2],16) for i in (1,3,5)])/255)@K_)
col=dict(text='#f2f6f9',comment='#a3bacd',keyword='#ff9a85',type='#8fd0f5',string='#f3d24a',lineno='#91abc2')
for nm,(x0,x1,y0,y1) in {'code to x=900':(390,900,142,735),'code to x=1050':(390,1050,142,735),'gutter':(330,380,142,735),'output':(340,1150,810,940)}.items(): z=np.quantile(Lb[y0:y1,x0:x1],.999); print(nm,{k:round(float((hx(v)+.05)/(z+.05)),2) for k,v in col.items()})
