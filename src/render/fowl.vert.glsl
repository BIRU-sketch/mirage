attribute vec4 origin,pose,style;
varying vec3 vWorld,vNormal,vTint;
varying vec2 vUv;
uniform float uTime;
mat2 turn(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  vec3 p=position,n=normal;
  float seed=pose.y;
  float time=uTime+seed*11.;
  #ifdef WADING
    float watch=.673*sin(time*.916)*sin(time*.73)+.362*cos(time*2.36);
    float part=style.w==1.||style.w>3.5?smoothstep(.062,.181,p.y):.0;
    float look=watch*part;
    float dip=smoothstep(.62,.984,cos(time*.857))*smoothstep(.42,.963,sin(time*.574));
    p.xz=turn(look)*(p.xz-vec2(0.,.16))+vec2(0.,.16);
    n.xz=turn(look)*n.xz;
    mat2 neck=turn(part*(.076*sin(time*3.146)+1.094*dip));
    p.yz=neck*(p.yz-vec2(.12,.114))+vec2(.12,.114);
    n.yz=neck*n.yz;
    float rock=.059*sin(time*1.45)+.035*sin(time*3.14)-dip*.08;
    mat2 sway=turn(rock);
    p.yz=sway*p.yz;n.yz=sway*n.yz;
  #else
    float phase=time*22.35+seed*3.1;
    if(style.w==2.){
      float side=sign(p.x);
      float span=abs(p.x);
      float wrist=smoothstep(.274,.625,span);
      float amplitude=pose.z;
      float angle=(.135+.869*sin(phase-.435*wrist)*amplitude)*side;
      float fold=.214*amplitude*(1.+cos(phase-.6))*wrist;
      mat2 flap=turn(angle);
      p.z-=fold;
      vec2 shoulder=vec2(.068*side,.118);
      p.xy=flap*(p.xy-shoulder)+shoulder;
      n.xy=flap*n.xy;
    }
    p.y-=.008*sin(phase-.3)*pose.z;
    p.y+=.044*(.19-p.z);
  #endif
  mat2 bank=turn(pose.x);
  p.xy=bank*p.xy;n.xy=bank*n.xy;
  mat2 bearing=turn(-origin.w);
  p.xz=bearing*p.xz;n.xz=bearing*n.xz;
  vNormal=n;
  vTint=style.rgb*(.918+.154*seed);
  vUv=uv;
  vWorld=origin.xyz+p*pose.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
