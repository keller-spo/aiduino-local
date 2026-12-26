
#include <math.h>
#include <stdlib.h>
#include <string.h>
int dots(const float*L,int w,int h,int W,int H,float*out,int maxn,unsigned sd,int tries){static short*g;int n=0;char*occ=calloc(W*H,1);srand(sd);
 for(int t=0;t<tries&&n<maxn;t++){int x=(rand()%(W*4))/4,y=rand()%H;float l=L[(y*h/H)*w+(x*w/W)];if(l<.004f)continue;if((float)rand()/RAND_MAX>.35f+l*1.4f)continue;float r=1.32f/powf(l+.010f,.44f);if(r>15)r=15;if(r<1.75f)r=1.75f;int R=(int)r;int ok=1;
  for(int j=-R;j<=R&&ok;j++)for(int i=-R;i<=R;i++){int a=x+i,b=y+j;if(a<0||b<0||a>=W||b>=H||i*i+j*j>r*r)continue;if(occ[b*W+a]){ok=0;break;}}
  if(ok){occ[y*W+x]=1;out[n*3]=x;out[n*3+1]=y;out[n*3+2]=l;n++;}}free(occ);return n;}