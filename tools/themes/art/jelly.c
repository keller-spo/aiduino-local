// Jellyfish that glow in the deep sea. Own work.
#include "rm_nomain.h"
#include <string.h>
static float*A;static int WW,HH;
static void dotp(float x,float y,float r,v3 c){int x0=(int)(x-3*r),x1=(int)(x+3*r)+1,y0=(int)(y-3*r),y1=(int)(y+3*r)+1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=WW)x1=WW-1;if(y1>=HH)y1=HH-1;for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){float d=((i-x)*(i-x)+(j-y)*(j-y))/(r*r);if(d>9)continue;float k=expf(-d*1.4f);float*q=A+3*(j*WW+i);q[0]+=c.x*k;q[1]+=c.y*k;q[2]+=c.z*k;}}
static float rnd(int a,int b){return h2(a*1.7f+.3f,b*2.3f+.9f);}
static void jelly(float cx,float cy,float S,float tilt,v3 c,v3 c2,int id,float k){float ct=cosf(tilt),st=sinf(tilt);
#define PUT(px,py,rr,cc) {float X_=(px),Y_=(py);dotp(cx+(X_*ct-Y_*st)*S,cy+(X_*st+Y_*ct)*S,(rr)*S,cc);}
 /* bell: many thin lines around a dome, seen a little from below */
 int M=64;for(int m=0;m<M;m++){float a=6.2831853f*m/M,ca=cosf(a),sa=sinf(a);int rib=m%8==0;for(int i=0;i<170;i++){float t=i/169.f,th=t*1.72f;float rr=sinf(th)*(1+.06f*sinf(th*2))*(t>.93f?1-.9f*(t-.93f):1),yy=-cosf(th)*.86f;float x=rr*ca,y=yy+.20f*rr*sa+.03f*sinf(a*8)*ss(.8f,1,t);float edge=powf(fabsf(ca),3.f)*.9f+.18f;float b=k*(rib?.075f:.024f)*edge*(.35f+.8f*t*t);PUT(x,y,rib?.011f:.008f,mul(mixv(c,c2,t*.6f),b));}}
 for(int r=0;r<5;r++){float th=.55f+r*.27f;for(int i=0;i<420;i++){float a=6.2831853f*i/420,rr=sinf(th);PUT(rr*cosf(a),-cosf(th)*.86f+.20f*rr*sinf(a),.008f,mul(c,k*.022f));}}
 for(int i=0;i<900;i++){float a=6.2831853f*i/900,rr=sinf(1.70f)*.985f;float y=.11f+.20f*rr*sinf(a)+.035f*sinf(a*16);PUT(rr*cosf(a),y,.012f,mul(c2,k*.075f));}
 /* four rings inside */ for(int q=0;q<4;q++){float a0=q*1.5708f+.5f,ox=.34f*cosf(a0),oy=-.40f+.08f*sinf(a0);for(int i=0;i<260;i++){float a=6.2831853f*i/260;if(a>5.4f)continue;PUT(ox+.125f*cosf(a+a0),oy+.065f*sinf(a+a0),.018f,mul(c2,k*.045f));}}
 for(int i=0;i<1300;i++){float a=6.28f*rnd(i,id),r=sqrtf(rnd(i,id+3))*.92f;PUT(r*cosf(a),-.42f*sqrtf(1-r*r*.9f)-.18f+.14f*r*sinf(a),.05f,mul(c,k*.017f));}
 /* arms: ruffled ribbons */ for(int q=0;q<7;q++){float x0=(q-3)*.13f,ph=rnd(q,id+7)*6.28f,len=2.2f+1.5f*rnd(q,id+8);for(int i=0;i<900;i++){float t=i/899.f,y=-.18f+t*len;float w=.10f*(1-t)*(1+.4f*sinf(t*40+ph));float x=x0*(1+.8f*t)+.20f*t*sinf(t*4.2f+ph)+.10f*sinf(t*9+ph*2)*t;float f=sinf(t*70+ph)*w;v3 cc=mul(mixv(c2,c,t),k*.050f*(1-t)*(1-t*.3f));PUT(x+f,y+.02f*cosf(t*70),.020f*(1-.5f*t),cc);PUT(x-f*.6f,y,.016f,mul(cc,.7f));}}
 /* threads */ for(int q=0;q<46;q++){float a=6.2831853f*q/46,x0=.95f*cosf(a),y0=.12f+.19f*sinf(a),ph=rnd(q,id+11)*6.28f,len=2.4f+3.2f*rnd(q,id+12);for(int i=0;i<620;i++){float t=i/619.f;float x=x0*(1-.30f*t+.16f*t*t)+.26f*t*sinf(t*5.f+ph)+.07f*t*sinf(t*17+ph*3)-.35f*t*t*sinf(tilt*2),y=y0+t*len;float bead=(i%31==0)?3.2f:1;PUT(x,y,.0065f*(bead>1?2.1f:1),mul(mixv(c2,c,t),k*.055f*bead*(1-t)));}}}
v3 shade(float u,float v){return V(0,0,0);}
int main(int n,char**a){WW=atoi(a[1]);HH=atoi(a[2]);A=calloc(3L*WW*HH,4);float s=HH/1440.f;for(int j=0;j<HH;j++)for(int i=0;i<WW;i++){float u=(2.f*i-WW)/HH,v=1-2.f*j/HH;float*q=A+3*(j*WW+i);v3 c=mixv(V(.0015f,.006f,.018f),V(.004f,.055f,.095f),ss(-.9f,1.2f,v+.25f*u));for(int k=0;k<6;k++){float x=u*.9f+v*.35f,w=.09f+.07f*k*.3f,cx=-.6f+k*.42f+.05f*sinf(k*3.f);c=add(c,mul(V(.010f,.085f,.115f),expf(-(x-cx)*(x-cx)/(w*w*(1.4f-v)))*ss(-.7f,1.1f,v)*.32f));}float f=fbm(u*1.4f+3,v*1.4f,5);c=mul(c,.22f+.55f*f);q[0]=c.x;q[1]=c.y;q[2]=c.z;}
 for(int i=0;i<900;i++){float x=rnd(i,1)*WW,y=rnd(i,2)*HH,m=powf(rnd(i,3),8.f);v3 c=rnd(i,4)>.8f?V(.5f,.9f,.6f):V(.25f,.75f,1.f);dotp(x,y,(1.1f+4*m)*s,mul(c,.05f+.7f*m));}
 jelly(2280*s,330*s,60*s,.35f,V(.10f,.35f,.8f),V(.30f,.25f,.9f),5,.55f);jelly(1130*s,240*s,46*s,-.3f,V(.08f,.45f,.75f),V(.12f,.6f,.8f),9,.45f);jelly(1420*s,820*s,88*s,-.42f,V(.10f,.60f,.95f),V(.55f,.30f,1.f),3,.8f);jelly(1800*s,440*s,232*s,.22f,V(.10f,.70f,1.05f),V(1.05f,.32f,.95f),1,1.f);
 FILE*f=fopen(a[4],"wb");fwrite(A,4,3L*WW*HH,f);fclose(f);return 0;}
