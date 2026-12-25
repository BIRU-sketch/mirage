attribute vec4 tree;
attribute vec4 style;
uniform float uTime,uRain;
varying vec3 vWorld,vN;
varying vec2 vUv;
varying vec3 vTint;
flat varying vec2 vAtlas;
void main(){
  float kind=mod(tree.w,4.);
  float height=floor(tree.w*.25)*.5;
  vec2 seed=fract(mat2(.3045,.5061,.01417,-.671)*tree.xz);
  float angle=6.283185*seed.y;
  vec2 side=vec2(cos(angle),sin(angle));
  mat2 yaw=mat2(side,vec2(-side.y,side.x));
  float span=.86+seed.x*.3;
  vec3 p=position;
  // A light shear varies the line of the trunk while keeping its roots
  // fixed. The same warp is applied to branch ends and their twigs.
  p.xz=p.xz*span+position.y*position.y*(seed-.52)*.098;
  p.xz=yaw*p.xz;
  vN=vec3(normal.x,normal.y*span,normal.z);
  vN.xz=yaw*vN.xz;
  // Coherent gust plus flutter at the flexible tip of each spray.
  float breeze=.57*sin(uTime*1.54+angle)+.43*sin(.91*uTime+dot(tree.xz,vec2(.13,.08)));
  float wind=.0106*breeze*p.y*p.y;
  float flutter=style.y*(.024*sin(4.31*uTime+angle+style.z)+.009*breeze);
  p+=vec3(wind+flutter,flutter*.34,-wind*.52+flutter*.76)*(.72+1.88*uRain);
  vWorld=tree.xyz+p*height;
  vTint=vec3(style.w*(.87+.25*seed.x),seed.y,position.y*height);
  vUv=uv;
  vAtlas=vec2(kind,style.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
