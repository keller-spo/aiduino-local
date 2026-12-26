// the hall. gcc -O3 -march=native -ffast-math -fopenmp hall.c -o hall -lm ;  ./hall W H spp out.raw
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define I static inline
I V v(float x,float y,float z){V a={x,y,z};return a;} I V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} I V sb(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} I V mu(V a,float k){return v(a.x*k,a.y*k,a.z*k);} I V mv(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} I float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} I float ln(V a){return sqrtf(dt(a,a));} I V un(V a){return mu(a,1/(ln(a)+1e-9f));}
I float cl(float x,float a,float b){return x<a?a:x>b?b:x;} I float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);} I float mi(float a,float b){return a<b?a:b;} I float ma(float a,float b){return a>b?a:b;} I float mx(float a,float b,float t){return a+(b-a)*t;}
I float h1(float n){n=sinf(n)*43758.547f;return n-floorf(n);} I float h2(float a,float b){return h1(a*127.1f+b*311.7f);}
I float ns(float x,float y){float i=floorf(x),j=floorf(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);return mx(mx(h2(i,j),h2(i+1,j),x),mx(h2(i,j+1),h2(i+1,j+1),x),y);}
I float fb(float x,float y,int o){float s=0,k=.5f;for(int i=0;i<o;i++){s+=k*ns(x,y);x=x*2.03f+17;y=y*2.03f+31;k*=.5f;}return s;}
typedef struct{unsigned s;}Rn; I float rn(Rn*r){r->s^=r->s<<13;r->s^=r->s>>17;r->s^=r->s<<5;return (r->s&0xffffff)/16777216.f;}
#define EYE 1.8f
#define ZW 12.f
#define XL -7.f
#define XR 5.2f
static float F,CX,HY;static int W,H;static float*BK;static V SUN;
// ---- window drawing in the plane of the wall: <0 inside the shape
I float arch(float x,float y,float a,float hs,float R,float y0){x=fabsf(x);float d=y>hs?sqrtf((x+R-a)*(x+R-a)+(y-hs)*(y-hs))-R:x-a;return ma(d,y0-y);}
#define SILL .45f
static const float LC[3]={0,2.20f,4.20f},LA[3]={1.0f,.92f,.80f},LS[3]={3.72f,3.46f,3.02f};
I int which(float ax){return ax<1.14f?0:ax<3.26f?1:2;}
I float holes(float x,float y){float ax=fabsf(x);int i=which(ax);return arch(ax-LC[i],y,LA[i],LS[i],2*LA[i],SILL);}
I float bars(float x,float y){float ax=fabsf(x);int i=which(ax);float u=ax-LC[i],a=LA[i];float wob=.010f*(ns(x*5,y*5)-.5f);
  float b=fabsf(arch(u,y,a,LS[i],2*a,-9))-.060f;
  float l=arch(fabsf(u)-a/2,y,a/2,LS[i]-.10f,a,-9);if(y>LS[i]-.35f)b=mi(b,fabsf(l)-.036f);
  if(y<LS[i]+.35f*a)b=mi(b,fabsf(u)-.036f);
  if(y>LS[i]+a*.8f)b=mi(b,fabsf(u)-.022f);
  if(y<LS[i]-.05f){float q=(y-SILL)/1.02f;b=mi(b,fabsf(q-roundf(q))*1.02f-.021f);}
  return b+wob;}
I int glass(float x,float y){return holes(x,y)<0&&bars(x,y)>0;}
// ---- piano
static float PO[40][2];static int NP;
static void piano(){ // outline: x along the strings, y = depth (0 = spine, far side; + towards us)
  float p[][2]={{0,0},{0,1.48f},{.52f,1.48f},{.72f,1.46f},{.92f,1.38f},{1.08f,1.24f},{1.22f,1.08f},{1.38f,.96f},{1.56f,.90f},{1.74f,.86f},{1.90f,.78f},{2.03f,.64f},{2.10f,.46f},{2.10f,.26f},{2.02f,.09f},{1.88f,0}};NP=16;memcpy(PO,p,sizeof p);}
I float outl(float x,float y){float d=1e9;int s=0;for(int i=0,j=NP-1;i<NP;j=i++){float ex=PO[j][0]-PO[i][0],ey=PO[j][1]-PO[i][1],wx=x-PO[i][0],wy=y-PO[i][1];float t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);float bx=wx-ex*t,by=wy-ey*t;d=mi(d,bx*bx+by*by);if((PO[i][1]>y)!=(PO[j][1]>y)&&x<(PO[j][0]-PO[i][0])*(y-PO[i][1])/(PO[j][1]-PO[i][1])+PO[i][0])s^=1;}return s?-sqrtf(d):sqrtf(d);}
I float ext(float d,float h){float a=mi(ma(d,h),0),x=ma(d,0),y=ma(h,0);return a+sqrtf(x*x+y*y);}
I float box(V p,V b){V q=v(fabsf(p.x)-b.x,fabsf(p.y)-b.y,fabsf(p.z)-b.z);return ln(v(ma(q.x,0),ma(q.y,0),ma(q.z,0)))+mi(ma(q.x,ma(q.y,q.z)),0);}
I float cap(V p,V a,V b,float r){V pa=sb(p,a),ba=sb(b,a);float h=cl(dt(pa,ba)/dt(ba,ba),0,1);return ln(sb(pa,mu(ba,h)))-r;}
static const V PP={-2.65f,0,6.40f};static const float PA=.98f;// where the piano stands, how it is turned
enum{FLOOR=1,WALL,BLACK,IVORY,EBONY,GOLD,PAPER,SNOW,GIFTA,GIFTB,GIFTC,RIB,WOOD,VELVET,BRASS,BOARD,STRG};
#define T(d_,m_) {float _d=(d_);if(_d<d){d=_d;*m=m_;}}
static float pianod(V p,int*m){V q=sb(p,PP);float c=cosf(PA),s=sinf(PA);q=v(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);
  float bb=box(sb(q,v(.85f,.95f,-.75f)),v(1.65f,1.05f,1.0f));if(bb>.35f){*m=BLACK;return bb;}
  float d=9;float dep=-q.z;float o=outl(q.x,dep);
  float bodyo=ext(o,fabsf(q.y-.83f)-.155f)-.012f;float in=ext(o+.05f,-(q.y-.86f));bodyo=ma(bodyo,-in);
  if(q.x<.36f&&dep>.10f&&dep<1.38f&&q.y>.80f)bodyo=ma(bodyo,-box(sb(q,v(.12f,1.0f,-.74f)),v(.24f,.24f,.62f)));
  T(bodyo,BLACK);T(ext(o+.055f,fabsf(q.y-.875f)-.012f),GOLD);
  T(ext(o+.0f,fabsf(q.y-.985f)-.006f)<0?9:9,BLACK);
  // keyboard at the near-left end
  T(box(sb(q,v(-.075f,.735f,-.74f)),v(.10f,.05f,.74f))-.01f,BLACK);
  {float kz=(dep-.13f)/1.23f;if(kz>-.05f&&kz<1.05f){float k=kz*52;float f=fabsf(k-roundf(k));T(box(sb(q,v(-.05f,.80f,-.745f)),v(.085f,.018f,.615f))+(f<.06f?.006f:0),IVORY);
     int n=(int)floorf(k+.5f);int o7=((n%7)+7)%7;if(o7!=2&&o7!=6&&o7!=9){float kx=(n)*1.23f/52+.13f;T(box(sb(q,v(-.015f,.823f,-kx)),v(.055f,.014f,.0065f)),EBONY);}}}
  T(box(sb(q,v(.09f,.90f,-.74f)),v(.02f,.09f,.63f)),BLACK);
  T(box(sb(q,v(-.07f,.80f,-.05f)),v(.11f,.06f,.05f))-.008f,BLACK);T(box(sb(q,v(-.07f,.80f,-1.43f)),v(.11f,.06f,.05f))-.008f,BLACK);
  // the big lid, open
  {float a=.66f;V r=v(q.x,q.y-1.0f,q.z);float y=-r.z; /*depth from spine*/ float ca=cosf(a),sa=sinf(a);float yy=y*ca+r.y*sa,h=-y*sa+r.y*ca;float ol=outl(ma(r.x,.0f)+0,yy);if(r.x<.44f)ol=ma(ol,.44f-r.x);T(ext(ol,fabsf(h)-.012f)-.006f,BLACK);
   T(ext(ol-.004f,fabsf(h-.036f)-.012f-.010f*ns(q.x*9,yy*9))-.006f+.055f*ss(.40f,.60f,ns(q.x*3.1f+4,yy*3.1f)),SNOW);
   T(cap(q,v(1.02f,.98f,-1.22f),v(1.08f,1.0f+.80f*sa*1.0f,-.92f*ca+.0f),.012f),GOLD);}
  T(box(sb(q,v(.26f,1.0f,-.74f)),v(.17f,.012f,.72f))-.004f,BLACK);
  // music desk and sheets
  {V r=sb(q,v(.40f,1.13f,-.74f));float a=.30f;r=v(r.x*cosf(a)-r.y*sinf(a),r.x*sinf(a)+r.y*cosf(a),r.z);T(box(r,v(.010f,.13f,.36f))-.004f,BLACK);T(box(sb(r,v(-.022f,.035f,.12f)),v(.004f,.155f,.115f)),PAPER);T(box(sb(r,v(-.024f,.03f,-.125f)),v(.004f,.15f,.115f)),PAPER);}
  float L[3][2]={{.16f,.14f},{.16f,1.34f},{1.78f,.40f}};for(int i=0;i<3;i++){V r=sb(q,v(L[i][0],.36f,-L[i][1]));float R=hypotf(r.x,r.z);float pr=.052f+.030f*ss(.10f,.32f,r.y)-.018f*ss(-.05f,-.3f,r.y)+.016f*expf(-powf((r.y-.05f)*26,2))+.012f*expf(-powf((r.y+.26f)*30,2));T(ma(R-pr,fabsf(r.y)-.33f)*.8f,BLACK);T(ln(sb(r,v(0,-.33f,0)))-.032f,BRASS);}
  T(box(sb(q,v(.36f,.40f,-.74f)),v(.02f,.28f,.055f))-.008f,BLACK);T(box(sb(q,v(.32f,.12f,-.74f)),v(.05f,.03f,.12f))-.008f,BLACK);for(int i=-1;i<2;i++)T(cap(q,v(.27f,.09f,-.74f+i*.07f),v(.16f,.055f,-.74f+i*.07f),.013f),BRASS);
  // stool
  return d;}
I float gift(V p,V c,V b,float a,int mat,int*m,float d){V q=sb(p,c);q=v(q.x*cosf(a)+q.z*sinf(a),q.y-b.y,-q.x*sinf(a)+q.z*cosf(a));float bb=box(q,v(b.x,b.y+.12f,b.z));if(bb>.3f)return mi(d,bb);
  T(box(q,b)-.008f,mat);float w=.028f;T(box(q,v(b.x+.006f,b.y+.006f,w))-.004f,RIB);T(box(q,v(w,b.y+.006f,b.z+.006f))-.004f,RIB);
  for(int s=-1;s<2;s+=2)for(int k=0;k<2;k++){V r=sb(q,v(0,b.y+.045f,0));float an=.7f*s+(k?1.57f:0);float x=r.x*cosf(an)+r.z*sinf(an),z=-r.x*sinf(an)+r.z*cosf(an);x=s*x-.065f;float R=sqrtf(x*x*.42f+r.y*r.y*1.5f)-.042f;T((sqrtf(R*R*0+0)+ma(fabsf(R)-.006f,fabsf(z)-.024f+.010f*x*6))*.7f,RIB);}
  return d;}
I float drift(float x,float z){float n=fb(x*.8f+3,z*1.3f,5),n2=fb(x*1.7f+20,z*5.f+9,4);
  float core=1.15f*expf(-powf((x+.1f)/4.6f,2))*ss(8.4f,11.8f,z)+.95f*expf(-powf((x-.55f+.10f*(z-8))/1.35f,2))*ss(4.2f,6.2f,z)+.55f*expf(-powf((x-2.9f)/1.0f,2)-powf((z-6.4f)/1.6f,2));return core+(n-.47f)*2.0f+(n2-.47f)*1.25f-.44f;}
I float floorh(float x,float z){float m=drift(x,z);return m>0?.105f*(1-expf(-m*2.6f))+.07f*m*ss(10,12,z):0;}
static float map(V p,int*m,int solid){float d=1e9;
  {float fh=0;if(p.y<.5f&&p.z>4.4f&&p.x>-4.5f)fh=floorh(p.x,p.z);T((p.y-fh)*(fh>0?.62f:1.f),fh>0?SNOW:FLOOR);}
  if(p.z>ZW-1.4f&&solid){ // back wall with the hole, tracery, sill
    float h=holes(p.x,p.y);float w=ext(-h-.10f*0,fabsf(p.z-ZW-.35f)-.35f);float bev=.16f*ss(ZW+.25f,ZW,p.z);w=ma(-(h-bev),ZW-p.z);w=ma(w,-9);T(p.z>ZW+.8f?9:w,WALL);
    if(h<.2f){float b=bars(p.x,p.y);T(ext(b,fabsf(p.z-ZW-.28f)-.055f)*.8f,WALL);}
    float ax=fabsf(p.x);T(box(sb(p,v(0,SILL-.06f,ZW)),v(5.0f,.05f,.15f))-.01f,WALL);T(box(sb(p,v(0,SILL,ZW)),v(4.9f,.03f+.07f*ns(p.x*3,2),.12f))-.03f,SNOW);
    float px=mi(fabsf(ax-1.14f),mi(fabsf(ax-3.26f),fabsf(ax-5.16f)));T(hypotf(px,p.z-ZW+.03f)-.062f,WALL);
    T(ma(ZW-.10f-p.z,p.y-.36f),WOOD);}
  else if(solid)d=mi(d,ma(ZW-1.3f-p.z,.1f)+.0f);
  // left wall: bookcases between piers
  if(p.x<XL+1.4f){float z=p.z;float k=floorf((z-1.2f)/2.7f);float u=z-1.2f-2.7f*(k+.5f);float au=fabsf(u);
    T(p.x-(XL-.36f),BOARD);float rc=ma(XL-p.x,0)*0;(void)rc;
    float side=ma(p.x-XL,.98f-au);T(ma(side,-9),WOOD); // pier mass
    T(ma(p.x-XL,3.55f-p.y),WOOD);
    float ry=hypotf(au-1.16f,p.x-XL);T(ry-.085f,WALL);T(ma(ry-.13f,fabsf(p.y-3.4f)-.09f),WALL);T(ma(ry-.13f,p.y-.35f),WALL);
    if(au<1.02f){float s=(p.y-.28f)/.44f;float sy=(s-roundf(s))*.44f;T(ma(ma(fabsf(sy)-.018f,p.x-XL+.02f),au-.98f),WOOD);
      if(p.x<XL+.06f){float row=floorf(s);float fy=(s-row)*.44f;float bw=.047f;float bi=floorf(u/bw);float r0=h2(bi,row*7+k*31);if(row>=0&&row<7.4f){float hh=.24f+.13f*r0;float gap=h2(floorf(bi/7),row+k*5);if(gap>.90f)hh=.0f;float dd=.10f+.07f*h2(bi+3,row);float bx=fabsf(u-(bi+.5f)*bw)-bw*.46f;T(ma(ma(p.x-(XL-.12f-dd*.6f),bx),fy-hh-.02f)*.7f,STRG);}}}}
  else T(p.x-(XL+1.3f),0)
  // right wall
  {float k=(p.z-2.f)/2.6f;float u=(k-roundf(k))*2.6f;T(XR-p.x,WALL);T(hypotf(u,XR-p.x)-.20f,WALL);T(ma(XR-.08f-p.x,p.y-1.05f),WOOD);}
  int mm;float q=pianod(p,&mm);T(q,mm);
  // stool
  {V s=sb(p,v(PP.x-.66f*cosf(PA)+.74f*sinf(PA),0,PP.z-.66f*sinf(PA)-.74f*cosf(PA)));if(ln(sb(s,v(0,.3f,0)))<1.0f){float c=cosf(PA),t=sinf(PA);s=v(s.x*c+s.z*t,s.y,-s.x*t+s.z*c);T(box(sb(s,v(0,.49f,0)),v(.15f,.028f,.30f))-.025f,VELVET);T(box(sb(s,v(0,.43f,0)),v(.16f,.025f,.31f)),BLACK);V a=v(fabsf(s.x),s.y,fabsf(s.z));T(cap(a,v(.13f,.42f,.27f),v(.145f,.0f,.285f),.020f),BLACK);}else d=mi(d,ln(sb(s,v(0,.3f,0)))-.8f);}
  if(p.y<1.1f&&p.z<9.2f&&p.z>5.4f&&p.x>-.6f){d=gift(p,v(.98f,.0f,7.55f),v(.30f,.17f,.22f),.35f,GIFTA,m,d);d=gift(p,v(1.62f,.0f,7.05f),v(.27f,.12f,.27f),-.30f,GIFTB,m,d);d=gift(p,v(1.60f,.255f,7.07f),v(.17f,.10f,.15f),.25f,GIFTA,m,d);d=gift(p,v(2.45f,.0f,7.35f),v(.22f,.23f,.20f),.55f,GIFTC,m,d);d=gift(p,v(1.02f,.355f,7.55f),v(.15f,.07f,.13f),-.2f,GIFTC,m,d);}
  return d;}
static V nrm(V p){int m;const float e=.0022f;float a=map(v(p.x+e,p.y-e,p.z-e),&m,1),b=map(v(p.x-e,p.y-e,p.z+e),&m,1),c=map(v(p.x-e,p.y+e,p.z-e),&m,1),d=map(v(p.x+e,p.y+e,p.z+e),&m,1);return un(v(a-b-c+d,-a-b+c+d,-a+b-c+d));}
static float cone(V p,V d,float tm){ // how much the tree hides: soft cone, for shadows only
  float s=0;for(int i=0;i<10;i++){float t=.15f+(i+.5f)*.45f;if(t>tm)break;V q=ad(p,mu(d,t));float h=(q.y-.35f)/4.3f;if(h<0||h>1)continue;float r=1.22f*(1-h);float R=hypotf(q.x-1.82f,q.z-8.4f);s+=ss(r,r*.55f,R)*.8f;}return expf(-s*1.3f);}
static float shad(V p,V d,float tm,int solid){float t=.03f;for(int i=0;i<70&&t<tm;i++){V q=ad(p,mu(d,t));if(q.z>ZW-.25f&&!solid)break;int m;float h=map(q,&m,solid);if(h<.0025f)return 0;t+=ma(h,.008f);}return cone(p,d,tm);}
static V back(V d){if(d.z<.02f)return v(.02f,.015f,.02f);float x=CX+F*d.x/d.z,y=HY-F*d.y/d.z;x=cl(x*2560/W,1005,2555);y=cl(y*1440/H,0,1100);int i=x,j=y;float*p=BK+((long)j*2560+i)*3;return v(p[0],p[1],p[2]);}
typedef struct{V p,c;}Li;static Li LI[]={{{-1.59f,3.67f,8.3f},{1,1,1}},{{2.70f,1.75f,6.3f},{.9f,1,1}},{{-3.3f,1.45f,6.3f},{.8f,1,1}},{{-4.6f,2.6f,4.6f},{.35f,1,1}}};
static V alb(int m,V p,V*n,float*gl,float*ks){*gl=60;*ks=.0f;float a;switch(m){
  case FLOOR:{float c=cosf(.785f),s=sinf(.785f);float x=p.x*c-p.z*s,z=p.x*s+p.z*c;float i=floorf(x/.42f),j=floorf(z/.42f);float fx=x/.42f-i,fz=z/.42f-j;int o=((int)(i+j))&1;float g=o?fx:fz;float st=floorf(g*4);float k=h2(i*4+st,j*3+o);float e=mi(mi(fx,1-fx),mi(fz,1-fz));float w=.55f+.55f*k+.25f*ns((o?z:x)*3+st*9,(o?x:z)*70);w*=ss(0,.02f,e)*.6f+.4f;*ks=.9f;return mu(v(.085f,.040f,.026f),w);}
  case WALL:a=.7f+.5f*fb(p.x*2+p.z,p.y*2,4);a*=.8f+.2f*ss(0,.02f,fabsf(p.y/.55f-roundf(p.y/.55f))*.55f);return mu(v(.115f,.082f,.080f),a);
  case BLACK:*ks=1;*gl=300;return v(.010f,.008f,.009f);
  case IVORY:{*ks=.25f;return v(.80f,.60f,.40f);} case EBONY:*ks=.5f;return v(.012f,.01f,.01f);
  case GOLD:*ks=.8f;return v(.42f,.19f,.06f); case BRASS:*ks=.8f;return v(.50f,.25f,.08f);
  case PAPER:{V q=sb(p,PP);float c=cosf(PA),s=sinf(PA);float z=-q.x*s+q.z*c;float l=fabsf(p.y*30-roundf(p.y*30));float blk=p.y*6;blk-=floorf(blk);float ink=(l<.13f&&blk<.7f?.5f:0)+(h2(floorf(z*130),floorf(p.y*46))>.80f&&blk<.72f?.7f:0);return mu(v(.85f,.62f,.40f),1-ink*.75f);}
  case SNOW:{float e=.03f;n->x+=(ns(p.x*22,p.z*22+p.y*22)-.5f)*.30f;n->z+=(ns(p.x*22+50,p.z*22+p.y*22)-.5f)*.30f;*n=un(*n);(void)e;return v(.84f,.79f,.80f);}
  case GIFTA:*ks=.25f;return v(.46f,.050f,.035f);case GIFTB:*ks=.2f;return v(.055f,.075f,.115f);case GIFTC:{*ks=.2f;float q=fabsf((p.x+p.y+p.z*.3f)*9-roundf((p.x+p.y+p.z*.3f)*9));return q<.2f?v(.42f,.05f,.04f):v(.72f,.52f,.36f);}
  case RIB:*ks=.6f;return v(.72f,.40f,.16f);
  case WOOD:a=.6f+.6f*ns(p.z*3+p.x*3,p.y*1.2f)+.3f*ns(p.z*60+p.x*60,p.y*3);*ks=.3f;return mu(v(.060f,.028f,.020f),a);
  case VELVET:return v(.26f,.030f,.026f);case BOARD:return v(.02f,.011f,.009f);
  case STRG:{float z=p.z;float k=floorf((z-1.2f)/2.7f);float u=z-1.2f-2.7f*(k+.5f);float row=floorf((p.y-.28f)/.44f);float bi=floorf(u/.047f);float r=h2(bi+9,row*3+k*17),q=h2(bi+40,row+k);V c=r<.30f?v(.20f,.035f,.025f):r<.52f?v(.050f,.060f,.085f):r<.70f?v(.15f,.080f,.035f):r<.85f?v(.075f,.045f,.032f):v(.26f,.17f,.10f);float fy=(p.y-.28f)/.44f-row;if((fabsf(fy-.55f)<.018f||fabsf(fy-.16f)<.014f)&&q>.45f){c=v(.50f,.27f,.09f);*ks=.5f;}return mu(c,.6f+.7f*q);}
  }return v(.1f,.1f,.1f);}
static V sample_win(Rn*r,V*rad){for(int i=0;i<20;i++){float x=rn(r)*9.6f-4.8f,y=SILL+rn(r)*4.9f;if(glass(x,y)){V p=v(x,y,ZW);return p;}}return v(0,2.5f,ZW);}
static V shade(V p,V n,V d,int m,Rn*r,int depth);
static V trace(V o,V d,Rn*r,int depth,float*zz){float t=.02f;int m=0;float tm=26;int hit=0;for(int i=0;i<(depth?110:230)&&t<tm;i++){V p=ad(o,mu(d,t));if(p.z>ZW+.75f)break;float h=map(p,&m,1);if(h<.0007f*(1+t)){hit=1;break;}t+=h*.92f;}
  V p=ad(o,mu(d,t));if(!hit||p.z>ZW+.7f){if(zz)*zz=99;return p.z>ZW-.5f?back(d):v(.004f,.003f,.004f);}
  if(zz)*zz=p.z;V n=nrm(p);return shade(p,n,d,m,r,depth);}
static V shade(V p,V n,V d,int m,Rn*r,int depth){float gl,ks;V a=alb(m,p,&n,&gl,&ks);V o=ad(p,mu(n,.006f));V L=v(0,0,0);V sp=v(0,0,0);V rf=sb(d,mu(n,2*dt(d,n)));
  // low sun through the glass
  {V s=un(v(SUN.x+(rn(r)-.5f)*.018f,SUN.y+(rn(r)-.5f)*.018f,SUN.z));float c=dt(n,s);c*=ss(-6.3f,-4.4f,p.x);if(c>0&&p.z<ZW){float t=(ZW-p.z)/s.z;float x=p.x+s.x*t,y=p.y+s.y*t;if(glass(x,y)){float k=shad(o,s,t-.05f,0);if(k>0){V sc=v(3.9f,.72f,.20f);L=ad(L,mu(sc,c*k));float h=ma(dt(rf,s),0);sp=ad(sp,mu(sc,k*ks*.5f*powf(h,gl)));}}}}
  // the sky as a big soft lamp
  for(int q=0;q<(depth?1:2);q++){V rad;V w=sample_win(r,&rad);V l=sb(w,o);float D=ln(l);l=mu(l,1/D);float c=dt(n,l);if(c>0&&l.z>0.02f){float k=shad(o,l,D-.3f,0);if(k>0){V sky=w.y<1.5f?v(.12f,.15f,.30f):w.y<3.f?v(.95f,.20f,.09f):v(.50f,.085f,.075f);L=ad(L,mu(sky,c*l.z*k*17.f/(3.14159f*D*D)/(depth?1:2)*1.5f));}}}
  // candles
  int nl=sizeof LI/sizeof*LI;for(int i=0;i<nl;i++){if(depth&&i!=(int)(rn(r)*nl))continue;V lp=ad(LI[i].p,v((rn(r)-.5f)*.5f,(rn(r)-.5f)*.3f,(rn(r)-.5f)*.5f));V l=sb(lp,o);float D=ln(l);l=mu(l,1/D);float c=dt(n,l);if(c>0){float k=(i>1)?1:(i<2&&p.x<-5.2f)?(i?.35f:.8f):shad(o,l,D-.05f,0);if(k>0){V e=mu(LI[i].c,k/(D*D+.12f)*(depth?nl:1));L=ad(L,mu(e,c));float h=ma(dt(rf,l),0);sp=ad(sp,mu(e,ks*.9f*powf(h,gl*.5f)));}}}
  // what bounces around in the room
  {float ao=1;int mm;for(int i=1;i<4;i++){float h=.09f*i*i;ao-=ma(0,(h-map(ad(p,mu(n,h)),&mm,1))/h)*.27f;}ao=cl(ao,.12f,1);float up=.5f+.5f*n.y;V am=v(.0195f+.012f*(1-up),.0145f+.003f*(1-up),.0255f);L=ad(L,mu(am,ao*1.25f));}
  V c=ad(mv(a,L),sp);
  if(ks>.2f&&depth==0){float fr=(m==FLOOR?.05f:.04f)+.75f*powf(1-cl(-dt(d,n),0,1),4.2f);fr*=ks;float ro=m==FLOOR?.018f+.035f*ns(p.x*2.2f,p.z*2.2f):.004f;V q=un(ad(rf,v((rn(r)-.5f)*ro*2,(rn(r)-.5f)*ro*4,(rn(r)-.5f)*ro*2)));if(q.y<.004f&&m==FLOOR)q.y=.004f;V R=trace(o,q,r,1,0);if(ln(R)>5)R=mu(R,5/ln(R));c=ad(c,mu(R,fr*1.25f));}
  return c;}

static float aux(int m,V p){V n=v(0,1,0);float g,k;V a=alb(m,p,&n,&g,&k);float l=a.x*.3f+a.y*.55f+a.z*.15f;
  if(m==STRG){float z=p.z,kk=floorf((z-1.2f)/2.7f),u=z-1.2f-2.7f*(kk+.5f),row=floorf((p.y-.28f)/.44f),bi=floorf(u/.047f);float h=h2(bi+9,row*3+kk*17);return h+(l>.24f?2.f:0);}
  if(m==GIFTC)return a.x<.5f;if(m==PAPER)return l<.35f;return l;}
static float reflect_(V p,V d,Rn*r,int m,V n){float ro=m==FLOOR?.030f:.004f;V q=sb(d,mu(n,2*dt(d,n)));q=un(ad(q,v((rn(r)-.5f)*ro,(rn(r)-.5f)*ro*4,0)));if(m==FLOOR&&q.y<.004f)q.y=.004f;V o=ad(p,mu(n,.01f));float t=.02f;int mm;for(int i=0;i<110&&t<26;i++){V w=ad(o,mu(q,t));if(w.z>ZW+.6f){float x=w.x,y=w.y;return y>1.6f?1.f:.35f;}float h=map(w,&mm,1);if(h<.002f*(1+t))return 0;t+=h;}return 0;}
int main(int ac,char**av){W=atoi(av[1]);H=atoi(av[2]);int spp=atoi(av[3]);F=1500.f*W/2560;CX=1800.f*W/2560;HY=560.f*H/1440;piano();SUN=un(v(.30f,.285f,1));
  float*o=malloc(40l*W*H);int nl=sizeof LI/sizeof*LI;
  #pragma omp parallel for schedule(dynamic,2)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){Rn r={(unsigned)(y*7919+x*104729+1)*2654435761u|1};for(int i=0;i<4;i++)rn(&r);float a[10]={0};a[6]=99;
    V d=un(v((x+.5f-CX)/F,-(y+.5f-HY)/F,1)),O=v(0,EYE,0);float t=.02f;int m=0,hit=0;for(int i=0;i<260&&t<26;i++){V p=ad(O,mu(d,t));if(p.z>ZW+.75f)break;float h=map(p,&m,1);if(h<.0006f*(1+t)){hit=1;break;}t+=h*.92f;}
    V p=ad(O,mu(d,t));if(hit&&p.z<ZW+.7f){V n=nrm(p);V q=ad(p,mu(n,.008f));a[0]=m;a[5]=aux(m,p);a[6]=p.z;a[7]=n.x;a[8]=n.y;a[9]=n.z;int mm;float ao=1;for(int i=1;i<4;i++){float h=.09f*i*i;ao-=ma(0,(h-map(ad(p,mu(n,h)),&mm,1))/h)*.27f;}ao=cl(ao,.0f,1);
      float S=0,A=0,C=0,R=0;for(int s=0;s<spp;s++){V sn=un(v(SUN.x+(rn(&r)-.5f)*.03f,SUN.y+(rn(&r)-.5f)*.03f,SUN.z));float c=dt(n,sn);if(c>0&&p.z<ZW){float tt=(ZW-p.z)/sn.z;if(glass(p.x+sn.x*tt,p.y+sn.y*tt))S+=c*shad(q,sn,tt-.05f,0);}
        for(int g=0;g<30;g++){float wx=rn(&r)*10-5,wy=SILL+rn(&r)*5;if(!glass(wx,wy))continue;V l=sb(v(wx,wy,ZW),q);float D=ln(l);l=mu(l,1/D);c=dt(n,l);if(c>0&&l.z>.02f)A+=c*l.z*16.f/(D*D)*shad(q,l,D-.3f,0);break;}
        int i=(int)(rn(&r)*nl);if(i>=nl)i=nl-1;V l=sb(ad(LI[i].p,v((rn(&r)-.5f)*.4f,(rn(&r)-.5f)*.2f,(rn(&r)-.5f)*.4f)),q);float D=ln(l);l=mu(l,1/D);c=dt(n,l);if(c>0)C+=nl*LI[i].c.x*c/(D*D+.2f)*(i==3?1:shad(q,l,D-.05f,0));
        if((m==FLOOR||m==BLACK)&&s<4)R+=reflect_(p,d,&r,m,n)/mi(spp,4);}
      a[1]=S/spp;a[2]=A/spp;a[3]=C/spp;a[4]=ao+10*0;a[4]=ao;a[0]+=0;a[9]=R;}
    memcpy(o+((long)y*W+x)*10,a,40);}
  FILE*f=fopen(av[4],"wb");fwrite(o,40,(long)W*H,f);fclose(f);}
