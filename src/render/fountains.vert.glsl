attribute vec4 jet,spray;
uniform float uTime,uDay,uLighting,uRain,uPixelFocal,uJetScale;
uniform vec3 uLight,uAmbient;
varying vec3 vColor;
varying float vAlpha;
void main(){
  // Start each particle at the instantaneous nozzle pressure for its
  // departure. Launched droplets retain their speed as pressure changes.
  float g=9.80665;
  float life=sqrt(jet.z*8./g);
  float t=fract(spray.x+uTime/life)*(uJetScale<.7?1.17:1.);
  float age=t*life;
  float launch=uTime-age;
  float phase=jet.w*3.+spray.w*2.094;
  float sequence=.763+.21*sin(launch*1.34+phase)+.117*cos(launch*.93+phase*.28);
  float pressure=clamp(sequence,.25,1.)*(1.-uRain*.66);
  vec3 p=position;
  p.xz+=t*jet.xy+age*age*(spray.yz*.19+vec2(.07,-.03));
  p.y+=age*(sqrt(2.*g*jet.z)*pressure-.5*g*age);
  vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_Position=clip;
  float radius=.028+.078*t+.127*t*t;
  float diameter=radius*uJetScale*uPixelFocal/max(1.,clip.w);
  gl_PointSize=clamp(diameter,1.,19.);
  if(p.y<position.y-(uJetScale<.7?.49:.023)||clip.w>1580.)gl_Position=vec4(2.,2.,2.,1.);
  float colorPhase=uTime*.58+spray.w*2.094+.5*jet.w;
  vec3 light=.5+.48*cos(colorPhase+vec3(.7,2.,4.5));
  vColor=mix(vec3(.83,.92,.96)*(.46+uLight*.26+uAmbient*.39),mix(vec3(1.07,.79,.482),.16+light*1.25,smoothstep(.41,1.,uJetScale)),uLighting);
  vAlpha=clamp(diameter,.04,1.)*(.484-.289*t+spray.y*.23)*(1.-smoothstep(800.,1560.,clip.w));
}

