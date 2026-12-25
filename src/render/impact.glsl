uniform float uTime,uLighting,uJetScale;
uniform vec3 uLight,uAmbient;
uniform sampler2D uFields;
varying vec2 vCoords;
varying vec3 vStrike;
varying float vCrown;
void main(){
  vec2 p=vCoords;
  float angle=vStrike.x;
  vec3 drift=texture2D(uFields,p*.097+vec2(angle*.103,-uTime*.188)).gar;
  float r=length(p);
  float alpha;
  if(vCrown>.5){
    float x=p.x+(drift.x-.5)*.337;
    float y=.5+.5*p.y;
    float height=.139+drift.g*drift.g*.906+.099*drift.b;
    float veil=(1.-smoothstep(.05,.978,abs(x)))*(1.-smoothstep(.12*height,height,y));
    alpha=veil*(.25+.596*drift.b);
  }else{
    r+=.179*(drift.r-.5);
    float crest=sin(r*42.17-12.45*uTime+angle+.672*drift.g);
    float ring=.12+.36*smoothstep(.696,.994,crest);
    alpha=(ring+.635*(1.-smoothstep(.041,.468,r)))*(.449+.689*drift.g)*(1.-smoothstep(.196,.916,r));
  }
  vec3 neon=.54+.427*cos(uTime*.58+vec3(.7,2.,4.5)+angle*.254);
  vec3 daylight=vec3(.849,.93,.987)*(.417+.21*uLight+.315*uAmbient);
  vec3 tint=mix(daylight,mix(vec3(1.,.756,.448),neon,step(.66,uJetScale)),uLighting);
  gl_FragColor=vec4(tint*mix(.9,1.14,drift.b),alpha*min(1.,.342+vStrike.y*.797)*vStrike.z);
}
