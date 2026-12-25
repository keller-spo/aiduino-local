"""python3 build_preview.py -> out/preview.html (one file) and work/live.html"""
import re,base64
O='../out/'; b=lambda p,m:f'data:{m};base64,'+base64.b64encode(open(p,'rb').read()).decode()
css=open('theme.css').read(); css=re.sub(r'url\(((?:ui/|art)[\w./-]+)\)',lambda m:'url('+b(O+m[1],'image/webp')+')',css)
F='../fonts/'; import glob; ff=lambda pat:b(glob.glob(F+pat)[0],'font/woff2')
css="@font-face{font-family:Marcellus;src:url(%s)}@font-face{font-family:'IBM Plex Mono';font-weight:400;src:url(%s)}@font-face{font-family:'IBM Plex Mono';font-weight:500;src:url(%s)}"%(ff('marcellus-latin-400-normal.woff2'),ff('ibm-plex-mono-latin-400-normal.woff2'),ff('ibm-plex-mono-latin-500-normal.woff2'))+'@font-face{font-family:Federo;src:url(%s)}'%ff('federo-latin-400-normal.woff2')+css
C='''<k>#include</k> <s><Servo.h></s>

<m>// Robot arm: follows the hand that waves above the sensor</m>
<k>const</k> <t>int</t> TRIG_PIN = <n>7</n>;
<k>const</k> <t>int</t> ECHO_PIN = <n>8</n>;
<k>const</k> <t>int</t> LED_PIN  = <n>13</n>;
<k>const</k> <t>float</t> SMOOTH = <n>0.18</n>;

<t>Servo</t> arm;
<t>float</t> angle = <n>90</n>;
<t>unsigned long</t> lastPrint = <n>0</n>;

<t>float</t> <c>readDistance</c>() {
  <c>digitalWrite</c>(TRIG_PIN, LOW);
  <c>delayMicroseconds</c>(<n>2</n>);
  <c>digitalWrite</c>(TRIG_PIN, HIGH);
  <c>delayMicroseconds</c>(<n>10</n>);
  <c>digitalWrite</c>(TRIG_PIN, LOW);
  <t>long</t> time = <c>pulseIn</c>(ECHO_PIN, HIGH, <n>25000</n>);
  <k>return</k> time == <n>0</n> ? <n>400.0</n> : time / <n>58.0</n>;
}

<t>void</t> <c>setup</c>() {
  <t>Serial</t>.<c>begin</c>(<n>115200</n>);
  ser
  <c>pinMode</c>(TRIG_PIN, OUTPUT);
  <c>pinMode</c>(ECHO_PIN, INPUT);'''.split('\n')
def ln(i,l):
    l=l.replace('<Servo.h>','&lt;Servo.h&gt;'); l=re.sub(r'<(/?)([ktcsnm])>',lambda m:'</span>' if m[1] else f'<span class="{m[2]}">',l)
    return f'<div class="{"cur" if i==25 else "l"}"><i>{i}</i>{l}{"<span class=caret></span>" if i==25 else ""}</div>'
code=''.join(ln(i+1,l) if l else f'<div class=l><i>{i+1}</i></div>' for i,l in enumerate(C))
I=dict(ok='<path d="M4 12.5l5.5 6L20 6"/>',up='<path d="M3 12h17M13 5l7 7-7 7"/>',dbg='<path d="M9 5l11 7-11 7V5zM3 8h3M2 12h4M3 16h3"/>',plot='<path d="M2 14h4l3-9 5 15 3-8h5"/>',mon='<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M11 11h.01"/>',
 fold='<path d="M3 6h7l2 3h9v11H3z"/>',brd='<rect x="4" y="5" width="14" height="14" rx="1"/><path d="M8 5v5h5M18 9h3M18 14h3"/>',lib='<path d="M4 4h4v16H4zM9 4h4v16H9zM14.5 5l3.6-1L22 19l-3.700 1z"/>',no='<circle cx="12" cy="12" r="8.500"/><path d="M6 18L18 6"/>',sea='<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',usr='<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.500 19c1-4 10-4 11 0"/>')
sv=lambda k:f'<svg viewBox="0 0 24 24" aria-hidden="true">{I[k]}</svg>'
btn=lambda x,k,g,t,c='',id='':f'<button class="btn {c}" id="{id}" aria-label="{t}" title="{t}" style="left:{x}px;background-image:url(ui/button-{g}.webp)">{sv(k)}</button>'
B=btn(36,'ok','sage','Verify','','verify')+btn(98,'up','garnet','Upload','','upload')+btn(160,'dbg','ebony','Debug','off')+btn(1766,'plot','ebony','Serial Plotter')+btn(1828,'mon','ebony','Serial Monitor')
B=re.sub(r'url\((ui/[\w.-]+)\)',lambda m:"url('"+b(O+m[1],'image/webp')+"')",B)
ic=''.join(f'<div class="ico{" on" if k=="lib" else ""}" style="top:{y}px">{sv(k)}</div>' for k,y in (('fold',8),('brd',64),('lib',120),('no',176),('sea',232),('usr',778)))+'<div class="ico" style="top:288px;display:block;text-align:center;padding-top:9px;font-size:20px;line-height:17px;color:#9d9480">AI<div style="font-size:10px;line-height:11px">duino</div></div>'
sug=''.join(f'<div><u class="{c}"></u><span><b>{a}</b>&nbsp;{z}</span>{"<em>Serial connection to the computer</em>" if i==0 else ""}</div>'.replace('</b>&nbsp;','</b><span style="margin-left:10px"></span>') for i,(a,z,c) in enumerate((('Ser','ial','r'),('Ser','vo','y'),('ser','ialEventRun','r'),('ser','vo_t','y'),('Ser','voPin_t','y'),('Ser','ver','y'),('Ser','ial2','r'),('Ser','ial3','r'),('Ser','ial1','r'),('SER','IAL',''),('SER','IAL_8N1',''))))
pets=[b(O+f'ui/petal-{k}.webp','image/webp') for k in (1,2,3,4)]
hair='<div class="hair"></div>'
H=f'''<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Garnet Blossom</title><style>{css}</style><body>
<div class="world"></div><div class="hair" style="inset:7px"></div>
{B}<div class="abs board chev">{hair}Select Board</div>
<div class="abs crest"></div><div class="abs name" id="name">ai_test</div><div class="abs sub" id="sub">No board selected</div>
<div class="frame side"><div class="fill"><div class="rail"></div><div class="abs etch"></div>{ic}<div class="abs ttl">Library Manager</div><div class="abs flo"></div><div class="abs inp">Filter your search...</div><div class="abs" style="left:76px;top:124px;color:var(--dim)">Type</div><div class="abs sel chev" style="left:144px;top:116px">All</div><div class="abs" style="left:76px;top:160px;color:var(--dim)">Topic</div><div class="abs sel chev" style="left:144px;top:152px">All</div></div></div>
<div class="frame edit"><div class="fill"><div class="art"><div class="light"></div><div class="dim"></div><div id="air"></div></div><div class="ct"></div><div class="cb"></div><div class="bar"><div class="tab">ai_test.ino</div><div class="abs dots">...</div></div><div class="mark" style="top:567px"></div><div class="code">{code}</div></div><div class="lit"></div></div>
<div class="abs crest lit" style="inset:auto;left:785px;top:1.6px;border:0;border-image:none"></div>
<div class="spill"></div><div class="abs etch over"></div><div class="abs div"></div>
<div class="frame out"><div class="fill"><div class="bar"><div class="tab" style="min-width:124px">Output</div></div><div class="abs msg" id="msg">Missing FQBN (Fully Qualified Board Name)

Compilation error: Missing FQBN (Fully Qualified Board Name)</div></div></div>
<div class="abs pop sug">{hair}{sug}</div>
<div class="abs pop prog">{hair}<h3 id="ph">Compiling</h3><p id="pp">0 %</p><div class="buds">{"".join("<s>"+"".join(f'<span style="background-position:{k*33.3333}% 0"></span>' for k in range(4))+"</s>" for _ in range(5))}</div></div>
<div class="stat" style="left:38px"><span>Offline</span></div><div class="stat" style="right:38px"><span>Ln 25, Col 6</span><span>AI.duino</span><span>Ghost text</span><span>No board selected</span></div>
<script>
const P={pets},B=document.body,air=document.getElementById('air'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let run=0;
// one loose petal now and then, always on the picture side, never over the code
function petal(x0,delay){{ if(still)return; const e=document.createElement('div');e.className='pet';e.style.backgroundImage='url('+P[Math.random()*4|0]+')';const s=26+Math.random()*18;e.style.width=e.style.height=s+'px';air.append(e);
 const x=x0??900+Math.random()*560,T=15000+Math.random()*7000,ph=Math.random()*6,t0=performance.now()+(delay||0);(function f(t){{const q=(t-t0)/T;if(q>=1)return e.remove();if(q>=0){{const sw=Math.sin(q*9+ph);e.style.transform=`translate(${{x-q*150+sw*46}}px,${{-50+q*680+Math.cos(q*18+ph)*8}}px) rotate(${{ph*57+q*200+sw*34}}deg) scaleX(${{.45+.55*Math.abs(Math.cos(q*7+ph))}})`}}else e.style.transform='translateY(-99px)';requestAnimationFrame(f)}})(performance.now())}}
setTimeout(petal,2500);setInterval(()=>document.hidden||petal(),38000);
const S=[...document.querySelectorAll('.buds s')];
function show(p){{B.style.setProperty('--p',p);S.forEach((s,i)=>{{const k=Math.max(0,Math.min(3,Math.floor((p*5-i)*3.999)));[...s.children].forEach((c,j)=>c.classList.toggle('on',j==k))}});document.getElementById('pp').textContent=Math.round(p*100)+' %'}}
function go(name,ok){{const id=++run,M=document.getElementById('msg');M.dataset.t??=M.textContent;M.textContent='';B.classList.remove('done','fail');B.classList.add('busy');document.querySelector('.sug').style.display='none';ph.textContent=name;const t0=performance.now(),T=6500,end=ok?1:.62;(function f(t){{if(id!=run)return;const p=Math.min(end,(t-t0)/T);show(p);if(p<end)return requestAnimationFrame(f);
 B.classList.add(ok?'done':'fail');M.textContent=ok?'':M.dataset.t;ph.textContent=ok?'In full bloom':'Stopped';if(ok)for(let i=0;i<7;i++)petal(900+Math.random()*580,i*420);setTimeout(()=>{{if(id==run)B.classList.remove('busy','done','fail')}},ok?5200:4200)}})(t0)}}
const ph=document.getElementById('ph');show(0);verify.onclick=()=>go('Compiling',true);upload.onclick=e=>go('Uploading',!e.shiftKey);
const h=location.hash.slice(1);if(h[0]=='p'){{B.classList.add('busy');document.querySelector('.sug').style.display='none';show(+h.slice(1)/100);document.getElementById('msg').textContent='';[760,1120,1330].forEach((x,i)=>petal(x,-3000-i*3300))}}
</script></body></html>'''
open(O+'preview.html','w').write(H); print(len(H)//1024,'KB')
