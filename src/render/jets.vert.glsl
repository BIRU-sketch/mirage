attribute vec4 jet,filament;
uniform float uTime,uRain,uPixelFocal,uJetScale;
varying vec4 vStream;
varying vec2 vFall;
void main(){
  // Different parts of a jet left the nozzle at different times. The
  // tangent includes the pressure derivative, so widening ribbons do
  // not flip at the apex of a slowly pulsing arc.
  float g=9.80665;
  float life=sqrt(jet.z*8./g);
  float t=filament.x*(uJetScale<.7?1.17:1.),age=t*life,launch=uTime-age;
  float phase=jet.w*3.+filament.z*2.094;
  vec2 clock=vec2(launch*1.34+phase,launch*.93+phase*.28);
  float pulse=.763+.21*sin(clock.x)+.117*cos(clock.y);
  float pressure=clamp(pulse,.25,1.)*(1.-uRain*.66);
  float derivative=(.2814*cos(clock.x)-.10881*sin(clock.y))*step(pulse,1.)*(1.-uRain*.66);
  float speed=sqrt(2.*g*jet.z);
  vec3 center=position;
  vec2 wind=vec2(.07,-.03);
  center.xz+=t*jet.xy+age*age*wind;
  float y=age*(speed*pressure-.5*g*age);
  center.y+=y;
  vec3 tangent=vec3(jet.x/life,speed*(pressure-age*derivative)-g*age,jet.y/life);
  tangent.xz+=2.*age*wind;
  vec3 axis=cross(cameraPosition-center,tangent);
  axis*=inversesqrt(max(.000001,dot(axis,axis)));
  float radius=(.034+.017*pressure+t*(.036+.103*t))*uJetScale;
  float dist=max(.1,length(cameraPosition-center));
  float px=radius*uPixelFocal/dist;
  float width=radius*max(1.,1.09/max(.012,px));
  gl_Position=projectionMatrix*viewMatrix*vec4(center+axis*width*filament.y,1.);
  vStream=vec4(filament.y,t,age*18.68-uTime*18.68+filament.w,uTime*.58+filament.z*2.094+jet.w*.5);
  float drop=uJetScale<.7?(filament.z==1.?.477:.51):0.;
  vFall=vec2(y+drop,min(1.,px)*(1.-smoothstep(390.,1090.,dist)));
}
