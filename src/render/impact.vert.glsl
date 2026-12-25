attribute vec4 jet,foam;
uniform float uTime,uRain,uJetScale;
varying vec2 vCoords;
varying vec3 vStrike;
varying float vCrown;
void main(){
  const float g=9.80665;
  float life=sqrt(8.*jet.z/g);
  float phase=jet.w*3.+foam.z*2.094;
  float drop=uJetScale<.7?(foam.z==1.?.477:.51):0.;
  // Find a landing from the actual time of emission, accounting for the
  // height of the garden nozzle above the lower receiving basin.
  float lo=.015,hi=1.17;
  for(int i=0;i<8;i++){
    float t=.5*(lo+hi);
    float launch=uTime-life*t;
    float power=clamp(.763+.21*sin(launch*1.34+phase)+.117*cos(launch*.93+phase*.28),.25,1.)*(1.-uRain*.66);
    float y=drop+4.*jet.z*t*(power-t);
    if(y>0.)lo=t;else hi=t;
  }
  float age=life*lo;
  vec3 p=position-vec3(0.,drop-.026,0.);
  p.xz+=lo*jet.xy+age*age*vec2(.07,-.03);
  float gain=(.347+lo*.373+jet.z*.009)*uJetScale;
  float dist=length(p-cameraPosition);
  vCrown=foam.w;
  vCoords=foam.xy;
  if(foam.w>.5){
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    p+=right*foam.x*gain;
    p.y+=(foam.y+1.)*gain*.45;
  }else p.xz+=foam.xy*gain*2.34;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  vStrike=vec3(phase,lo,1.-smoothstep(114.,273.,dist));
  if(dist>279.)gl_Position=vec4(2.,2.,2.,1.);
}
