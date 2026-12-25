import sys,os
OUT=os.path.abspath("../out")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport=dict(width=1920,height=1005)); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    g.goto('file://'+OUT+'/preview.html'); g.wait_for_timeout(1800); g.screenshot(path='../out/window.png')
    g.goto('about:blank'); g.goto('file://'+OUT+'/preview.html#p52'); g.wait_for_timeout(1800); g.screenshot(path='../out/window-compiling.png')
    if len(sys.argv)>1:
        g.goto('about:blank'); g.goto('file://'+OUT+'/preview.html'); g.click('#verify'); g.wait_for_timeout(8300); g.screenshot(path='../work/done.png'); g.wait_for_timeout(5500); g.click('#upload',modifiers=['Shift']); g.wait_for_timeout(6200); g.screenshot(path='../work/fail.png')
    print('js errors:',er); b.close()
