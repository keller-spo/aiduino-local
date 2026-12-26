#include "rm.h"
/* A blade star of liquid chrome: four long points, four short ones, two rings and drops that tear off to the left */
/* one point of the star: thick at the root, hollow curve to a needle tip, a soft edge along its back */
static float spike(v3 p,float ax,float ay,float az,float L,float r0,float pw){ float t=(p.x*ax+p.y*ay+p.z*az)/L; float tt=cl(t,-.05f,1); v3 q=V(p.x-ax*tt*L,p.y-ay*tt*L,p.z-az*tt*L); float w=1-cl(t,0,1); float r=r0*powf(w,pw)+.0025f;
  float sx=q.x*-ay+q.y*ax,sz=q.z; float al=q.x*ax+q.y*ay+q.z*az; float m=powf(powf(fabsf(sx)+1e-5f,1.45f)+powf(fabsf(sz)*1.35f+1e-5f,1.45f),1/1.45f); float e=sqrtf(m*m+al*al); return (e-r)*.62f; }
static float body(v3 s){ float d=9; static const float k[9][6]={ /* angle, length, root, power, lean, blend */
  {1.571f,2.05f,.40f,1.75f,.10f,.20f},{-1.571f,1.95f,.40f,1.75f,-.08f,.20f},{3.1416f,2.25f,.38f,1.8f,.12f,.20f},{0.f,1.95f,.40f,1.75f,-.1f,.20f},
  {.80f,1.12f,.24f,1.5f,.2f,.15f},{2.34f,1.22f,.24f,1.5f,.25f,.15f},{-.78f,1.18f,.24f,1.5f,.2f,.15f},{-2.36f,1.05f,.24f,1.5f,.3f,.15f},{2.75f,.8f,.12f,1.3f,.5f,.09f}};
  for(int i=0;i<9;i++){ float c=cosf(k[i][0]),n=sinf(k[i][0]),l=1/sqrtf(1+k[i][4]*k[i][4]); d=smin(d,spike(s,c*l,n*l,k[i][4]*l,k[i][1],k[i][2],k[i][3]),k[i][5]); } return smin(d,(len(V(s.x,s.y,s.z*1.1f))-.34f)*.8f,.22f); }
static float map(v3 p){ v3 q=sub(p,V(1.18f,-.02f,0)); v3 s=mul(ry(rx(q,.17f),-.30f),.90f); s=rz(s,.21f);
  s.x+=.13f*sinf(1.15f*s.y+.4f); s.y+=.11f*sinf(1.2f*s.x-.3f);
  float d=body(s)*1.05f;
  d+=.010f*sinf(6*s.x+2*s.y)*sinf(5*s.y-1.5f*s.x);
  v3 t=rx(rz(q,-.50f),.30f); float an=atan2f(t.z,t.x); float ring=sdT(t,1.42f,.058f+.034f*sinf(an+.9f)); d=smin(d,ring,.20f);
  v3 t2=rx(rz(q,.62f),-.52f); d=smin(d,sdT(t2,1.98f,.010f+.006f*sinf(atan2f(t2.z,t2.x)*2)),.05f);
  static const float b2[12][4]={{-.46f,.50f,.3f,.150f},{-.74f,.60f,.3f,.075f},{-.80f,-.46f,.5f,.115f},{-1.02f,-.55f,.45f,.05f},{-1.22f,.22f,-.2f,.062f},{-.20f,-.86f,.2f,.065f},{-1.72f,-.26f,.1f,.036f},{.12f,1.02f,-.4f,.085f},{-2.2f,.44f,-.3f,.024f},{2.52f,-.80f,.4f,.125f},{2.72f,.55f,-.5f,.08f},{.55f,-1.02f,.5f,.05f}};
  for(int i=0;i<12;i++){v3 c=sub(p,V(b2[i][0],b2[i][1],b2[i][2]));c.x*=1-.12f*(i%2);d=smin(d,(len(c)-b2[i][3])*.96f,.12f);} return d; }
static v3 env(v3 d){ /* open sky over a black edge: what real chrome lettering mirrors */
  float y=d.y+.05f*sinf(2.6f*d.x+.7f)+.022f*sinf(7*d.x+3*d.z); v3 c;
  v3 zen=V(.010f,.045f,.42f),blu=V(.05f,.28f,1.25f),ice=V(.80f,1.35f,1.9f),wht=V(2.3f,2.45f,2.6f),blk=V(.004f,.006f,.022f),cob=V(.012f,.05f,.40f),gl=V(.55f,.95f,1.65f);
  if(y>.62f)c=mixv(blu,zen,ss(.62f,.98f,y)); else if(y>.30f)c=mixv(ice,blu,ss(.30f,.62f,y)); else if(y>.05f)c=mixv(wht,ice,ss(.05f,.30f,y)); else if(y>.0f)c=mixv(blk,wht,ss(.0f,.05f,y)); else if(y>-.30f)c=mixv(cob,blk,ss(-.30f,-.02f,y)); else if(y>-.68f)c=mixv(gl,cob,ss(-.68f,-.30f,y)); else c=mixv(wht,gl,ss(-1.f,-.68f,y));
  float a=atan2f(d.x,d.z); c=add(c,mul(V(3.2f,3.3f,3.5f),ss(.10f,.03f,fabsf(a+1.0f))*ss(-.15f,.15f,d.y))); /* strip lights */
  c=add(c,mul(V(1.9f,2.5f,.16f),1.5f*ss(.24f,.06f,fabsf(a-1.70f))*ss(-.7f,-.2f,d.y)*ss(.75f,.3f,d.y))); /* the acid one */
  c=add(c,mul(V(2.4f,.34f,.10f),.55f*ss(.12f,.02f,fabsf(a-2.55f))*ss(-.6f,-.1f,d.y)*ss(.4f,.1f,d.y))); return c; }
static v3 bg(float u,float v){ float r=sqrtf((u-1.12f)*(u-1.12f)+(v+.02f)*(v+.02f)); v3 ink=V(.0035f,.0065f,.030f),cob=V(.006f,.050f,.62f),sky=V(.10f,.42f,1.35f),wh=V(.95f,1.25f,1.55f);
  v3 c=mixv(ink,cob,ss(2.45f,.75f,r)); c=mixv(c,sky,.80f*ss(1.30f,.25f,r)); c=mixv(c,wh,.46f*ss(.86f,.0f,r));
  /* fine rings around the star like the scale of an instrument */
  float w=.0022f; float rr[4]={1.02f,1.045f,1.36f,1.72f}; for(int i=0;i<4;i++){float an=atan2f(v+.02f,u-1.12f); float gate=i==2?(fr(an*28.65f)<.28f):i==3?(sinf(an*3+.5f)>-.2f):1; float l=ss(w*(i==2?7:1.6f),w*.4f,fabsf(r-rr[i]))*gate; c=add(c,mul(V(.55f,.85f,1.4f),l*(i==1?.34f:.22f)));}
  /* dots of a printed picture, larger towards the light */
  float s=30.f,gu=u*s*.8660f+v*s*.5f,gv=-u*s*.5f+v*s*.8660f; float dx=fr(gu)-.5f,dy=fr(gv)-.5f; float lum=ss(2.3f,.9f,r)*ss(.55f,1.3f,r); float rad=.30f*lum; float dd=sqrtf(dx*dx+dy*dy); c=add(c,mul(V(.06f,.26f,1.1f),.42f*ss(rad+.05f,rad-.05f,dd)*(rad>.03f)));
  return c; }
static v3 nrm(v3 p,float e){return nor(V(map(add(p,V(e,0,0)))-map(sub(p,V(e,0,0))),map(add(p,V(0,e,0)))-map(sub(p,V(0,e,0))),map(add(p,V(0,0,e)))-map(sub(p,V(0,0,e)))));}
v3 shade(float u,float v){ v3 ro=V(0,0,5.4f),rd=nor(V(u*.395f,v*.395f,-1)); float t=2.8f,mind=9; for(int i=0;i<150;i++){v3 p=add(ro,mul(rd,t));float d=map(p); if(d<.0007f*t){ v3 n=nrm(p,.0014f); v3 r=refl(rd,n); v3 c=env(r); float tt=.04f; for(int j=0;j<46;j++){v3 q=add(p,mul(r,tt));float dd=map(q);if(dd<.002f){c=mul(env(refl(r,nrm(q,.003f))),.82f);break;}tt+=dd;if(tt>4)break;}
      float f=powf(1-cl(-dot(rd,n),0,1),3.f); float ph=5.2f*(f+.14f*n.x+.12f*p.y); v3 film=V(.62f+.38f*cosf(ph),.62f+.38f*cosf(ph-1.6f),.68f+.32f*cosf(ph-3.2f)); c=mv(c,mixv(V(.90f,.95f,1.f),mul(film,1.3f),.10f+.30f*f)); return add(c,mul(V(.10f,.35f,1.2f),.30f*f)); }
    if(d<mind)mind=d; t+=d*.8f; if(t>9.5f)break;} return add(bg(u,v),mul(V(.05f,.22f,1.0f),.20f*expf(-mind*8.f))); }
