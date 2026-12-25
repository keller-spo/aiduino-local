// Cut glass stones on quilted velour. Every stone is a real body with facets, light goes in, is thrown back by the foil and comes out again. Own work.
#include "rm_nomain.h"
static float*ST;static int N;static int*grid;static int*gn;
#define G 48
#define GX 58
#define GY 36
static v3 FN[80];static float FD[80];static int FK[80],NF=0;
static void plane(v3 n,float d,int k){float l=len(n);FN[NF]=mul(n,1/l);FD[NF]=d/l;FK[NF++]=k;}
static void cutstone(void){/* girdle radius 1, table .56, height .34 above, .80 below */
 plane(V(0,0,1),.34f,0);for(int i=0;i<8;i++){float a=(i+.5f)*.7853982f,c=cosf(a),s=sinf(a);/* main facets */{float n=.62f;plane(V(c*n,s*n,.785f),n*.985f,1);}{float b=a+.3926991f;/* stars */float n=.40f;plane(V(cosf(b)*n,sinf(b)*n,.916f),n*.56f+.916f*.34f-.012f,1);}
  for(int k=-1;k<2;k+=2){float b=a+k*.19635f,n=.74f;plane(V(cosf(b)*n,sinf(b)*n,.672f),n*.985f,1);}
  /* below, with foil */{float n=.665f;plane(V(c*n,s*n,-.747f),n*.985f,2);}for(int k=-1;k<2;k+=2){float b=a+k*.19635f,n=.70f;plane(V(cosf(b)*n,sinf(b)*n,-.714f),n*.990f,2);}}
 for(int i=0;i<16;i++){float a=i*.3926991f;plane(V(cosf(a),sinf(a),0),.985f,3);}}
static v3 env(v3 r){float up=r.z;v3 c=mul(V(.075f,.060f,.080f),1+up);
 /* window left above, a long one, a warm lamp right, many small bulbs */
 float w=ss(.80f,.86f,dot(r,nor(V(-.50f,-.62f,.62f))));c=add(c,mul(V(3.6f,3.5f,3.7f),w));w=ss(.93f,.95f,dot(r,nor(V(.62f,-.10f,.78f))));c=add(c,mul(V(4.4f,3.3f,3.0f),w));w=ss(.95f,.965f,dot(r,nor(V(.10f,.70f,.70f))));c=add(c,mul(V(1.6f,1.8f,3.0f),w));
 float a=atan2f(r.y,r.x),e=acosf(cl(r.z,-1,1));float q=floorf(a/.42f),h=h2(q,floorf(e/.30f));float da=fr(a/.42f)-.5f,de=fr(e/.30f)-.5f;w=(da*da+de*de<.035f)&&h>.45f&&up>.05f?1:0;c=add(c,mul(V(3.0f,2.7f,2.9f),w));w=ss(.55f,.60f,fabsf(sinf(a*2+.4f)))*ss(.15f,.3f,up)*ss(.62f,.4f,up);c=add(c,mul(V(.34f,.26f,.38f),w));return c;}
static const float TI[7][3]={{1.f,.975f,.99f},{.96f,.96f,1.f},{1.f,.84f,.93f},{1.f,.60f,.80f},{1.f,.33f,.62f},{.96f,.12f,.45f},{1.f,.90f,.97f}};
static float enterplane(v3 o,v3 d,int*k){float t=1e9f;for(int i=0;i<NF;i++){float dn=dot(d,FN[i]);if(dn>1e-5f){float q=(FD[i]-dot(o,FN[i]))/dn;if(q>1e-5f&&q<t){t=q;*k=i;}}}return t;}
static int first(v3 o,v3 d,float*T){float a=-1e9f,b=1e9f;int k=-1;for(int i=0;i<NF;i++){float dn=dot(d,FN[i]),s=FD[i]-dot(o,FN[i]);if(fabsf(dn)<1e-6f){if(s<0)return -1;continue;}float q=s/dn;if(dn<0){if(q>a){a=q;k=i;}}else if(q<b)b=q;}if(a>b)return -1;*T=a;return k;}
static int refr(v3 d,v3 n,float eta,v3*o){float c=-dot(n,d),k=1-eta*eta*(1-c*c);if(k<0)return 0;*o=add(mul(d,eta),mul(n,eta*c-sqrtf(k)));return 1;}
static v3 gem(float x,float y,int kind,float turn,int*hit){float c=cosf(turn),s=sinf(turn);v3 o=V(c*x+s*y,-s*x+c*y,3),d=nor(V(.0f,.0f,-1));float T;int k=first(o,d,&T);if(k<0){*hit=0;return V(0,0,0);}*hit=1;v3 p=add(o,mul(d,T)),n=FN[k];const float*ti=TI[kind];
 v3 r=refl(d,n);r=V(c*r.x-s*r.y,s*r.x+c*r.y,r.z);float f0=.075f,fr_=f0+(1-f0)*powf(1-cl(-dot(d,n),0,1),5);v3 out=mul(env(r),fr_);float ch[3];
 for(int q=0;q<3;q++){float ior=1.60f+.035f*q;v3 dd,pp=p;float L=0,am=1;ch[q]=0;if(!refr(d,n,1/ior,&dd))continue;for(int b=0;b<9;b++){int j=0;float t=enterplane(add(pp,mul(dd,2e-4f)),dd,&j);pp=add(pp,mul(dd,t));L+=t;v3 m=FN[j];if(FK[j]>=2){dd=refl(dd,m);am*=.90f;continue;}v3 oo;if(refr(dd,mul(m,-1),ior,&oo)){v3 w=V(c*oo.x-s*oo.y,s*oo.x+c*oo.y,oo.z);v3 e=env(w);float v=q==0?e.x:q==1?e.y:e.z;ch[q]+=am*v*powf(ti[q],1.f+L*.62f)*.88f;break;}dd=refl(dd,m);}}
 out=add(out,V(ch[0],ch[1],ch[2]));/* a little of its colour everywhere, foil is never black */out=add(out,mul(V(ti[0]*ti[0],ti[1]*ti[1],ti[2]*ti[2]),.17f));return out;}
static float Wd=2560,Hg=1440;
static float hq(float x,float y){/* quilting */float q=236;float a=(x+(y-Hg/2))/q,b=(x-(y-Hg/2))/q;float f=fabsf(fr(a)-.5f),g=fabsf(fr(b)-.5f);float u=.5f-f,v=.5f-g;float s=smin(u,v,.10f);float h=62*powf(cl(s*2,0,1),.42f);float cr=(fbm(x*.012f,y*.012f,4)-.5f)*7;/* small folds run to the stones */float d1=hypotf(u,v);(void)d1;return h+cr;}
v3 shade(float u,float v){float x=(u*Hg+Wd)/2,y=(Hg-v*Hg)/2;/* velour */float e=1.5f;v3 n=nor(V(hq(x-e,y)-hq(x+e,y),hq(x,y-e)-hq(x,y+e),2*e*1.0f));v3 L=nor(V(-.42f,-.62f,.66f));float df=cl(dot(n,L),0,1),rim=powf(1-n.z,1.6f);float nap=fbm(x*.02f,y*.03f,5),fib=vn(x*.9f,y*.35f);v3 al=V(.165f,.030f,.105f);v3 c=mul(al,.10f+.62f*df);c=add(c,mul(V(.62f,.20f,.44f),.20f*rim*(.5f+df)));c=mul(c,(.62f+.75f*nap)*(.88f+.24f*fib));
 float gl=ss(1.25f,.10f,hypotf((x-1810)/1440,(y-620)/1440*1.15f));c=mul(c,.30f+1.05f*gl);
 int gx=(int)cl(x/G,0,GX-1),gy=(int)cl(y/G,0,GY-1);float sh=1;int best=-1;float bd=1e9f;int*l=grid+(gy*GX+gx)*64;for(int i=0;i<gn[gy*GX+gx];i++){float*s=ST+5*l[i];float dx=x-s[0],dy=y-s[1],q=hypotf(dx,dy)/s[2];if(q<bd){bd=q;best=l[i];}/* shadow of the stones on the cloth */float qx=dx-s[2]*.35f,qy=dy-s[2]*.5f;float w=hypotf(qx,qy)-s[2];sh*=mixf(.38f,1,ss(-2,s[2]*.8f,w));float w2=hypotf(dx,dy)-s[2];sh*=mixf(.45f,1,ss(-1,5,w2));}
 c=mul(c,sh);if(best>=0&&bd<1.02f){float*s=ST+5*best;int hit;v3 g=gem((x-s[0])/s[2],(y-s[1])/s[2],(int)s[3],s[4],&hit);if(hit){float dark=s[2]<9&&x<1250?.42f:1;c=mul(g,dark);}}
 return c;}
int main(int n,char**a){W=atoi(a[1]);H=atoi(a[2]);SP=atoi(a[3]);B=malloc(sizeof(float)*3L*W*H);FILE*f=fopen("stones.bin","rb");fseek(f,0,2);N=ftell(f)/20;rewind(f);ST=malloc(N*20);if(fread(ST,20,N,f)!=(size_t)N)return 1;fclose(f);grid=malloc(4*64*GX*GY);gn=calloc(GX*GY,4);for(int j=0;j<GY;j++)for(int i=0;i<GX;i++)for(int k=0;k<N;k++){float*s=ST+5*k,r=s[2]*2.2f+4;if(s[0]>i*G-r&&s[0]<i*G+G+r&&s[1]>j*G-r&&s[1]<j*G+G+r&&gn[j*GX+i]<64)grid[(j*GX+i)*64+gn[j*GX+i]++]=k;}cutstone();
 pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);f=fopen(a[4],"wb");fwrite(B,4,3L*W*H,f);fclose(f);return 0;}
