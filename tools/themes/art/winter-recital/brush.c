// a loaded flat brush. gcc -O3 -march=native -ffast-math brush.c -o brush -lm
// brush in.raw(rgb f32) dir.raw(angle,strength,size,detail f32) out.raw W H seed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static int W,H;static unsigned sd=1;static float rn(){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return (sd&0xffffff)/16777216.f;}static float gs(){return (rn()+rn()+rn()+rn()-2)*1.0f;}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static void blur(float*s,float*d,int n,float r){ // three boxes
  int k=(int)(r*1.0f+.5f);if(k<1){if(s!=d)memcpy(d,s,4l*n*W*H);return;}float*t=malloc(4l*n*W*H);memcpy(d,s,4l*n*W*H);
  for(int it=0;it<3;it++){for(int y=0;y<H;y++)for(int c=0;c<n;c++){float a=0;float*p=d+(long)y*W*n+c;for(int i=-k;i<=k;i++)a+=p[(int)cl(i,0,W-1)*n];for(int x=0;x<W;x++){t[((long)y*W+x)*n+c]=a/(2*k+1);a+=p[(int)cl(x+k+1,0,W-1)*n]-p[(int)cl(x-k,0,W-1)*n];}}
    for(int c=0;c<n;c++)for(int x=0;x<W;x++){float a=0;float*p=t+(long)x*n+c;long S=(long)W*n;for(int i=-k;i<=k;i++)a+=p[(long)cl(i,0,H-1)*S];for(int y=0;y<H;y++){d[((long)y*W+x)*n+c]=a/(2*k+1);a+=p[(long)cl(y+k+1,0,H-1)*S]-p[(long)cl(y-k,0,H-1)*S];}}}free(t);}
static float*C,*HT,*D,*TA,*TC;
static float angle(int x,int y){long i=(long)y*W+x;float a=D[i*4],k=TC[i];float c=cosf(2*a)*(1-k)+cosf(2*TA[i])*k,s=sinf(2*a)*(1-k)+sinf(2*TA[i])*k;return .5f*atan2f(s,c);}
static void stroke(float*ref,float x,float y,float R,float len,float stopd,float dry,float ovr){
  int xi=cl(x,0,W-1),yi=cl(y,0,H-1);float*q=ref+((long)yi*W+xi)*3;float c[3]={q[0],q[1],q[2]};float L=(c[0]+c[1]+c[2])/3;stopd*=cl(.20f+1.7f*L,.30f,1.15f);
  float v=1+gs()*.085f,wm=gs()*.020f*(.25f+L);c[0]=cl(c[0]*v+wm,0,1);c[1]=cl(c[1]*v,0,1);c[2]=cl(c[2]*v-wm*.9f,0,1);
  float st=1.1f;int n=len/st;if(n>700)n=700;static float px[701],py[701],pa[701];float a0=angle(xi,yi)+gs()*.16f;if(rn()<.5f)a0+=3.14159f;float X=x-cosf(a0)*len*.4f,Y=y-sinf(a0)*len*.4f;
  // walk back only as far as the colour holds
  {float bx=x,by=y;int k=0;for(;k<n*.4f;k++){float nx=bx-cosf(a0)*st,ny=by-sinf(a0)*st;if(nx<0||ny<0||nx>=W||ny>=H)break;float*r=ref+((long)(int)ny*W+(int)nx)*3;if(fabsf(r[0]-q[0])+fabsf(r[1]-q[1])+fabsf(r[2]-q[2])>stopd)break;bx=nx;by=ny;}X=bx;Y=by;}
  int m=0;float a=a0,over=0;for(;m<n;m++){if(X<0||Y<0||X>=W||Y>=H)break;float*r=ref+((long)(int)Y*W+(int)X)*3;float e=fabsf(r[0]-q[0])+fabsf(r[1]-q[1])+fabsf(r[2]-q[2]);if(e>stopd){over+=st;if(over>R*ovr)break;}px[m]=X;py[m]=Y;float b=angle((int)X,(int)Y);float d=b-a;d-=3.14159f*roundf(d/3.14159f);a+=cl(d,-.05f,.05f);pa[m]=a;X+=cosf(a)*st;Y+=sinf(a)*st;}
  if(m<3){if(m<1)return;while(m<3){px[m]=px[m-1]+cosf(a)*st;py[m]=py[m-1]+sinf(a)*st;pa[m]=a;m++;}}
  int nb=(int)(2*R/1.15f)+1;if(nb>220)nb=220;float tone=0,ld=rn();float ph=rn()*9;
  for(int b=0;b<nb;b++){tone=tone*.84f+gs()*.20f;ld=ld*.78f+rn()*.22f;float u=nb>1?b/(nb-1.f)*2-1:0;float edge=1-.35f*ss(.75f,1,fabsf(u))*rn()*2;float run=1-dry*(.15f+1.25f*(1-ld))*(.6f+.8f*rn());float t0=rn()*.05f+.05f*fabsf(u);float w=.86f+.14f*rn();
    float bc[3];for(int k=0;k<3;k++)bc[k]=cl(c[k]*(1+tone*.30f)+tone*.012f,0,1);
    for(int s=0;s<m;s++){float t=s/(float)m;if(t<t0)continue;float al=w*edge*ss(run+.12f,run-.05f,t);if(al<.03f)continue;float sw=R*(1-.12f*ss(.7f,1,t))*(1+.05f*sinf(s*.05f+ph));float o=u*sw;float fx=px[s]-sinf(pa[s])*o,fy=py[s]+cosf(pa[s])*o;int ix=(int)floorf(fx),iy=(int)floorf(fy);fx-=ix;fy-=iy;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){int xx=ix+i,yy=iy+j;if(xx<0||yy<0||xx>=W||yy>=H)continue;float g=al*(i?fx:1-fx)*(j?fy:1-fy)*.95f;if(g<=0)continue;long z=(long)yy*W+xx;for(int k=0;k<3;k++)C[z*3+k]+=(bc[k]-C[z*3+k])*g;HT[z]+=(ld+.25f-HT[z])*g;}}}
}
int main(int n,char**v){W=atoi(v[4]);H=atoi(v[5]);sd=atoi(v[6])*7919+17;long N=(long)W*H;float*I=malloc(N*12);D=malloc(N*16);FILE*f=fopen(v[1],"rb");if(!fread(I,12,N,f))return 1;fclose(f);f=fopen(v[2],"rb");if(!fread(D,16,N,f))return 1;fclose(f);
  C=malloc(N*12);HT=calloc(N,4);TA=malloc(N*4);TC=malloc(N*4);float*ref=malloc(N*12),*g=malloc(N*4),*T=calloc(N*3,4);
  {float*s=malloc(N*12);blur(I,s,3,3);for(long i=0;i<N;i++)g[i]=.35f*s[i*3]+.45f*s[i*3+1]+.2f*s[i*3+2];free(s);}
  for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){long i=(long)y*W+x;float dx=g[i+1]-g[i-1],dy=g[i+W]-g[i-W];T[i*3]=dx*dx;T[i*3+1]=dx*dy;T[i*3+2]=dy*dy;}
  blur(T,T,3,7);for(long i=0;i<N;i++){float a=T[i*3],b=T[i*3+1],c=T[i*3+2];float q=sqrtf((a-c)*(a-c)+4*b*b);TA[i]=.5f*atan2f(2*b,a-c)+1.5708f;TC[i]=(q/(a+c+1e-7f))*ss(.0016f,.0055f,sqrtf(a+c))*.95f*(1-D[i*4+1]*.5f);}
  // the ground: a rusty wash that stays visible in the gaps
  blur(I,ref,3,48);for(long i=0;i<N;i++){float l=(ref[i*3]+ref[i*3+1]+ref[i*3+2])/3;float k=.42f;C[i*3]=ref[i*3]*(1-k)+(.10f+l*.95f)*k;C[i*3+1]=ref[i*3+1]*(1-k)+(.065f+l*.60f)*k;C[i*3+2]=ref[i*3+2]*(1-k)+(.065f+l*.52f)*k;HT[i]=.4f;}
  float RR[7]={60,34,19,10.4f,5.6f,3.0f,1.8f},TH[7]={-1,.045f,.050f,.050f,.046f,.046f,.060f},LN[7]={9,9,9,8,7,6,5},DR[7]={.55f,.60f,.58f,.45f,.28f,.12f,.05f};
  for(int L=0;L<7;L++){blur(I,ref,3,L<3?RR[L]*.12f:0);float sp=RR[L]*(L==0?.72f:.85f);int gx=W/sp+1,gy=H/sp+1,tot=gx*gy;int*o=malloc(4l*tot);for(int i=0;i<tot;i++)o[i]=i;for(int i=tot-1;i>0;i--){int j=rn()*(i+1);if(j>i)j=i;int t=o[i];o[i]=o[j];o[j]=t;}int cnt=0;
    for(int i=0;i<tot;i++){float x=(o[i]%gx+rn())*sp,y=(o[i]/gx+rn())*sp;if(x>=W||y>=H)continue;long z=(long)(int)y*W+(int)x;float sz=D[z*4+2],dt=D[z*4+3];if(L<2&&sz<.45f&&rn()>sz*1.6f+(L==0?1:0))continue;
      float e=0;int c=0;float r=RR[L]*.7f;float lm=(ref[z*3]+ref[z*3+1]+ref[z*3+2])/3;float rel=cl(.16f+1.75f*lm,.26f,1.1f);for(int j=-2;j<=2;j++)for(int k=-2;k<=2;k++){int X=x+k*r*.5f,Y=y+j*r*.5f;if(X<0||Y<0||X>=W||Y>=H)continue;long q=((long)Y*W+X)*3;e+=fabsf(ref[q]-C[q])+fabsf(ref[q+1]-C[q+1])+fabsf(ref[q+2]-C[q+2]);c++;}
      e/=3*c+.01f;if(e<TH[L]*rel/dt)continue;float R=RR[L]*(.70f+.60f*rn());stroke(ref,x,y,R,R*LN[L]*(.55f+.9f*rn()),L<2?.20f:L<4?.15f:.11f,DR[L],L<2?.10f:L<3?.03f:0);cnt++;}
    free(o);fprintf(stderr,"%d ",cnt);}
  blur(HT,g,1,1);for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){long i=(long)y*W+x;float d=(g[i-1]-g[i+1])*.35f+(g[i-W]-g[i+W])*.65f;float l=(C[i*3]+C[i*3+1]+C[i*3+2])/3;d*=.055f+.22f*l;for(int k=0;k<3;k++)C[i*3+k]=cl(C[i*3+k]+d,0,1);}
  f=fopen(v[3],"wb");fwrite(C,12,N,f);fclose(f);fprintf(stderr,"\n");return 0;}
