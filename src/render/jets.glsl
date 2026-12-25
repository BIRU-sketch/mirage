uniform vec3 uLight,uAmbient;
uniform float uLighting,uJetScale;
varying vec4 vStream;
varying vec2 vFall;
void main(){
  if(vFall.x<-.006)discard;
  float spark=sin(vStream.z*1.72)*sin(vStream.z*.331+vStream.x*3.52);
  float edge=abs(vStream.x+.12*spark);
  float core=1.-smoothstep(.131,.981,edge);
  float fall=1.-smoothstep(.19,1.18,vStream.y);
  vec3 light=.5+.45*cos(vStream.w+vec3(.7,2.,4.5));
  vec3 day=vec3(.86,.92,.963)*(.36+.287*uLight+.411*uAmbient);
  vec3 colour=mix(day,mix(vec3(.964,.693,.414),.133+light*.974,smoothstep(.41,1.,uJetScale)),uLighting);
  float ribbon=.247+.569*fall;
  gl_FragColor=vec4(colour*(.913+.174*spark+.228*core),vFall.y*core*ribbon*(.89+spark*.232));
}
