#define main main_stones
#include "stones.c"
#undef main
/* 24 single stones, 64 points each, rgba */
int main(void){cutstone();int S=64,M=24;float*o=calloc(S*M*S*4,4);for(int i=0;i<M;i++){int kind=i%6==5?4:i%6==2?3:i%3==1?2:0;float turn=i*1.37f;for(int y=0;y<S;y++)for(int x=0;x<S;x++){float r=0,g=0,b=0,a=0;for(int s=0;s<16;s++){int hit;v3 c=gem((x+fr(s*.7548776f)-S/2)/(S*.485f),(y+fr(s*.5698403f)-S/2)/(S*.485f),kind,turn,&hit);if(hit){r+=c.x;g+=c.y;b+=c.z;a+=1;}}float*p=o+4*(y*S*M+i*S+x);if(a>0){p[0]=r/a;p[1]=g/a;p[2]=b/a;p[3]=a/16;}}}FILE*f=fopen("sprites.raw","wb");fwrite(o,4,S*M*S*4,f);fclose(f);return 0;}
