// cu.c - a photographed cumulus: nested billows, light and sky swept through the volume, several orders of scattering.
// Same lens as the room. A second pass looks up from under the water line and gives the true mirror image.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static float nz[64][64][64];static inline float cl(float a){return a<0?0:a>1?1:a;}
static inline float vn(float X,float Y,float Z){float x=.36f*X+.80f*Y-.48f*Z,y=-.80f*X+.48f*Y+.36f*Z,z=.48f*X+.36f*Y+.80f*Z;x+=.31f*z;int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define Q(p,q,r) nz[(i+p)&63][(j+q)&63][(k+r)&63]
 return ((Q(0,0,0)*(1-a)+Q(1,0,0)*a)*(1-b)+(Q(0,1,0)*(1-a)+Q(1,1,0)*a)*b)*(1-c)+((Q(0,0,1)*(1-a)+Q(1,0,1)*a)*(1-b)+(Q(0,1,1)*(1-a)+Q(1,1,1)*a)*b)*c;}
static int NX,NY,NZ;static float X0,Y0,Z0,S,*D,*A,*B,*C;
#define AT(g,i,j,k) g[((size_t)(k)*NY+(j))*NX+(i)]
static inline float smp(float*g,float x,float y,float z){x=(x-X0)/S;y=(y-Y0)/S;z=(z-Z0)/S;int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);if(i<0||j<0||k<0||i>=NX-1||j>=NY-1||k>=NZ-1)return -1;float a=x-i,b=y-j,c=z-k;
 return ((AT(g,i,j,k)*(1-a)+AT(g,i+1,j,k)*a)*(1-b)+(AT(g,i,j+1,k)*(1-a)+AT(g,i+1,j+1,k)*a)*b)*(1-c)+((AT(g,i,j,k+1)*(1-a)+AT(g,i+1,j,k+1)*a)*(1-b)+(AT(g,i,j+1,k+1)*(1-a)+AT(g,i+1,j+1,k+1)*a)*b)*c;}
int main(int c,char**g){ // spheres out W H vx vy f | X0 Y0 Z0 S NX NY NZ | Lx Ly Lz | floor | px py pz pI
 float a[32];for(int i=3;i<c&&i<32;i++)a[i]=atof(g[i]);int W=a[3],H=a[4];float vx=a[5],vy=a[6],fl=a[7];X0=a[8];Y0=a[9];Z0=a[10];S=a[11];NX=a[12];NY=a[13];NZ=a[14];float L[3]={a[15],a[16],a[17]},fy=a[18],pt[4]={a[19],a[20],a[21],a[22]},fo=c>23?a[23]:9;float q=.0178f/S;
 float ln=sqrtf(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]);for(int i=0;i<3;i++)L[i]/=ln;srand(5);for(int i=0;i<64*64*64;i++)((float*)nz)[i]=(float)rand()/RAND_MAX;size_t n=(size_t)NX*NY*NZ;D=malloc(4*n);A=calloc(n,4);B=calloc(n,4);C=calloc(n,4);for(size_t i=0;i<n;i++)D[i]=-1;
 FILE*f=fopen(g[1],"r");float x,y,z,r;while(fscanf(f,"%f %f %f %f",&x,&y,&z,&r)==4){int i0=fmaxf(0,(x-r-X0)/S-1),i1=fminf(NX-1,(x+r-X0)/S+1),j0=fmaxf(0,(y-r-Y0)/S-1),j1=fminf(NY-1,(y+r-Y0)/S+1),k0=fmaxf(0,(z-r-Z0)/S-1),k1=fminf(NZ-1,(z+r-Z0)/S+1);
  for(int k=k0;k<=k1;k++)for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){float dx=X0+i*S-x,dy=Y0+j*S-y,dz=Z0+k*S-z,d=r-sqrtf(dx*dx+dy*dy+dz*dz);if(d>AT(D,i,j,k))AT(D,i,j,k)=d;}}fclose(f);
 #pragma omp parallel for
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float d=AT(D,i,j,k);if(d<-.07f/q){AT(D,i,j,k)=0;continue;}float X=X0+i*S,Y=Y0+j*S,Z=Z0+k*S,m=0,p=.5f,s=4.4f*q;for(int o=0;o<4;o++){m+=p*(1-fabsf(2*vn(X*s+o*9,Y*s+o*4,Z*s+o*6)-1));p*=.52f;s*=2.1f;}d+=(m-.63f)*.115f/q;float base=cl((Y-fy-.015f)/(.10f+.16f*vn(X*1.3f,0,Z*1.3f)));AT(D,i,j,k)=cl(d*30*q)*base;}
 #pragma omp parallel for schedule(dynamic,2)
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){if(AT(D,i,j,k)<=.003f)continue;float X=X0+i*S,Y=Y0+j*S,Z=Z0+k*S,t=.013f/q,dt=.018f/q,o=0;for(int s=0;s<34;s++){float d=smp(D,X+L[0]*t,Y+L[1]*t,Z+L[2]*t);if(d<0)break;o+=d*dt;t+=dt;dt*=1.095f;}AT(A,i,j,k)=o;t=.03f/q;dt=.05f/q;o=0;for(int s=0;s<11;s++){float d=smp(D,X-.12f*t,Y+t,Z-.35f*t);if(d<0)break;o+=d*dt;t+=dt;dt*=1.25f;}AT(B,i,j,k)=o;
   if(pt[3]>0){float dx=pt[0]-X,dy=pt[1]-Y,dz=pt[2]-Z,l=sqrtf(dx*dx+dy*dy+dz*dz);if(l<4.2f){o=0;for(int s=0;s<26;s++){float u=(s+.5f)/26,d=smp(D,X+dx*u,Y+dy*u,Z+dz*u);if(d>0)o+=d*l/26;}AT(C,i,j,k)=pt[3]*(expf(-o*5.f*q)+.22f*expf(-o*1.1f*q))/(1+l*l*fo);}}}
 f=fopen(g[2],"wb");float*O=malloc((size_t)W*H*16);
 for(int pass=0;pass<2;pass++){float oy=pass?2*fy:0,sg=pass?-1:1;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float*o=O+((size_t)j*W+i)*4;o[0]=o[1]=0;o[2]=1;o[3]=99;float dx=(i+.5f-vx)/fl,dy=-(j+.5f-vy)/fl*sg;if(pass&&j<vy)continue;float T=1,E=0,E2=0,zf=99,dt=.011f/q;for(float t=Z0;t<Z0+NZ*S&&T>.008f;t+=dt){float x=dx*t,y=oy+dy*t,d=smp(D,x,y,t);if(d<=.004f)continue;
    if(d<.985f){float k=34*q,m=1-fabsf(2*vn(x*k,y*k,t*k)-1);k*=2.17f;m=.6f*m+.4f*(1-fabsf(2*vn(x*k,y*k,t*k)-1));d=cl(d*1.40f-(1-m)*.52f);if(d<=.004f)continue;}
    float a=smp(A,x,y,t)*q,b=smp(B,x,y,t)*q;float li=.92f*expf(-a*17.f)+.30f*expf(-a*6.f)+.15f*expf(-a*1.9f);float am=.105f*expf(-b*3.2f)+.030f*expf(-b*.7f)+.012f;float w=1-expf(-d*30*q*dt);E+=T*w*(li+am);E2+=T*w*smp(C,x,y,t);T*=1-w;if(zf>90&&T<.55f)zf=t;}
   o[0]=E;o[1]=E2;o[2]=T;o[3]=zf;}
 fwrite(O,16,(size_t)W*H,f);}fclose(f);}
