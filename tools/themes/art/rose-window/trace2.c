// Path tracer for the cathedral: the sun comes only through the coloured glass. trace OUT W H SPP   out: r g b of what is there, r g b of the light in the air
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}v3;
#define V(a,b,c) ((v3){a,b,c})
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}static inline v3 sub(v3 a,v3 b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}static inline v3 mul(v3 a,float k){return V(a.x*k,a.y*k,a.z*k);}static inline v3 mm(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline v3 cross(v3 a,v3 b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}static inline v3 nor(v3 a){return mul(a,1/sqrtf(dot(a,a)+1e-20f));}
static inline v3 mix(v3 a,v3 b,float t){return add(mul(a,1-t),mul(b,t));}static float cl(float x){return x<0?0:x>1?1:x;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
typedef struct{float a[3],b[3];int l,n;}Nd;typedef struct{v3 p,e1,e2,n0,n1,n2;float m;}T;static T*t;static int n;static Nd*nd;static int nn;static float(*ce)[3];static int*id;
static int ax_;static int cmp(const void*a,const void*b){float x=ce[*(int*)a][ax_],y=ce[*(int*)b][ax_];return x<y?-1:x>y;}
static void grow(Nd*k,T*q){for(int i=0;i<3;i++){v3 p=i==0?q->p:i==1?add(q->p,q->e1):add(q->p,q->e2);float*f=&p.x;for(int j=0;j<3;j++){if(f[j]<k->a[j])k->a[j]=f[j];if(f[j]>k->b[j])k->b[j]=f[j];}}}
static float*sw_;static float area(float*a,float*b){float x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];return x*y+y*z+z*x;}
static void build(int me,int l,int c){Nd*k=nd+me;for(int j=0;j<3;j++){k->a[j]=1e9;k->b[j]=-1e9;}for(int i=l;i<l+c;i++)grow(k,t+id[i]);if(c<=3){k->l=l;k->n=c;return;}ax_=0;for(int j=1;j<3;j++)if(k->b[j]-k->a[j]>k->b[ax_]-k->a[ax_])ax_=j;qsort(id+l,c,4,cmp);Nd q;for(int j=0;j<3;j++){q.a[j]=1e9;q.b[j]=-1e9;}for(int i=c-1;i>0;i--){grow(&q,t+id[l+i]);sw_[i]=area(q.a,q.b)*(c-i);}for(int j=0;j<3;j++){q.a[j]=1e9;q.b[j]=-1e9;}float be=1e30;int h=c/2;for(int i=1;i<c;i++){grow(&q,t+id[l+i-1]);float e=area(q.a,q.b)*i+sw_[i];if(e<be){be=e;h=i;}}int L=nn;nn+=2;k->l=L;k->n=0;build(L,l,h);build(L+1,l+h,c-h);}
static inline float bx(Nd*k,v3 o,v3 i,float mx){float a0=(k->a[0]-o.x)*i.x,b0=(k->b[0]-o.x)*i.x,a1=(k->a[1]-o.y)*i.y,b1=(k->b[1]-o.y)*i.y,a2=(k->a[2]-o.z)*i.z,b2=(k->b[2]-o.z)*i.z;float lo=fmaxf(fmaxf(fminf(a0,b0),fminf(a1,b1)),fmaxf(fminf(a2,b2),0)),hi=fminf(fminf(fmaxf(a0,b0),fmaxf(a1,b1)),fminf(fmaxf(a2,b2),mx));return lo>hi?1e30f:lo;}
static int hit(v3 o,v3 d,float mx,float*tt,float*uu,float*vv,int any){v3 i=V(1/(d.x+1e-12f),1/(d.y+1e-12f),1/(d.z+1e-12f));int st[96],s=0,r=-1;float sd_[96];st[0]=0;sd_[s++]=0;while(s){--s;if(sd_[s]>mx)continue;Nd*k=nd+st[s];while(!k->n){Nd*A=nd+k->l,*B=A+1;float x=bx(A,o,i,mx),y=bx(B,o,i,mx);if(x>y){Nd*T_=A;A=B;B=T_;float z=x;x=y;y=z;}if(y<1e29f){st[s]=B-nd;sd_[s++]=y;}if(x>1e29f){k=0;break;}k=A;}if(!k)continue;for(int q=k->l;q<k->l+k->n;q++){T*g=t+q;v3 p=cross(d,g->e2);float e=dot(g->e1,p);if(fabsf(e)<1e-12f)continue;e=1/e;v3 w=sub(o,g->p);float u=dot(w,p)*e;if(u<0||u>1)continue;v3 z=cross(w,g->e1);float v=dot(d,z)*e;if(v<0||u+v>1)continue;float x=dot(g->e2,z)*e;if(x>1e-3f&&x<mx){mx=x;r=q;*tt=x;*uu=u;*vv=v;if(any)return r;}}}return r;}
static float h3(int x,int y,int z){unsigned a=x*374761393u+y*668265263u+z*2147483647u*0+z*1274126177u;a=(a^(a>>13))*1274126177u;return ((a^(a>>16))&0xffffff)/16777216.f;}
static float ns(v3 p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float r=0;for(int i=0;i<8;i++)r+=h3(x+(i&1),y+(i>>1&1),z+(i>>2))*((i&1)?a:1-a)*((i>>1&1)?b:1-b)*((i>>2)?c:1-c);return r;}
static float fb(v3 p){float s=0,a=.5f;for(int i=0;i<5;i++){s+=a*ns(p);p=add(mul(p,2.03f),V(7,3,5));a*=.5f;}return s/.97f;}

static const float WX=5.6f;static float*G;
#define TW 2400
#define TH 3400
#define PM 200.f
#define X0 -6.f
#define Z1 18.f

#define GS 2600
static float*GL;/* small copy */
#define LX 48
#define LY 68
#define WINP 2.6f
static v3 SUN;static float(*CA)[3];static int NC;static unsigned __thread sd;static float rn(void){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return (sd&0xffffff)/16777216.f;}
static int glass(float x,float z,v3*c){int i=(int)((x-WX-X0)*PM),j=(int)((Z1-z)*PM);if(i<0||j<0||i>=TW||j>=TH)return 0;float*q=G+4*((long)j*TW+i);if(q[3]<.5f)return 0;*c=V(q[0],q[1],q[2]);return 1;}
static int scene(v3 o,v3 d,float mx,float*x,float*u,float*v,int any){/* the wall is open where the window is: rays that pass y=0 there end */return hit(o,d,mx,x,u,v,any);}
static v3 sunat(v3 p,float spread){/* light of the sun at a place inside, through the glass */if(p.y>-.05f)return V(0,0,0);v3 s=nor(add(SUN,mul(V(rn()-.5f,rn()-.5f,rn()-.5f),spread*.6f)));float t_=-p.y/s.y;v3 h=add(p,mul(s,t_));v3 c;if(!glass(h.x,h.z,&c))return V(0,0,0);float a,b,e;if(hit(p,s,t_-.45f,&a,&b,&e,1)>=0)return V(0,0,0);return mm(c,V(1.25f,.86f,.46f));}
static v3 base(int g,v3 p,v3 n,float*gl){*gl=0;if(g==5){/* polished slabs */float r=(p.y+40)/1.25f,q=floorf(r),x=(p.x+40)/1.9f+.5f*fmodf(q,2)+.35f*h3((int)q,1,2),w=floorf(x);float e=fminf(fminf(r-q,1-(r-q))*1.25f,fminf(x-w,1-(x-w))*1.9f);float t_=h3((int)q,(int)w,5);v3 c=mix(V(.135f,.115f,.095f),V(.255f,.215f,.170f),t_);c=mul(c,.55f+.6f*fb(mul(p,1.3f))+.3f*fb(mul(p,7)));c=mul(c,.30f+.70f*ss(.006f,.035f,e));*gl=.55f;return c;}
 if(g==6){float w=fb(V(p.x*.7f,p.y*6,p.z*6));*gl=.10f;return mul(V(.115f,.055f,.028f),.5f+1.1f*w);}if(g==7)return V(.80f,.70f,.52f);if(g==8){*gl=.35f;return mul(V(.66f,.38f,.115f),.7f+.5f*fb(mul(p,6)));}if(g==9){*gl=.45f;float w=fb(add(mul(p,1.7f),mul(V(1,1,1),2.2f*fb(mul(p,.8f)))));return add(V(.016f,.014f,.015f),mul(V(.16f,.13f,.10f),ss(.56f,.60f,w)*ss(.66f,.61f,w)));}if(g==10){*gl=.36f;return mul(V(.62f,.60f,.58f),.7f+.5f*fb(mul(p,6)));}if(g==11){*gl=.5f;return V(.55f,.50f,.42f);}
 v3 c=V(.46f,.40f,.32f);float w=fb(mul(p,.9f)),f=fb(mul(p,5));c=mul(c,.55f+.55f*w+.35f*f);c=mix(c,V(.13f,.115f,.105f),ss(.48f,.72f,fb(V(p.x*1.3f,p.y*1.3f,p.z*.22f)))*.7f);
 if(g==2){/* blocks */float r=p.z/.62f,q=floorf(r),x=p.x/1.25f+.5f*fmodf(q,2)+.3f*h3((int)q,3,1);float e=fminf(fminf(r-q,1-(r-q))*.62f,fminf(x-floorf(x),1-(x-floorf(x)))*1.25f);c=mul(c,.78f+.44f*h3((int)q,(int)floorf(x),7));c=mul(c,.35f+.65f*ss(.0f,.035f,e));}else if(fabsf(n.z)<.5f){float r=p.z/.8f;r-=floorf(r);c=mul(c,.86f+.14f*ss(0,.03f,fminf(r,1-r)*.8f));}
 return c;}
static v3 cosd(v3 n){float a=6.2831853f*rn(),r=rn(),s=sqrtf(r);v3 u=nor(cross(n,fabsf(n.z)<.9f?V(0,0,1):V(1,0,0))),w=cross(n,u);return nor(add(add(mul(u,cosf(a)*s),mul(w,sinf(a)*s)),mul(n,sqrtf(1-r))));}
#define SUNP 5.6f
#define SKYP 1.05f
static v3 light(v3 p,v3 n,v3 c){v3 L=V(0,0,0);float a,b,e;float nl=dot(n,SUN);if(nl>0){v3 s=sunat(p,.020f);L=add(L,mm(c,mul(s,nl*SUNP)));}
 /* the window as a soft lamp */{v3 q=V(WX+X0+rn()*12.f,-.30f,Z1-rn()*17.f),d=sub(q,p);float l2=dot(d,d),l=sqrtf(l2);d=mul(d,1/l);float x=dot(n,d),y=d.y;if(x>0&&y>0){int i=(int)((q.x-WX-X0)/12.f*LX),j=(int)((Z1-q.z)/17.f*LY);if(i>=LX)i=LX-1;if(j>=LY)j=LY-1;float*g=GL+3*(j*LX+i);if(hit(p,d,l-.05f,&a,&b,&e,1)<0)L=add(L,mm(c,mul(V(g[0],g[1],g[2]),x*y/l2*204.f/3.14159f*SKYP*WINP)));}}
 /* one candle */if(NC){int i=(int)(rn()*NC);if(i>=NC)i=NC-1;v3 q=V(CA[i][0]+.05f*(rn()-.5f),CA[i][1]-.10f,CA[i][2]+.14f),d=sub(q,p);float l2=dot(d,d)+.03f,l=sqrtf(l2);d=mul(d,1/l);float x=dot(n,d);if(x>0&&hit(p,d,l-.22f,&a,&b,&e,1)<0)L=add(L,mm(c,mul(V(1.f,.40f,.10f),x/l2*NC*.055f)));}
 return add(L,mul(mm(c,V(.55f,.68f,1.f)),.010f));}
static v3 cam,cx,cy,cz;static float foc,ox,oy;static int W,H,SP,next_,FAST;
#define NO 14
static float*O;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static __thread v3 A1,N1;static __thread int HIT1,GLS;static v3 ray(v3 o,v3 d,float*far){A1=V(1,1,1);N1=V(0,0,0);GLS=0;v3 L=V(0,0,0),k=V(1,1,1);for(int b=0;b<4;b++){float x=1e9,u,v;int q=hit(o,d,1e9f,&x,&u,&v,0);if(d.y>1e-4f){float tw=-(o.y)/d.y;if(tw>0){v3 h=add(o,mul(d,tw));float du=(h.x-WX)/6.f,dv=(h.z-9.5f)/8.5f;if(fabsf(du)<.94f&&fabsf(dv)<1.f&&(q<0||x>tw-.02f||add(o,mul(d,x)).y>-.001f)){v3 c;if(b==0)*far=tw;if(glass(h.x,h.z,&c)){float r_=hypotf(h.x-WX-2.1f,(h.z-13.6f));float g=.34f+2.1f*expf(-r_*r_/3.2f)+.55f*expf(-r_/3.6f);float lu=(c.x+c.y+c.z)/3;c=V(fmaxf(0,lu+(c.x-lu)*1.22f),fmaxf(0,lu+(c.y-lu)*1.22f),fmaxf(0,lu+(c.z-lu)*1.22f));c=mm(c,V(1.08f,.90f,.74f));if(b==0)GLS=1;return add(L,mm(k,mul(c,SKYP*g*(b?1.9f:1.f))));}
   /* flat stone between the bars */v3 n=V(0,-1,0),p=add(h,V(0,-.02f,0));float gl;v3 cc=mul(base(1,p,n,&gl),.8f);if(b==0){A1=cc;N1=n;}return FAST?L:add(L,mm(k,light(add(p,V(0,-.03f,0)),n,cc)));}}}
 if(q<0){if(b==0)*far=60;return L;}if(b==0)*far=x;T*g=t+q;v3 p=add(o,mul(d,x)),n=nor(add(add(mul(g->n0,1-u-v),mul(g->n1,u)),mul(g->n2,v)));if(dot(n,d)>0)n=mul(n,-1);int m=(int)g->m;if(b==0&&(m==30||m==40))GLS=1;if(m==30)return add(L,mm(k,b?V(3,1.2f,.3f):V(13,6.2f,1.7f)));if(m==40){float r=p.z*2.2f,s=p.y*2.6f;float e=fminf(fabsf(r-roundf(r)),fabsf(s-roundf(s)));float h=h3((int)floorf(r+.5f),(int)floorf(s+.5f),3);v3 c=h<.4f?V(.05f,.16f,.62f):h<.7f?V(.03f,.35f,.50f):h<.85f?V(.35f,.05f,.40f):V(.50f,.30f,.08f);return add(L,mm(k,mul(c,e<.05f?.02f:.34f)));}
 float gl;v3 c=base(m,p,n,&gl);if(b==0){A1=c;N1=n;}if(m<4){v3 bp=mul(p,7);float b0=fb(bp);n=nor(add(n,mul(V(b0-fb(add(bp,V(.25f,0,0))),b0-fb(add(bp,V(0,.25f,0))),b0-fb(add(bp,V(0,0,.25f)))),.5f)));}
 v3 oo=add(p,mul(n,.012f));if(gl>0&&!FAST){float f=.05f+.95f*powf(1-cl(-dot(n,d)),5);f=fmaxf(f*(gl>.3f?1:.5f),m==8||m==10?.6f:m==11?.45f:m==5?.07f:0);float pr=b==0?.5f:f;if(rn()<pr){k=mul(k,f/pr);float ro=m==5?.030f:m==9?.03f:m==11?.25f:.13f;d=sub(d,mul(n,2*dot(d,n)));d=nor(add(d,mul(V(rn()-.5f,rn()-.5f,rn()-.5f),ro*2)));o=oo;if(m==8)k=mm(k,V(1,.64f,.25f));continue;}k=mul(k,(1-f)/(1-pr));}
 if(FAST)return L;L=add(L,mm(k,light(oo,n,c)));k=mm(k,c);if(b>=1&&k.x+k.y+k.z<.05f)return L;o=oo;d=cosd(n);}return L;}
static void*work(void*z){(void)z;for(;;){pthread_mutex_lock(&mu);int y=next_++;pthread_mutex_unlock(&mu);if(y>=H)return 0;for(int x=0;x<W;x++){sd=(y*W+x)*2654435761u+77;for(int i=0;i<4;i++)rn();float*q=O+NO*((long)y*W+x);float f=2560.f/W;for(int s=0;s<SP;s++){float X=(x+rn())*f-ox,Y=(y+rn())*f-oy;v3 d=nor(add(add(mul(cz,foc),mul(cx,X)),mul(cy,-Y)));float fa=60;v3 c=ray(cam,d,&fa);float m=fmaxf(c.x,fmaxf(c.y,c.z));if(m>14)c=mul(c,14/m);q[0]+=c.x;q[1]+=c.y;q[2]+=c.z;q[6]+=A1.x;q[7]+=A1.y;q[8]+=A1.z;q[9]+=N1.x;q[10]+=N1.y;q[11]+=N1.z;q[12]+=fa;q[13]+=GLS;if(FAST)continue;/* light in the air */if(fa>50)fa=50;float tt=fa*(s+rn())/SP;v3 p=add(cam,mul(d,tt));v3 a=sunat(p,.012f);float sm_=.55f+.9f*ns(mul(p,.55f))*ns(add(mul(p,1.3f),V(3,1,7)))*2;q[3]+=a.x*fa*sm_;q[4]+=a.y*fa*sm_;q[5]+=a.z*fa*sm_;}for(int j=0;j<NO;j++)q[j]/=SP;}}}
int main(int c,char**a){W=atoi(a[2]);H=atoi(a[3]);SP=atoi(a[4]);FAST=c>5;FILE*f=fopen("mesh.bin","rb");fseek(f,0,2);n=ftell(f)/76;rewind(f);float*m=malloc(76L*n);if(fread(m,76,n,f)!=(size_t)n)return 1;fclose(f);
 G=malloc(16L*TW*TH);f=fopen("window.raw","rb");if(fread(G,16,(long)TW*TH,f)!=(size_t)TW*TH)return 1;fclose(f);GL=calloc(LX*LY*3,4);for(int j=0;j<TH;j++)for(int i=0;i<TW;i++){float*q=G+4*((long)j*TW+i);if(q[3]>.5f)for(int k=0;k<3;k++)GL[3*((j/50)*LX+i/50)+k]+=q[k]/2500;}
 f=fopen("candles.bin","rb");fseek(f,0,2);NC=ftell(f)/12;rewind(f);CA=malloc(12*NC);if(fread(CA,12,NC,f)!=(size_t)NC)return 1;fclose(f);
 t=malloc(sizeof(T)*n);ce=malloc(12L*n);id=malloc(4L*n);for(int i=0;i<n;i++){float*q=m+19*i;v3 A=V(q[0],q[1],q[2]),B=V(q[3],q[4],q[5]),C=V(q[6],q[7],q[8]);t[i]=(T){A,sub(B,A),sub(C,A),V(q[9],q[10],q[11]),V(q[12],q[13],q[14]),V(q[15],q[16],q[17]),q[18]};for(int j=0;j<3;j++)ce[i][j]=(q[j]+q[3+j]+q[6+j])/3;id[i]=i;}nd=malloc(sizeof(Nd)*2L*n+64);nn=1;sw_=malloc(4L*n+4);build(0,0,n);T*s=malloc(sizeof(T)*n);for(int i=0;i<n;i++)s[i]=t[id[i]];t=s;
 SUN=nor(V(12.2f,6.3f,3.3f));cam=V(1,-21,3.f);foc=1180;ox=1560;oy=846;cz=V(0,1,0);cx=V(1,0,0);cy=V(0,0,1);O=calloc((long)W*H*NO,4);pthread_t th[2];for(int i=0;i<2;i++)pthread_create(th+i,0,work,0);for(int i=0;i<2;i++)pthread_join(th[i],0);f=fopen(a[1],"wb");fwrite(O,4*NO,(long)W*H,f);fclose(f);return 0;}
