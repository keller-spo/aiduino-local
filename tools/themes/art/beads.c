#include "rm.h"
/* Chrome signs in a dark lens. One row for each sign, 12 pictures in which the light runs around once. */
#define COLS 12
#define ROWS 5
static float seg(v3 p,float ax,float ay,float bx,float by,float ra,float rb){ float dx=bx-ax,dy=by-ay,t=cl(((p.x-ax)*dx+(p.y-ay)*dy)/(dx*dx+dy*dy),0,1); v3 q=V(p.x-ax-dx*t,p.y-ay-dy*t,(p.z-.12f)*1.25f); return len(q)-mixf(ra,rb,t); }
static float sign(v3 p,int k){ float d=9;
  if(k==0){ d=seg(p,-.44f,.06f,-.13f,-.34f,.045f,.135f); d=smin(d,seg(p,-.13f,-.34f,.50f,.46f,.135f,.018f),.05f); }
  if(k==1){ d=seg(p,-.56f,0,.34f,0,.02f,.12f); d=smin(d,seg(p,.50f,0,.02f,.46f,.13f,.03f),.05f); d=smin(d,seg(p,.50f,0,.02f,-.46f,.13f,.03f),.05f); }
  if(k==2){ d=seg(p,-.26f,-.44f,-.26f,.44f,.10f,.10f); d=smin(d,seg(p,-.26f,.44f,.52f,0,.10f,.09f),.05f); d=smin(d,seg(p,-.26f,-.44f,.52f,0,.10f,.09f),.05f); d=smin(d,len(V(p.x+.02f,p.y,p.z-.12f))-.15f,.03f); }
  if(k==3){ d=seg(p,-.60f,-.02f,-.26f,-.02f,.03f,.075f); d=smin(d,seg(p,-.26f,-.02f,-.06f,.50f,.075f,.06f),.05f); d=smin(d,seg(p,-.06f,.50f,.14f,-.50f,.06f,.06f),.05f); d=smin(d,seg(p,.14f,-.50f,.30f,-.02f,.06f,.075f),.05f); d=smin(d,seg(p,.30f,-.02f,.60f,-.02f,.075f,.03f),.05f); }
  if(k==4){ float r=sqrtf((p.x+.10f)*(p.x+.10f)+(p.y-.10f)*(p.y-.10f))-.32f; d=sqrtf(r*r+(p.z-.12f)*(p.z-.12f)*1.4f)-.085f; d=smin(d,seg(p,.16f,-.16f,.52f,-.50f,.07f,.12f),.07f); d=smin(d,len(V(p.x+.10f,p.y-.10f,p.z-.1f))-.10f,.02f); }
  return d*.85f; }
static float map(v3 p,int k,int*m){ float a=atan2f(p.y,p.x); float r=sqrtf(p.x*p.x+p.y*p.y); float tube=.105f+.028f*sinf(a*2+.9f)+.012f*sinf(a*3-1); float q=r-.875f; float ring=sqrtf(q*q+p.z*p.z)-tube; ring*=.9f;
  float lens=len(V(p.x,p.y,p.z+2.0f))-2.13f; lens=fmaxf(lens,r-.87f)*.95f; float g=sign(p,k); float d=ring; *m=0; if(g<d){d=g;*m=1;} if(lens<d){d=lens;*m=2;} return d; }
static float roll;
static v3 env(v3 d,float ro){ float c=cosf(ro),s=sinf(ro); v3 e=V(c*d.x+s*d.y,-s*d.x+c*d.y,d.z); float y=e.y+.07f*sinf(3*e.x+.7f); v3 k;
  v3 zen=V(.02f,.10f,.75f),blu=V(.08f,.38f,1.35f),ice=V(.9f,1.4f,1.9f),wht=V(2.2f,2.35f,2.5f),blk=V(.004f,.006f,.03f),cob=V(.015f,.07f,.5f),gl=V(.6f,1.f,1.7f);
  if(y>.62f)k=mixv(blu,zen,ss(.62f,.98f,y)); else if(y>.30f)k=mixv(ice,blu,ss(.30f,.62f,y)); else if(y>.05f)k=mixv(wht,ice,ss(.05f,.30f,y)); else if(y>0)k=mixv(blk,wht,ss(0,.05f,y)); else if(y>-.30f)k=mixv(cob,blk,ss(-.30f,-.02f,y)); else if(y>-.68f)k=mixv(gl,cob,ss(-.68f,-.30f,y)); else k=mixv(wht,gl,ss(-1.f,-.68f,y));
  float a=atan2f(e.x,e.y); k=add(k,mul(V(1.9f,2.5f,.16f),.9f*ss(.22f,.06f,fabsf(a-2.2f)))); return k; }
v3 shade(float u,float v){ float px=(u*H+W)*.5f/(W/COLS),py=(H-v*H)*.5f/(H/ROWS); int col=(int)px,row=(int)py; float x=(px-col)*2-1,y=1-(py-row)*2; float ro=col*6.2831853f/COLS;
  v3 o=V(x*1.02f,y*1.02f,2.2f),rd=nor(V(x*.05f,y*.05f,-1)); float t=1.2f; int m; for(int i=0;i<90;i++){v3 p=add(o,mul(rd,t));float d=map(p,row,&m); if(d<.0012f){ int z;float e=.002f;v3 n=nor(V(map(V(p.x+e,p.y,p.z),row,&z)-map(V(p.x-e,p.y,p.z),row,&z),map(V(p.x,p.y+e,p.z),row,&z)-map(V(p.x,p.y-e,p.z),row,&z),map(V(p.x,p.y,p.z+e),row,&z)-map(V(p.x,p.y,p.z-e),row,&z))); v3 r=refl(rd,n);
      if(m==2){ float sh=0;v3 q=V(p.x-.05f,p.y+.09f,p.z); sh=ss(.16f,-.02f,sign(q,row)); v3 c=mixv(V(.004f,.012f,.07f),V(.02f,.12f,.75f),ss(.5f,-1.f,p.y)*ss(1.1f,.3f,sqrtf(p.x*p.x+p.y*p.y))+.06f); c=mul(c,1-.75f*sh); c=add(c,mul(env(r,0),.05f)); float gl=ss(.05f,.0f,fabsf(sqrtf(p.x*p.x+(p.y+.55f)*(p.y+.55f))-1.05f)-.12f)*ss(.0f,.4f,p.y)*ss(.86f,.70f,sqrtf(p.x*p.x+p.y*p.y)); c=add(c,mul(V(.35f,.6f,1.1f),.10f*gl)); return c; }
      v3 c=env(r,ro); float f=powf(1-cl(-dot(rd,n),0,1),3.f); return add(mul(c,m==1?1.f:.94f),mul(V(.10f,.35f,1.2f),.3f*f)); } t+=d; if(t>3.4f)break; } return V(.004f,.01f,.06f); }
