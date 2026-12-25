uniform float uBase;
uniform sampler2D uHistory;
uniform mat4 uPreviousPV;
uniform vec3 uDisplacement;
uniform float uAccumulation,uFrame;
varying vec3 vRay;
const float thickness=1140.;

bool intersectLayer(vec3 rd,out float start,out float end){
  float safeY=abs(rd.y)>.00001?rd.y:.00001;
  vec2 hit=(uBase+vec2(0.,thickness)-cameraPosition.y)/safeY;
  start=max(0.,min(hit.x,hit.y));
  end=min(max(hit.x,hit.y),29100.);
  return end>start;
}

// Reproject a point inside the layer. Rotation is exact. When closer,
// favour the near volume, where motion produces the strongest parallax.
float reproject(vec3 rd,float start,float end,out vec4 prior){
  float approxDepth=mix(start,end,start<1.?.122:.37);
  vec4 clip=uPreviousPV*vec4(rd*approxDepth+uDisplacement,0.);
  vec2 prev=clip.xy/max(.00001,clip.w)*.5+.5;
  if(clip.w<=0. || any(greaterThanEqual(abs(prev-.5),vec2(.499)))){
    prior=vec4(0.);
    return 0.;
  }
  prior=textureLod(uHistory,prev,0.);
  return uAccumulation;
}

vec2 lattice(){
  float quadrant=mod(uFrame,4.);
  return vec2(mod(quadrant,2.),floor(quadrant*.5))-.5;
}

bool scheduled(vec2 pixel){
  float index=mod(pixel.x-.5,2.)+mod(pixel.y-.5,2.)*2.;
  return index==mod(uFrame,4.);
}
