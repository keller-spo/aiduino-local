import re
D='/home/claude/src/AI.duino/tools/themes/src/'
class Th:
    def __init__(s,t): s.p=D+t+'.theme'; s.s=open(s.p).read(); s.t=t
    def r(s,*rs):
        for a,b in rs:
            assert a in s.s,(s.t,a[:90]); s.s=s.s.replace(a,b)
        return s
    def cut(s,a,b,new): i=s.s.index(a); j=s.s.index(b,i+len(a)); s.s=s.s[:i]+new+s.s[j:]; return s
    def sec(s,name,body): i=s.s.index(f'=== {name}\n'); j=s.s.find('\n=== ',i+4); j=len(s.s) if j<0 else j+1; s.s=s.s[:i]+f'=== {name}\n{body.strip()}\n'+s.s[j:]; return s
    def drop(s,name): i=s.s.index(f'=== {name}\n'); j=s.s.find('\n=== ',i+4); s.s=s.s[:i]+s.s[j+1:]; return s
    def save(s): open(s.p,'w').write(s.s)
PHOTO=lambda y,over='':"let photo = null; part('art', tools => { photo = tools.photo({ y: %s });%s tools.onDispose(() => { photo = null; }); });\n"%(y,(' '+over) if over else '')
