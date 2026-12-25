attribute vec4 pebble;
varying vec3 vWorld,vNormal;
varying vec3 vSurface;
void main(){
  float k=fract(.217*pebble.x+.158*pebble.z);
  float a=6.2831853*k;
  mat2 yaw=mat2(cos(a),sin(a),-sin(a),cos(a));
  float d=length(pebble.xyz-cameraPosition);
  float reach=min(173.,19.+pebble.w*341.);
  float fade=1.-smoothstep(.61*reach,reach,d);
  if(fade<=.02){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec3 shape=vec3(.83+.53*k,.513+.55*fract(19.76*k),.88-.372*fract(13.38*k));
  vec3 q=position;
  q.x+=.19*position.y;
  q.y+=.217*sin(3.58*q.z+6.7*q.x+k*5.71);
  q*=shape*pebble.w;
  q.xz=yaw*q.xz;
  q.y-=pebble.w*1.28*(1.-fade);
  vWorld=pebble.xyz+q;
  vNormal=normalize(normal/shape);
  vNormal.xz=yaw*vNormal.xz;
  vSurface=vec3(k,q.y/pebble.w,pebble.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
