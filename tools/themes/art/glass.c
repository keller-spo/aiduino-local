#include "rm.h"
/* Early morning: a green hill of light, thin veils of glass that the wind has folded, dew, a low sun. Everything is made here, nothing is a copy of a wallpaper. */
static float ribbon(float u,float v,float*edge,float c,float amp,float fr1,float ph,float w,float tilt){ float y=c+amp*sinf(u*fr1+ph)+amp*.45f*sinf(u*fr1*2.3f+ph*1.7f)+tilt*u; float ww=w*(.55f+.45f*sinf(u*1.1f+ph*2.f)); float d=(v-y)/ww; *edge=d; return ss(1.f,.0f,fabsf(d)); }
v3 shade(float u,float v){ float y=v*.5f+.5f; v3 top=V(.010f,.110f,.33f),mid=V(.035f,.40f,.72f),low=V(.55f,.95f,1.00f),sun=V(1.25f,1.35f,1.10f);
  v3 c=mixv(low,mid,ss(.18f,.58f,y)); c=mixv(c,top,ss(.50f,1.10f,y)); float dx=u-1.02f,dy=v+.12f; float r=sqrtf(dx*dx+dy*dy*1.5f); c=add(c,mul(sun,.95f*expf(-r*3.1f))); c=add(c,mul(V(.10f,.55f,.35f),.35f*expf(-r*1.1f)));
  float ang=atan2f(dy,dx); float rays=fbm(ang*3.2f+4,r*.15f,4); c=add(c,mul(V(.55f,.9f,.75f),.38f*ss(.44f,.82f,rays)*ss(2.6f,.15f,r)*ss(-.35f,.25f,v))); 
  float cl1=fbm(u*1.1f+3,v*3.4f+1.f,6)*fbm(u*2.6f+9,v*6.f,5); c=mixv(c,V(.92f,1.05f,1.12f),.62f*ss(.22f,.46f,cl1)*ss(-.25f,.35f,v)*ss(1.05f,.5f,v));
  /* hills, far to near */
  for(int i=0;i<4;i++){ float h=-.30f-.17f*i+.085f*(1+.5f*i)*sinf(u*(1.05f-.13f*i)+i*2.1f+.6f)+.03f*sinf(u*2.7f+i*4); float d=h-v; if(d>0){ float t=i/3.f; v3 a=mixv(V(.10f,.55f,.52f),V(.035f,.34f,.045f),t),b=mixv(V(.45f,.95f,.70f),V(.42f,.82f,.05f),t); float slope=(1.05f-.13f*i)*cosf(u*(1.05f-.13f*i)+i*2.1f+.6f); float light=ss(-.9f,.9f,slope*(dx<0?1:-1))*.55f+.45f; float g=fbm(u*(30-4*i)+d*8,d*(70-10*i)+i*9,3); v3 k=mixv(b,a,ss(.0f,.42f,d)); k=mul(k,(.50f+.75f*light)*(.86f+.30f*g*(.3f+.7f*t))); k=add(k,mul(sun,.40f*ss(.030f,.0f,d)*ss(2.2f,.2f,fabsf(dx)))); k=mixv(k,V(.55f,.95f,.95f),(.55f-.18f*i)*ss(.0f,.12f,.12f-d*.2f)); c=mixv(c,k,ss(0,.006f,d)); } }
  /* folded veils of glass */
  static const float R[7][6]={{.34f,.17f,1.25f,.4f,.34f,.10f},{.10f,.21f,1.05f,1.7f,.28f,.05f},{.52f,.13f,1.5f,2.9f,.20f,-.06f},{-.08f,.18f,1.35f,3.7f,.20f,.16f},{.24f,.24f,.95f,4.6f,.16f,-.10f},{.68f,.10f,1.2f,5.5f,.24f,.12f},{.02f,.14f,1.7f,.9f,.10f,.02f}};
  static const float C[7][3]={{.35f,.95f,.95f},{.50f,1.05f,.55f},{.60f,.90f,1.25f},{.85f,1.10f,.40f},{.35f,.80f,1.20f},{.55f,.95f,1.10f},{1.1f,1.15f,.75f}};
  for(int i=0;i<7;i++){ float e,m=ribbon(u,v,&e,R[i][0],R[i][1],R[i][2],R[i][3],R[i][4],R[i][5]); if(m<=0)continue; float fade=ss(-2.1f,-.2f,u)*ss(2.2f,1.2f,u)*.9f+.1f; float body=.10f+.17f*ss(-.3f,1.f,e); float rim=expf(-fabsf(e-.93f)*26)*.85f+expf(-fabsf(e+.95f)*32)*.40f; float sheen=expf(-powf((e-.35f)*3.2f,2))*(.16f+.30f*ss(.45f,.75f,fbm(u*2.2f+i*7,i*3.f,3))); float str=.05f*sinf(e*46+sinf(u*3+i)*4)*ss(1.f,.5f,fabsf(e)); v3 k=V(C[i][0],C[i][1],C[i][2]); c=add(mul(c,1-.10f*m*fade),mul(k,(m*body+rim*ss(0,.1f,m+.06f)+sheen+m*str)*fade*.62f)); }
  /* light circles from the dew */
  for(int i=0;i<34;i++){ float x=-1.75f+3.55f*h2(i,1.3f),z=-1.02f+1.0f*powf(h2(i,4.1f),1.5f),s=.012f+.060f*powf(h2(i,7.7f),2.4f); float d=sqrtf((u-x)*(u-x)+(v-z)*(v-z))/s; if(d<1.3f){ float a=ss(1.02f,.96f,d)*(.10f+.24f*ss(.4f,1.f,d))*(.3f+.7f*h2(i,2.2f)); c=add(c,mul(mixv(V(.8f,1.2f,.6f),V(.7f,1.1f,1.3f),h2(i,9.f)),a*.8f)); } }
  return c; }
