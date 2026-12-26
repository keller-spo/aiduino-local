#include "rm.h"
/* Sheets of light: each has one crisp edge and fades out slowly on the other side, like silk in front of a window at dawn */
typedef struct{float c,t,a1,f1,p1,a2,f2,p2,soft,edge,r,g,b,k,x0,x1;}sheet;
static const sheet S[]={
 {-.95f,.42f,.30f,.9f,.3f,.05f,2.6f,1.f,.95f,.010f,.05f,.62f,.50f,.55f,-1.9f,1.2f},
 {-.62f,.30f,.34f,1.05f,1.2f,.06f,2.2f,.4f,.62f,.006f,.10f,.85f,.62f,.62f,-1.4f,1.5f},
 {-.30f,.12f,.36f,1.2f,2.2f,.05f,2.9f,2.f,.46f,.005f,.20f,.95f,1.05f,.50f,-1.8f,1.3f},
 {.05f,.32f,.30f,.95f,3.1f,.04f,2.4f,.2f,.55f,.007f,.12f,.55f,1.15f,.46f,-1.5f,2.f},
 {-.78f,.55f,.22f,1.3f,.8f,.05f,3.1f,3.f,.40f,.004f,.55f,1.05f,.25f,.70f,-.6f,1.9f},
 {-.45f,.50f,.27f,1.15f,1.6f,.03f,2.7f,1.3f,.30f,.0035f,.95f,1.15f,.35f,.75f,-.2f,1.9f},
 {.42f,-.10f,.26f,1.0f,4.2f,.05f,2.1f,.9f,.70f,.008f,.06f,.42f,.95f,.42f,-1.9f,1.1f},
 {-.10f,.62f,.20f,1.4f,.2f,.03f,3.3f,.6f,.22f,.003f,.70f,1.15f,1.05f,.55f,.0f,1.9f}};
v3 shade(float u,float v){ float r=sqrtf((u-1.25f)*(u-1.25f)*.55f+(v-.05f)*(v-.05f)); v3 c=mixv(V(.004f,.020f,.070f),V(.008f,.085f,.18f),ss(2.0f,.4f,r)); c=add(c,mul(V(.01f,.20f,.17f),ss(-.1f,-1.3f,v)*ss(2.4f,.2f,fabsf(u-.3f)))); c=add(c,mul(V(.02f,.10f,.34f),ss(.1f,1.2f,v)*.8f));
  c=add(c,mul(V(.55f,1.05f,.75f),.55f*expf(-r*r*3.4f))); c=add(c,mul(V(1.1f,1.25f,.8f),.45f*expf(-r*r*16.f)));
  for(int i=0;i<8;i++){ const sheet*s=S+i; float w=.05f*(fbm(u*1.3f+i*5,i*2.f,3)-.5f); float y=s->c+s->t*u*.5f+s->a1*sinf(u*s->f1+s->p1)+s->a2*sinf(u*s->f2+s->p2)+w; float d=v-y; float len=ss(s->x0-.7f,s->x0+.9f,u)*ss(s->x1+.8f,s->x1-.5f,u);
    float under=d<0?expf(d/s->soft*2.6f)*ss(0,-s->edge*3,d)+0:0; float folds=.62f+.38f*sinf(u*(5.5f+i)+d*(7+2*i)+3*fbm(u*2+i,d*2,3)); float body=under*(.45f+.75f*folds*folds); float line=expf(-fabsf(d)/(s->edge))*1.25f+expf(-fabsf(d)/(s->edge*7))*.35f; float glow=d>0?expf(-d/(s->soft*.18f))*.16f:0;
    v3 k=V(s->r,s->g,s->b); v3 hot=mixv(k,V(1.3f,1.5f,1.4f),.62f); c=mul(c,1-.18f*under*len); c=add(c,mul(add(mul(k,body*.34f+glow),mul(hot,line*(.25f+.75f*ss(.35f,.7f,fbm(u*1.4f+i*3,1.f,3))))),s->k*len)); }
  /* fine threads that follow the light */
  for(int i=0;i<16;i++){ float y=-.62f+.018f*i*(1+.8f*sinf(u*.9f+1))+.33f*sinf(u*1.08f+1.35f)+.27f*u+.05f*sinf(u*2.4f+.6f); float d=fabsf(v-y); c=add(c,mul(V(.55f,1.1f,.8f),.20f*expf(-d/.0016f)*ss(-.9f,.6f,u)*(1-i/18.f))); }
  return c; }
