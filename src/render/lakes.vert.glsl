varying vec3 vWorld;
varying float vMean;
uniform vec4 uPatchCenter,uRegion;
uniform sampler2D uEdge;
uniform float uTime,uCloud,uRain,uLocalGrid;
void main(){
  vWorld=position;
  if(uLocalGrid>.5)vWorld+=uPatchCenter.xyz;
  vMean=vWorld.y;
  if(uLocalGrid>.5){
    float distanceWet=(textureLod(uEdge,(vWorld.xz-uRegion.xy)*uRegion.zw,0.).r*255.-128.)*.5;
    vec2 delta=abs(cameraPosition.xz-vWorld.xz);
    float fade=(1.-smoothstep(29.,46.,max(delta.x,delta.y)))*(1.-smoothstep(32.,61.,cameraPosition.y-vMean));
    float amplitude=(.467+.201*uCloud+.356*uRain)*smoothstep(-.37,7.1,distanceWet);
    vWorld.y+=swellAt(vWorld.xz,uTime,amplitude).z*fade;
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  // At long range the wet surface takes priority over the interpolated
  // clipmap edge. Bias only depth, never the skyline.
  float fade=smoothstep(1210.,4850.,length(vWorld.xz-cameraPosition.xz));
  vec4 dz=projectionMatrix*vec4(0.,0.,fade*16.,0.);
  if(gl_Position.w>20.)gl_Position.z=(gl_Position.z+dz.z)*gl_Position.w/(gl_Position.w+dz.w);
}
