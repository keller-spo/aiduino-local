#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>
typedef struct{float x,y,z;}v3;
static inline v3 V(float x,float y,float z){v3 a={x,y,z};return a;}
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline v3 sub(v3 a,v3 b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline v3 mul(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);} static inline v3 mv(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float len(v3 a){return sqrtf(dot(a,a));} static inline v3 nor(v3 a){return mul(a,1.f/(len(a)+1e-9f));}
static inline v3 crs(v3 a,v3 b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static inline v3 refl(v3 d,v3 n){return sub(d,mul(n,2*dot(d,n)));}
static inline v3 mixv(v3 a,v3 b,float t){return add(mul(a,1-t),mul(b,t));} static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline float smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return mixf(b,a,h)-k*h*(1-h);}
static inline v3 rx(v3 p,float a){float c=cosf(a),s=sinf(a);return V(p.x,c*p.y-s*p.z,s*p.y+c*p.z);} static inline v3 ry(v3 p,float a){float c=cosf(a),s=sinf(a);return V(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);} static inline v3 rz(v3 p,float a){float c=cosf(a),s=sinf(a);return V(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static inline float fr(float x){return x-floorf(x);} static inline float h2(float x,float y){return fr(sinf(x*127.1f+y*311.7f)*43758.5453f);}
static float vn(float x,float y){float i=floorf(x),j=floorf(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mixf(mixf(h2(i,j),h2(i+1,j),u),mixf(h2(i,j+1),h2(i+1,j+1),u),v);}
static float fbm(float x,float y,int o){float a=.5f,s=0;for(int i=0;i<o;i++){s+=a*vn(x,y);float t=x*1.6f+y*1.2f;y=-x*1.2f+y*1.6f;x=t+3.1f;a*=.5f;}return s;}
static float sdT(v3 p,float R,float r){float q=sqrtf(p.x*p.x+p.z*p.z)-R;return sqrtf(q*q+p.y*p.y)-r;}
v3 shade(float u,float v); /* u,v: -aspect..aspect, -1..1 (up) */
static int W,H,SP; static float*B; static int nexty=0; static pthread_mutex_t mx=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*a){for(;;){pthread_mutex_lock(&mx);int y=nexty++;pthread_mutex_unlock(&mx);if(y>=H)return 0;for(int x=0;x<W;x++){v3 c=V(0,0,0);for(int s=0;s<SP;s++){float jx=fr(s*.7548776f+.37f),jy=fr(s*.5698403f+.11f);v3 k=shade((2*(x+jx)-W)/H,-(2*(y+jy)-H)/H);k=V(k.x/(1+.15f*k.x),k.y/(1+.15f*k.y),k.z/(1+.15f*k.z));c=add(c,k);}float*o=B+3*(y*(long)W+x);o[0]=c.x/SP;o[1]=c.y/SP;o[2]=c.z/SP;}}}
int main(int n,char**a){W=atoi(a[1]);H=atoi(a[2]);SP=atoi(a[3]);B=malloc(sizeof(float)*3L*W*H);pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);FILE*f=fopen(a[4],"wb");fwrite(B,4,3L*W*H,f);fclose(f);return 0;}
