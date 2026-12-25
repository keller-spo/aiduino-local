#include "rm.h"
/* A puffy four-pointed star of liquid chrome with a ring, and drops that fly off to the left */
static float star(v3 p){ p=rz(p,.16f); float x=fabsf(p.x),y=fabsf(p.y),z=p.z; float ax=x+1e-4f,ay=y*.86f+1e-4f; float k=powf(powf(ax,.62f)+powf(ay,.62f),1/.62f); /* concave diamond */
  float r=1.62f; float d=(k-r)*.36f; float thick=.36f*powf(cl(1-k/(r+.25f),0,1),.62f)+.02f; float dz=fabsf(z)-thick; float q=smin(-d,-dz,.18f); return -q*.55f; }
static float map(v3 p,int*m){ v3 q=sub(p,V(1.32f,.06f,0)); v3 s=ry(rx(q,-.12f),.52f); float d=star(s); *m=0;
  float w=.012f*sinf(5*s.x+2*s.y)*sinf(4*s.y-1.5f*s.z); d+=w;
  v3 t=rx(rz(q,-.42f),.36f); float ring=sdT(t,1.62f,.045f+.02f*sinf(atan2f(t.z,t.x)*1.f+.6f)); d=smin(d,ring,.12f);
  v3 t2=rx(rz(q,.5f),-.62f); float ring2=sdT(t2,2.06f,.013f); if(ring2<d){d=ring2;}
  static const float b[11][4]={{-.42f,.62f,.3f,.15f},{-.75f,-.52f,.5f,.105f},{-1.12f,.3f,-.2f,.07f},{-.18f,-.82f,.2f,.06f},{-1.62f,-.34f,.1f,.042f},{.25f,.98f,-.4f,.08f},{-2.1f,.52f,-.3f,.028f},{2.35f,-.72f,.4f,.12f},{-.62f,.68f,.36f,.07f},{2.62f,.7f,-.5f,.09f},{-1.0f,-.62f,.42f,.05f}};
  for(int i=0;i<11;i++){v3 c=sub(p,V(b[i][0],b[i][1],b[i][2]));c.y*=1-.1f*(i%3);d=smin(d,len(c)-b[i][3],.1f);} return d; }
static v3 env(v3 d){ /* a studio in blue, lilac and white: bright above, a hard dark horizon, soft strips of light */
  float y=d.y+.06f*sinf(3*d.x+1)+.03f*sinf(9*d.x+4*d.z); v3 c; v3 deep=V(.02f,.015f,.09f),ind=V(.10f,.09f,.42f),blu=V(.32f,.50f,1.05f),ice=V(1.25f,1.45f,1.75f),lil=V(.95f,.62f,1.35f),pnk=V(1.5f,.55f,1.05f);
  if(y<-.28f)c=mixv(V(.30f,.22f,.75f),lil,ss(-.28f,-.95f,y)); else if(y<-.02f)c=mixv(V(.30f,.22f,.75f),deep,ss(-.28f,-.10f,y)); else if(y<.10f)c=mixv(deep,ind,ss(-.02f,.10f,y)); else if(y<.34f)c=mixv(ind,blu,ss(.10f,.34f,y)); else c=mixv(blu,ice,ss(.34f,.8f,y));
  float a=atan2f(d.x,d.z); float st=ss(.10f,.0f,fabsf(a+.9f)-.10f)*ss(-.1f,.25f,d.y); c=add(c,mul(V(2.2f,2.3f,2.6f),st)); float s2=ss(.06f,.0f,fabsf(a-1.35f)-.05f)*ss(-.5f,.1f,d.y); c=add(c,mul(pnk,1.2f*s2)); float s3=ss(.2f,0,fabsf(a-2.6f)-.2f)*ss(-.3f,.2f,-d.y); c=add(c,mul(V(.1f,.9f,1.2f),.7f*s3)); return c; }
static v3 bg(float u,float v){ float r=sqrtf((u-.95f)*(u-.95f)+(v-.05f)*(v-.05f)*1.3f); v3 c=mixv(V(.012f,.010f,.045f),V(.115f,.085f,.38f),ss(2.1f,.1f,r)); c=add(c,mul(V(.10f,.16f,.52f),.75f*ss(1.15f,.0f,r))); c=add(c,mul(V(.42f,.10f,.42f),.30f*ss(1.0f,0,sqrtf((u-1.75f)*(u-1.75f)+(v+.75f)*(v+.75f))))); 
  /* floor of light, like an old start-up screen */
  if(v<-.52f){float z=1/( -v-.47f),x=(u-.4f)*z; float gx=fabsf(fr(x*.8f)-.5f),gz=fabsf(fr(z*.62f)-.5f); float w=.006f*z+.008f; float l=ss(.5f-w*1.5f,.5f,gx)+ss(.5f-w*2.4f,.5f,gz); c=add(c,mul(V(.30f,.36f,1.1f),.20f*cl(l,0,1)*ss(18.f,2.f,z)*ss(-1.9f,.6f,u))); }
  float dots=0; float gx=fr(u*26)-.5f,gy=fr(v*26)-.5f; if(gx*gx+gy*gy<.006f)dots=1; c=add(c,mul(V(.35f,.42f,1.f),.05f*dots*ss(-.9f,.7f,u)*ss(-.35f,.1f,v))); return c; }
v3 shade(float u,float v){ v3 ro=V(0.f,0.f,5.2f),rd=nor(V(u*.40f,v*.40f,-1)); float t=2.6f; int m=0; float mind=9; for(int i=0;i<140;i++){v3 p=add(ro,mul(rd,t));float d=map(p,&m);if(d<.0008f*t){ /* hit */
      float e=.0016f;v3 n=nor(V(map(add(p,V(e,0,0)),&m)-map(sub(p,V(e,0,0)),&m),map(add(p,V(0,e,0)),&m)-map(sub(p,V(0,e,0)),&m),map(add(p,V(0,0,e)),&m)-map(sub(p,V(0,0,e)),&m)));
      v3 r=refl(rd,n); v3 c=env(r); /* one more bounce, so that ring and drops mirror in the star */
      float tt=.05f;for(int j=0;j<44;j++){v3 q=add(p,mul(r,tt));float dd=map(q,&m);if(dd<.002f){v3 n2=nor(V(map(add(q,V(e,0,0)),&m)-dd,map(add(q,V(0,e,0)),&m)-dd,map(add(q,V(0,0,e)),&m)-dd));c=mul(env(refl(r,n2)),.85f);break;}tt+=dd;if(tt>4)break;}
      float f=powf(1-cl(-dot(rd,n),0,1),2.2f); float ph=6.2f*(f*1.1f+.12f*n.x+.18f*p.y); v3 film=V(.55f+.45f*cosf(ph),.55f+.45f*cosf(ph-2.0f),.6f+.4f*cosf(ph-4.1f)); c=mv(c,mixv(V(.92f,.94f,1.f),mul(film,1.35f),.16f+.42f*f)); c=add(c,mul(V(.5f,.45f,1.1f),.35f*f)); return c; }
    if(d<mind)mind=d; t+=d*.85f; if(t>9.5f)break;} v3 c=bg(u,v); c=add(c,mul(V(.25f,.30f,.95f),.22f*expf(-mind*7.f))); return c; }
