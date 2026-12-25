attribute vec4 style;
#ifdef CITY_CLOTH
uniform float uTime;
#endif
#ifdef BLOCK_INSTANCES
attribute vec4 center;
attribute vec4 shape;
#endif
varying vec3 vWorld, vNormal;
varying vec2 vUv;
flat varying vec4 vStyle;
void main(){
#ifdef BLOCK_INSTANCES
  vec2 s=shape.zw;
  mat2 rotate=mat2(s.x,s.y,-s.y,s.x);
  float sink=floor(style.w/16.);
  float pitch=mod(style.w,16.);
  float y=position.y==0.?-sink:position.y==2.?center.w+pitch:center.w;
  // For a box, opposite wall pairs cannot both face a perspective eye.
  // Rotate the same four corners by pi to draw the opposite face with
  // its original texture orientation and winding. Retain both roof faces.
  float turn=uv.y<0. && dot(cameraPosition.xz-center.xz,rotate*normal.xz)<0.?-1.:1.;
  vec2 xz=center.xz+rotate*(position.xz*shape.xy*turn);
  vWorld=vec3(xz.x,y+center.y,xz.y);
  vec3 n=normal;
  n.xz*=turn;
  if(n.y>.5)n.z*=pitch*2./shape.y;
  vNormal=vec3((rotate*n.xz).x,n.y,(rotate*n.xz).y);
  vUv=vec2(uv.x*dot(abs(normal.zx),shape.xy),y);
  vStyle=vec4(style.xyz,center.w);
  if(style.x<4.&&normal.y<.5){
    float length=dot(abs(normal.zx),shape.xy),pattern=floor(style.z/256.);
    float span=max(1.,floor(length/(pattern>=8.?12.4:10.67)+.5));
    float start=0.;
    if(length<7.24){
      span=length/8.9;
      start=(pattern==0.?.37:pattern==3.?.263:.5)-span*.5;
    }
    vUv.x=12.*(uv.x*span+start);
  }
#else
  vWorld=position;
  vNormal=normal;
  vUv=uv;
  vStyle=style;
  #ifdef USE_INSTANCING
    vWorld=(instanceMatrix*vec4(position,1.)).xyz;
    vNormal=normalize(mat3(instanceMatrix)*normal);
  #endif
  #ifdef CITY_CLOTH
    if(style.x==15. && style.z>=20.){
      float wave=2.7*uTime+position.x*.62+position.z*.71+style.w+uv.x*5.13;
      float t=1.-uv.y;
      // Use world axes so the front and back stay together.
      float swell=t*(.096*sin(wave)+.06*sin(wave*1.75-.7));
      vWorld.xz+=vec2(.816,.624)*swell;
      vWorld.y+=t*(.027+.022*sin(wave*2.3));
      vNormal=normalize(normal+vec3(.23*cos(wave)*t,.093*sin(wave),-.13*cos(wave)*t));
    }
    if(style.x==7. && style.z==60.){
      float t=uv.x;
      if(style.w>0.){
        float slot=style.w-1.;
        vStyle.z=246.+floor(slot/3.);
        vStyle.w=0.;
        vUv.x=((mod(slot,3.)+.045+.91*uv.x)/3.-.01)/.98;
        vUv.y=.018+.964*uv.y;
      }
      float wave=t*7.5-uTime*3.2+position.x*.073+uv.y*.7;
      float swell=sin(wave)*.065+sin(wave*1.93+.4)*.018;
      vWorld+=normal*style.y*t*swell;
      vWorld.y-=abs(style.y)*t*(.035+.014*sin(uTime*2.1+t*5.));
      vec3 along=vec3(normal.z,0.,-normal.x);
      vNormal=normalize(normal-along*(swell+t*(.49*cos(wave)+.26*cos(1.93*wave+.4))));
    }
  #endif
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
