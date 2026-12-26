"""films the compile animation by stepping it frame by frame"""
import subprocess,os
from playwright.sync_api import sync_playwright
OUT=os.path.abspath('../out'); FPS=25; W,H=1920,1004
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-vf','crop=1920:1004:0:0,format=yuv420p','-c:v','libx264','-crf','19','-preset','medium','-movflags','+faststart',OUT+'/compile.mp4'],stdin=subprocess.PIPE)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport=dict(width=1920,height=1005)); g.goto('file://'+OUT+'/preview.html'); g.wait_for_timeout(1200)
    g.add_style_tag(content='*{transition:none!important;animation:none!important}.sug{display:none!important}'); g.evaluate("$('msg').textContent='';B.classList.add('busy');word='Compiling'")
    T=6.0; N=int(FPS*10)
    for i in range(N):
        t=i/FPS; k=min(1,max(0,(t-.8)/T)); r=1-sm(.8+T+.7,.8+T+1.8,t); w=1-sm(.8+T+1.4,.8+T+2.5,t); 
        h="head('Output')" if t<.8 or t>.8+T+2. else ("head('Compiled')" if k>=1 else "head('Compiling','%d %%')"%round(k*100))
        g.evaluate("([k,r,w])=>{B.style.setProperty('--p',k);document.querySelector('.run').style.opacity=r;const e=document.querySelector('.whisky');e.style.opacity=Math.max(0,Math.min(1,(k-.66)*6.5))*w;document.querySelector('.lampl').style.opacity=.02+.24*k*w}",[k,r if t>=.8 else 0,w]); g.evaluate(h); ff.stdin.write(g.screenshot(type='jpeg',quality=95))
    b.close()
ff.stdin.close(); ff.wait(); print(os.path.getsize(OUT+'/compile.mp4')//1024,'KB')
