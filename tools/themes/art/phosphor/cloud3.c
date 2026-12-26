// cloud.c - cumulus from nested billows: density grid, light swept through the grid, then ray marched
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static float nz[64][64][64];static inline float cl(float a){return a<0?0:a>1?1:a;}
static inline float vn(float x,float y,float z){int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define Q(p,q,r) nz[(i+p)&63][(j+q)&63][(k+r)&63]
 return ((Q(0,0,0)*(1-a)+Q(1,0,0)*a)*(1-b)+(Q(0,1,0)*(1-a)+Q(1,1,0)*a)*b)*(1-c)+((Q(0,0,1)*(1-a)+Q(1,0,1)*a)*(1-b)+(Q(0,1,1)*(1-a)+Q(1,1,1)*a)*b)*c;}
static int NX,NY,NZ;static float X0,Y0,Z0,S;static float*D,*Lg,*Lb;static int nb;static float bp[8][4];
#define AT(g,i,j,k) g[((size_t)(k)*NY+(j))*NX+(i)]
static float smp(float*g,float x,float y,float z){x=(x-X0)/S;y=(y-Y0)/S;z=(z-Z0)/S;int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);if(i<0||j<0||k<0||i>=NX-1||j>=NY-1||k>=NZ-1)return -1;float a=x-i,b=y-j,c=z-k;
 return ((AT(g,i,j,k)*(1-a)+AT(g,i+1,j,k)*a)*(1-b)+(AT(g,i,j+1,k)*(1-a)+AT(g,i+1,j+1,k)*a)*b)*(1-c)+((AT(g,i,j,k+1)*(1-a)+AT(g,i+1,j,k+1)*a)*(1-b)+(AT(g,i,j+1,k+1)*(1-a)+AT(g,i+1,j+1,k+1)*a)*b)*c;}
int main(int c,char**g){X0=atof(g[6]);Y0=atof(g[7]);Z0=atof(g[8]);S=atof(g[9]);NX=atoi(g[10]);NY=atoi(g[11]);NZ=atoi(g[12]);float q=.0178f/S;int W=2560,H=1440;srand(5);for(int i=0;i<64*64*64;i++)((float*)nz)[i]=(float)rand()/RAND_MAX;float vx=atof(g[3]),vy=atof(g[4]),fl=atof(g[5]);D=malloc(sizeof(float)*NX*NY*NZ);Lg=malloc(sizeof(float)*NX*NY*NZ);for(size_t i=0;i<(size_t)NX*NY*NZ;i++)D[i]=-1;
 FILE*f=fopen(g[1],"r");float x,y,z,r;while(fscanf(f,"%f %f %f %f",&x,&y,&z,&r)==4){int a=(int)((x-r-X0)/S)-1,b=(int)((x+r-X0)/S)+1,e=(int)((y-r-Y0)/S)-1,h=(int)((y+r-Y0)/S)+1,p=(int)((z-r-Z0)/S)-1,q=(int)((z+r-Z0)/S)+1;
  for(int k=p<0?0:p;k<=q&&k<NZ;k++)for(int j=e<0?0:e;j<=h&&j<NY;j++)for(int i=a<0?0:a;i<=b&&i<NX;i++){float dx=X0+i*S-x,dy=Y0+j*S-y,dz=Z0+k*S-z;float d=(r-sqrtf(dx*dx+dy*dy+dz*dz));if(d>AT(D,i,j,k))AT(D,i,j,k)=d;}}fclose(f);
 #pragma omp parallel for
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float d=AT(D,i,j,k);if(d<-.06f/q){AT(D,i,j,k)=0;continue;}float X=X0+i*S,Y=Y0+j*S,Z=Z0+k*S,n=0,a=.5f,s=5.6f*q;for(int o=0;o<4;o++){n+=a*(1-fabsf(2*vn(X*s+o*9,Y*s+o*4,Z*s+o*6)-1));a*=.5f;s*=2.1f;}AT(D,i,j,k)=cl((d+(n-.62f)*.10f/q)*38*q);}
 float L[3]={-.74f,.62f,.06f};float l=sqrtf(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]);for(int i=0;i<3;i++)L[i]/=l;
 #pragma omp parallel for
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float a=0,X=X0+i*S,Y=Y0+j*S,Z=Z0+k*S,t=.018f/q,dt=.02f/q;for(int s=0;s<34;s++){float d=smp(D,X+L[0]*t,Y+L[1]*t,Z+L[2]*t);if(d<0)break;a+=d*dt;t+=dt;dt*=1.09f;}AT(Lg,i,j,k)=a;}
 if(c>13){f=fopen(g[13],"r");while(nb<8&&fscanf(f,"%f %f %f %f",bp[nb],bp[nb]+1,bp[nb]+2,bp[nb]+3)==4)nb++;fclose(f);}Lb=calloc((size_t)NX*NY*NZ,4);
 if(nb){
 #pragma omp parallel for
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){if(AT(D,i,j,k)<=.004f)continue;float X=X0+i*S,Y=Y0+j*S,Z=Z0+k*S,e=0;for(int b=0;b<nb;b++){float dx=bp[b][0]-X,dy=bp[b][1]-Y,dz=bp[b][2]-Z,l=sqrtf(dx*dx+dy*dy+dz*dz);if(l>1.6f)continue;float a=0,n=22;for(int s=0;s<n;s++){float t=(s+.5f)/n;float d=smp(D,X+dx*t,Y+dy*t,Z+dz*t);if(d>0)a+=d*l/n;}e+=bp[b][3]*(expf(-a*7.f)+.16f*expf(-a*1.6f))/(1+l*l*26);}AT(Lb,i,j,k)=e;}}
 float*O=calloc(W*H*4,4);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float dx=(i+.5f-vx)/fl,dy=-(j+.5f-vy)/fl,T=1,E=0,zz=0,zw=0,E2=0;for(float t=Z0;t<Z0+NZ*S&&T>.01f;t+=.011f/q){float d=smp(D,dx*t,dy*t,t);if(d<=.004f)continue;if(d<.98f){float n=1-fabsf(2*vn(dx*t*46*q,dy*t*46*q,t*46*q)-1);n=.65f*n+.35f*(1-fabsf(2*vn(dx*t*97*q,dy*t*97*q,t*97*q)-1));d=cl(d*1.5f-(1-n)*.75f);if(d<=.004f)continue;}float a=smp(Lg,dx*t,dy*t,t);float li=1.15f*expf(-a*13.f*q)+.20f*expf(-a*2.6f*q)+.03f;float ab=1-expf(-d*34*.011f);E+=T*ab*li;if(nb)E2+=T*ab*fmaxf(0,smp(Lb,dx*t,dy*t,t));zz+=T*ab*t;zw+=T*ab;T*=1-ab;}float*o=O+(j*W+i)*4;o[3]=E2;o[0]=E;o[1]=T;o[2]=zw>0?zz/zw:99;}
 f=fopen(g[2],"wb");fwrite(O,4,W*H*4,f);fclose(f);}
