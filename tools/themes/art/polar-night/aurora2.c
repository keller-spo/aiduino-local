// The aurora: every curtain is a bent line; from each place of it thin rays go up to one point far above. Green below, violet above. Own work.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define CW 4960
#define CH 2640
#define OX 1200
#define OY 1800
static float*C;static float SHY=0;static unsigned sd=7;static float rn(void){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return(sd&0xffffff)/16777216.f;}
static float h1(int i,int s){unsigned a=i*374761393u+s*668265263u;a=(a^(a>>13))*1274126177u;return((a^(a>>16))&0xffffff)/16777216.f;}
static float vn(float x,int s){int i=floorf(x);float a=x-i;a=a*a*(3-2*a);return h1(i,s)*(1-a)+h1(i+1,s)*a;}
static float fb(float x,int s,int o){float r=0,a=.5f,t=0;for(int i=0;i<o;i++){r+=a*vn(x,s+i*17);t+=a;a*=.55f;x*=2.07f;}return r/t;}
static float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static void put(float x,float y,float r,float g,float b){x+=OX;y+=OY-SHY;int i=x,j=y;if(i<0||j<0||i>=CW-1||j>=CH-1)return;float u=x-i,v=y-j;float w[4]={(1-u)*(1-v),u*(1-v),(1-u)*v,u*v};for(int k=0;k<4;k++){float*q=C+3*((long)(j+(k>>1))*CW+i+(k&1));q[0]+=r*w[k];q[1]+=g*w[k];q[2]+=b*w[k];}}
static void curve(const float(*p)[2],int n,float len,float amp,float vio,int seed,float zx,float zy,float wob){/* p: way of the lower edge */
 int M=2600;float*X=malloc(4*M),*Y=malloc(4*M),*S=malloc(4*M);float L=0;for(int i=0;i<M;i++){float t=(float)i/(M-1)*(n-3)+1;int k=t;if(k>n-3)k=n-3;float f=t-k,f2=f*f,f3=f2*f;float c0=-.5f*f3+f2-.5f*f,c1=1.5f*f3-2.5f*f2+1,c2=-1.5f*f3+2*f2+.5f*f,c3=.5f*f3-.5f*f2;X[i]=c0*p[k-1][0]+c1*p[k][0]+c2*p[k+1][0]+c3*p[k+2][0];Y[i]=c0*p[k-1][1]+c1*p[k][1]+c2*p[k+1][1]+c3*p[k+2][1];if(i)L+=hypotf(X[i]-X[i-1],Y[i]-Y[i-1]);S[i]=L;}
 int N=L*26;int k=0;for(int q=0;q<N;q++){float s=L*(q+rn())/N;while(k<M-2&&S[k+1]<s)k++;while(k>0&&S[k]>s)k--;float f=(s-S[k])/(S[k+1]-S[k]+1e-6f);float x=X[k]+(X[k+1]-X[k])*f,y=Y[k]+(Y[k+1]-Y[k])*f;/* small folds */x+=wob*(fb(s*.012f,seed+50,3)-.5f)*2.6f;y+=wob*.8f*(fb(s*.014f,seed+80,3)-.5f)*2.4f+(rn()+rn()-1)*9;
  float big=ss(.26f,.74f,fb(s*.0016f,seed,3)),fine=fb(s*.030f,seed+9,4),ray=powf(fb(s*.06f,seed+21,3),2.2f);float en=ss(0,.10f,s/L)*ss(1,.86f,s/L);float a=amp*en*(.10f+big*1.25f)*(.55f+1.0f*fine*fine*1.5f+.55f*ray);float l=len*(.45f+.75f*fb(s*.004f,seed+31,3)+.55f*ray*fine);float dx=zx-x,dy=zy-y,m=1/hypotf(dx,dy);dx*=m;dy*=m;
  float st=1.9f;int n2=l*1.25f/st;for(int i=0;i<n2;i++){float t=(i+rn())*st,u=t/l;float e=ss(-.004f,.035f+10/l,u)*(expf(-u*4.2f)*1.05f+.17f*expf(-u*1.7f))*ss(1.25f,.75f,u);if(e<.004f)continue;float w=ss(.10f,.62f,u+(vio-.5f)*.55f);float r=.17f*(1-w)+.58f*w,g=.92f*(1-w)+.17f*w,b=.44f*(1-w)+.98f*w;float lo=expf(-u*u*900)*.35f*vio;r+=lo*.9f;b+=lo*.6f;put(x+dx*t,y+dy*t,r*a*e,g*a*e,b*a*e);}}free(X);free(Y);free(S);}
int main(void){C=calloc((long)CW*CH*3,4);
 /* the great ribbon: comes from the top right, folds twice, runs out to the left behind the code */
 static const float A[][2]={{2500,-900},{2420,-520},{2330,-220},{2270,10},{2130,150},{1960,235},{1925,320},{2010,385},{1960,452},{1790,478},{1600,455},{1420,468},{1270,520},{1090,548},{900,520},{690,470},{470,478},{240,520},{20,540},{-250,520},{-700,560}};
 static const float A2[][2]={{2440,-900},{2370,-420},{2255,-90},{2080,95},{1900,190},{1850,290},{1900,360},{1840,420},{1650,425},{1500,400},{1330,425},{1150,480},{960,470},{700,410},{420,420},{100,460},{-300,480}};
 /* violet, lower right, seen through the first */
 static const float B[][2]={{3500,120},{3100,150},{2800,215},{2560,330},{2380,400},{2290,470},{2190,505},{2040,540},{1880,580},{1700,585},{1500,600},{1250,612},{1000,618}};
 /* a pale one high on the left */
 static const float D[][2]={{1900,-700},{1650,-420},{1420,-160},{1230,20},{1060,130},{860,175},{700,250},{520,268},{330,225},{120,260},{-100,330},{-500,330}};
 static const float E[][2]={{3600,-1300},{2900,-1050},{2100,-900},{1300,-720},{600,-660},{-200,-700},{-900,-620}};
 SHY=118;curve(A,21,350,1.15f,.50f,5,1500,-2100,17);curve(A2,17,430,.42f,.80f,23,1500,-2100,24);curve(B,13,300,.62f,1.02f,41,1700,-1900,16);SHY=70;curve(D,12,400,.36f,.85f,77,1300,-2400,24);SHY=0;curve(E,7,700,.6f,.6f,101,1700,-2600,60);
 FILE*f=fopen("sky.raw","wb");fwrite(C,12,(long)CW*CH,f);fclose(f);return 0;}
