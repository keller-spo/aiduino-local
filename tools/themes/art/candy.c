// A soft pink mould with candy in it, seen from above. Own work.
#include "rm.h"
static __thread int mat;static __thread float edge_;
static float L2(float x,float y){return sqrtf(x*x+y*y);}
static float heart(float x,float y){x=fabsf(x);y+=.62f;y*=.92f;if(y+x>1.f)return L2(x-.25f,y-.75f)-.35355f;float a=L2(x,y-1.f),t=.5f*fmaxf(x+y,0),b=L2(x-t,y-t);return fminf(a,b)*(x-y>0?1:-1);}
static float starf(float x,float y,float r,float rf){const float a=.628318f,b=atan2f(x,y);float l=L2(x,y),m=fr(b/(2*a)+.5f)*2*a-a;x=l*sinf(fabsf(m));y=l*cosf(m);/* point r, valley r*rf */float px=0,py=r,qx=r*rf*sinf(a),qy=r*rf*cosf(a),ex=qx-px,ey=qy-py,wx=x-px,wy=y-py,t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),dx=wx-ex*t,dy=wy-ey*t;float s=ex*wy-ey*wx;return L2(dx,dy)*(s>0?1:-1);}
static float flower(float x,float y){float a=atan2f(y,x),l=L2(x,y),k=6.28318f/5;a=fr(a/k+.5f)*k-k/2;x=l*cosf(a)-.40f;y=l*sinf(a);return fminf(L2(x*.94f,y)-.285f,l-.36f);}
static float fly(float x,float y){x=fabsf(x);float c=cosf(.62f),s=sinf(.62f),X=x-.36f,Y=y-.22f,u=c*X+s*Y,v=-s*X+c*Y;float a=(L2(u/.42f,v/.27f)-1)*.27f;c=cosf(-.5f);s=sinf(-.5f);X=x-.27f;Y=y+.27f;u=c*X+s*Y;v=-s*X+c*Y;float b=(L2(u/.29f,v/.21f)-1)*.21f;float body=L2(x,fmaxf(fabsf(y)-.34f,0))-.065f;return smin(smin(a,b,.05f),body,.05f);}
static float seg(float x,float y,float ax,float ay,float bx,float by){float ex=bx-ax,ey=by-ay,wx=x-ax,wy=y-ay,t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);return L2(wx-ex*t,wy-ey*t);}
static float cherry(float x,float y){float a=L2(x+.29f,y+.27f)-.255f,b=L2(x-.29f,y+.33f)-.255f,q=1e3f,ox=-.29f,oy=-.15f,px=.29f,py=-.2f;for(int i=1;i<=9;i++){float t=i/9.f,X=-.29f+.40f*powf(t,1.7f),Y=-.15f+.72f*t,Z=.29f-.18f*powf(t,1.7f),W=-.2f+.77f*t;q=fminf(q,seg(x,y,ox,oy,X,Y));q=fminf(q,seg(x,y,px,py,Z,W));ox=X;oy=Y;px=Z;py=W;}q-=.068f;float u=.86f*(x-.34f)+.5f*(y-.52f),v=-.5f*(x-.34f)+.86f*(y-.52f);v=fabsf(v);float leaf=L2(u,v+.20f)-.33f;leaf=fmaxf(leaf,fabsf(u)-.27f)-.01f;return smin(smin(fminf(a,b),q,.03f),leaf,.03f);}
static float bolt(float x,float y){static const float P[6][2]={{.12f,.62f},{-.34f,-.06f},{-.02f,-.06f},{-.14f,-.62f},{.34f,.10f},{.02f,.10f}};float d=1e9f,s=1;for(int i=0,j=5;i<6;j=i++){float ex=P[j][0]-P[i][0],ey=P[j][1]-P[i][1],wx=x-P[i][0],wy=y-P[i][1],t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),bx=wx-ex*t,by=wy-ey*t;d=fminf(d,bx*bx+by*by);int c1=y>=P[i][1],c2=y<P[j][1],c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s;}return s*sqrtf(d)-.05f;}
static float shape(int k,float x,float y){switch(k){case 0:return (heart(x*1.12f,y*1.12f)-.04f)*.9f;case 1:return starf(x,y,.60f,.52f)-.10f;case 2:return flower(x,y);case 3:return fly(x*1.20f,y*1.20f)*.83f;case 4:return cherry(x*1.12f+.02f,y*1.12f)*.89f;default:return bolt(x,y);}}
#define TA (-.20f)
static const int KIND[12]={0,1,2,3, 2,4,0,5, 1,0,5,2},COL[12]={3,4,2,5, 6,2,4,3, 5,2,3,4};static const float TURN[12]={.1f,-.2f,.2f,.12f,-.1f,.05f,-.14f,.16f,.18f,.1f,-.12f,.3f};
typedef struct{float x,y,a,s;int k,c;}pc; static const pc LOOSE[7]={{.10f,.86f,.5f,.150f,1,5},{.12f,-.62f,.42f,.225f,0,2},{.46f,-1.00f,.3f,.17f,2,4},{.70f,-.76f,.9f,.12f,5,3},{.60f,1.12f,-.3f,.15f,0,5},{.94f,-1.06f,.2f,.085f,1,5},{1.80f,-.90f,.6f,.19f,1,3}};
/* a flat shape made thick, with soft edges */
static float thick(float d,float z,float h,float r){float a=d+r,b=fabsf(z)-h+r;return fminf(fmaxf(a,b),0)+L2(fmaxf(a,0),fmaxf(b,0))-r;}
static float smax(float a,float b,float k){return -smin(-a,-b,k);}
static float map(v3 p){float x=p.x,y=p.y,z=p.z,D;mat=0;edge_=1;
 {float g=.58f,I=floorf(x/g),J=floorf((y+.29f*fr(I*.5f)*2)/g);float lx=x-(I+.5f)*g,ly=y+.29f*fr(I*.5f)*2-(J+.5f)*g;float h=0;if(z<.05f){float a=(h2(I,J)-.5f)*1.2f,c=cosf(a),s=sinf(a);int k=(int)(h2(J,I+3)*6);float d=shape(k,(c*lx+s*ly)/.28f,(-s*lx+c*ly)/.28f)*.28f;h=-(.0055f*ss(-.7f,.3f,x)+.0022f)*ss(.012f,-.012f,d);}D=z-h;}
 float c=cosf(TA),s=sinf(TA),X=x-.99f,Y=y-.10f,u=c*X+s*Y,v=-s*X+c*Y,qx=fabsf(u)-1.02f+.17f,qy=fabsf(v)-.78f+.17f,t=L2(fmaxf(qx,0),fmaxf(qy,0))+fminf(fmaxf(qx,qy),0)-.17f;
 if(t<.5f){float b=thick(t,z-.085f,.085f,.040f);
  /* the rim stands a little higher than the field */float in=thick(t+.050f,z-.20f,.055f,.022f);b=smax(b,-in,.014f);
  float gx=.468f,gy=.452f;int i=(int)cl(floorf(u/gx+2),0,3),j=(int)cl(floorf(v/gy+1.5f),0,2),n=j*4+i;float lx=u-(i-1.5f)*gx,ly=v-(j-1)*gy,S=.292f,ca=cosf(TURN[n]),sa=sinf(TURN[n]);float d=shape(KIND[n],(ca*lx+sa*ly)/S,(-sa*lx+ca*ly)/S)*S;
  float hole=fmaxf(d-.024f,.040f-z);b=smax(b,-hole,.020f);
  float k=thick(d,z-.100f,.092f,.050f);if(n==9)k=1e3f;if(b<D){D=b;mat=1;}if(k<D){D=k;mat=COL[n];edge_=-d;}}
 for(int i=0;i<7;i++){const pc*q=LOOSE+i;float X=x-q->x,Y=y-q->y,r2=X*X+Y*Y;if(r2>q->s*q->s*2.2f)continue;float c=cosf(q->a),s=sinf(q->a);float d=shape(q->k,(c*X+s*Y)/q->s,(-s*X+c*Y)/q->s)*q->s;float h=.27f*q->s;float k=thick(d,z-h,h,.16f*q->s);if(k<D){D=k;mat=q->c;edge_=-d;}}
 return D;}
static const float K[7][3]={{1.03f,.915f,.935f},{1.f,.40f,.56f},{1.f,.085f,.27f},{1.f,.33f,.045f},{.40f,.22f,.96f},{.03f,.66f,.86f},{1.f,.93f,.95f}};
v3 shade(float u,float v){float tilt=.42f;v3 o=V(.13f,-1.66f,3.05f),f=nor(V(0,sinf(tilt),-cosf(tilt))),r=V(1,0,0),U=crs(r,f);v3 d=nor(add(add(mul(f,3.10f),mul(r,u)),mul(U,v)));float t=(o.z-.30f)/-d.z;for(int i=0;i<220;i++){float h=map(add(o,mul(d,t)));if(h<.0003f)break;t+=h*.72f;if(t>9)break;}
 v3 p=add(o,mul(d,t));float e=.0016f;map(p);int m=mat;float ed=edge_;v3 n=nor(V(map(add(p,V(e,0,0)))-map(sub(p,V(e,0,0))),map(add(p,V(0,e,0)))-map(sub(p,V(0,e,0))),map(add(p,V(0,0,e)))-map(sub(p,V(0,0,e)))));
 float ao=1;for(int i=1;i<6;i++){float h=.032f*i;ao-=.26f/i*cl((h-map(add(p,mul(n,h))))/h,0,1);}ao=cl(ao,.22f,1);
 v3 L=nor(V(-.52f,.62f,.98f));float s=1,q=.012f;for(int i=0;i<44&&q<1.2f;i++){float h=map(add(add(p,mul(n,.004f)),mul(L,q)));if(h<.0004f){s=0;break;}s=fminf(s,9*h/q);q+=cl(h*.75f,.006f,.07f);}s=ss(0,1,s);
 v3 al=V(K[m][0],K[m][1],K[m][2]);float df=cl(dot(n,L),0,1),wrap=cl((dot(n,L)+.4f)/1.4f,0,1);v3 deep=V(al.x*al.x,al.y*al.y,al.z*al.z);
 v3 c=mul(al,.62f*df*s+.46f*ao*(.72f+.28f*n.z));c=add(c,mul(mixv(al,deep,.35f),.20f*wrap*ao));
 v3 rr=refl(d,n);float w=ss(.62f,.98f,dot(rr,nor(V(-.40f,.55f,.80f)))),w2=ss(.93f,.965f,dot(rr,nor(V(-.36f,.62f,.75f)))),fre=powf(1-cl(-dot(n,d),0,1),4);c=add(c,mul(V(1.f,.95f,.97f),(m==0?0:m==1?.08f:.17f)*w+(m>1?.30f:m==1?.08f:0)*w2*(.3f+.7f*s)+(m?.20f:0)*fre*ao));
 if(m==0){float lum=(.62f*.80f*1.0f+.46f+.20f);(void)lum;c=mul(c,1.035f);}
 (void)ed;return c;}
