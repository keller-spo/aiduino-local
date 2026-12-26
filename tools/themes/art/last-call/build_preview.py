"""python3 build_preview.py -> out/preview.html (one file) and work/live.html"""
import re,base64
O='../out/'; b=lambda p,m:f'data:{m};base64,'+base64.b64encode(open(p,'rb').read()).decode()
css=open('theme.css').read(); css=re.sub(r'url\(((?:ui/|art)[\w./-]+)\)',lambda m:'url('+b(O+m[1],'image/webp')+')',css)
F='../fonts/'; import glob; ff=lambda pat:b((glob.glob(F+pat)+glob.glob(F+'*/package/files/'+pat))[0],'font/woff2')
css=''.join("@font-face{font-family:'%s';font-weight:%s;font-style:%s;src:url(%s)}"%(n,w,'italic' if 'italic' in q else 'normal',ff(q)) for n,w,q in (('Jost',400,'jost-latin-400-normal.woff2'),('Jost',500,'jost-latin-500-normal.woff2'),('Bodoni Moda',400,'bodoni-moda-latin-400-italic.woff2'),('JetBrains Mono',400,'jetbrains-mono-latin-400-normal.woff2'),('JetBrains Mono',500,'jetbrains-mono-latin-500-normal.woff2')))+css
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
btn=lambda x,k,g,t,c='',id='':f'<button class="btn {c}" id="{id}" aria-label="{t}" title="{t}" style="left:{x}px">{sv(k)}</button>'
B=btn(24,'ok','','Verify','','verify')+btn(78,'up','','Upload','ink','upload')+btn(132,'dbg','','Debug','off')+btn(1796,'plot','','Serial Plotter')+btn(1849,'mon','','Serial Monitor')
ic=''.join(f'<div class="ico{" on" if k=="lib" else ""}" style="top:{y}px">{sv(k)}</div>' for k,y in (('fold',10),('brd',66),('lib',122),('no',178),('sea',234),('usr',806)))+'<div class="ico" style="top:290px;display:block;text-align:center;padding-top:8px;font-size:19px;line-height:17px;color:inherit">AI<div style="font-size:10px;line-height:11px">duino</div></div>'
sug=''.join(f'<div><u class="{c}"></u><span><b>{a}</b>&nbsp;{z}</span>{"<em>Serial connection to the computer</em>" if i==0 else ""}</div>'.replace('</b>&nbsp;','</b><span style="margin-left:10px"></span>') for i,(a,z,c) in enumerate((('Ser','ial','r'),('Ser','vo','y'),('ser','ialEventRun','r'),('ser','vo_t','y'),('Ser','voPin_t','y'),('Ser','ver','y'),('Ser','ial2','r'),('Ser','ial3','r'),('Ser','ial1','r'),('SER','IAL',''),('SER','IAL_8N1',''))))
H=f'''<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Last Call</title><style>{css}</style><body>
<div class="world"></div><div class="spill"></div>
{B}<div class="abs board chev">Select Board</div>
<div class="frame side"><div class="fill">{ic}<div class="abs ttl">Library Manager</div><div class="abs inp">Filter your search</div><div class="abs lab" style="top:126px">Type</div><div class="abs sel chev" style="top:116px">All</div><div class="abs lab" style="top:170px">Topic</div><div class="abs sel chev" style="top:160px">All</div></div></div>
<div class="frame edit"><div class="fill"><div class="art"><div class="lay lampl"></div><div class="dimm"></div></div><div class="abs name">ai_test.ino</div><div class="abs dots">...</div><div class="code">{code}</div></div></div>
<div class="frame out"><div class="run"></div><div class="fill"><div class="abs ttl" id="ot">Output</div><div class="abs msg" id="msg">Missing FQBN (Fully Qualified Board Name)

Compilation error: Missing FQBN (Fully Qualified Board Name)</div></div></div>
<div class="abs pop sug">{sug}</div>
<div class="whisky"></div>
<div class="stat" style="left:30px"><span>Offline</span><span>Ln 25, Col 6</span><span>AI.duino</span><span>Ghost text</span><span>No board selected</span></div>
<script>
const B=document.body,$=i=>document.getElementById(i);let run=0,word='Compiling';
function head(t,n){{$('ot').textContent=t;if(n!=null){{const e=document.createElement('span');e.textContent=n;$('ot').append(e)}}}}
function show(p){{B.style.setProperty('--p',p);head(word,Math.round(p*100)+' %')}}
function go(name,ok){{const id=++run,M=$('msg');M.dataset.t??=M.textContent;M.textContent='';fit();B.classList.remove('fail');B.classList.add('busy');document.querySelector('.sug').style.display='none';word=name;const t0=performance.now(),T=7500,end=ok?1:.62;(function f(t){{if(id!=run)return;const p=Math.max(0,Math.min(end,(t-t0)/T));show(p);if(p<end)return requestAnimationFrame(f);
 if(ok){{head(name=='Compiling'?'Compiled':'Uploaded');setTimeout(()=>{{if(id==run)B.classList.remove('busy')}},700);setTimeout(()=>{{if(id==run){{B.style.setProperty('--p',0);head('Output')}}}},2600)}}else{{B.classList.add('fail');head('Stopped','62 %');M.textContent=M.dataset.t;fit();setTimeout(()=>{{if(id==run){{B.classList.remove('busy','fail');B.style.setProperty('--p',0);head('Output')}}}},5200)}}}})(t0)}}
function fit(){{const m=$('msg');B.classList.toggle('long',m.offsetLeft+m.scrollWidth>1000||m.scrollHeight>140)}}
$('verify').onclick=()=>go('Compiling',true);$('upload').onclick=e=>go('Uploading',!e.shiftKey);
const h=location.hash.slice(1);if(h=='long'){{$('msg').textContent='In file included from ai_test.ino:1:0:\\nai_test.ino: In function void setup():\\nai_test.ino:25:3: error: ser was not declared in this scope; did you mean Serial? Check the spelling of the name, or add the library that declares it to the top of the sketch.';fit();document.querySelector('.sug').style.display='none'}}
if(h[0]=='p'){{B.classList.add('busy');document.querySelector('.sug').style.display='none';show(+h.slice(1)/100);$('msg').textContent=''}}
</script></body></html>'''
open(O+'preview.html','w').write(H); print(len(H)//1024,'KB')
