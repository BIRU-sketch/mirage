varying vec3 vWorld,vNormal;
flat varying vec4 vStyle;
uniform vec4 uRoomSource[8];
uniform float uDay;

// The light behind the glass comes from the scene, so the visible
// exhibit and its parallax are real. Only reflection is approximated.
void main(){
  vec3 rd=normalize(vWorld-cameraPosition);
  vec3 n=normalize(vNormal);
  vec3 r=reflect(rd,n);
  float f=pow(1.-abs(dot(rd,n)),4.);
  vec3 spec=vec3(.31,.426,.466)*(.485+uDay*.406);
  float alpha=.082+.387*f;
  for(int j=0;j<8;j++){
    vec4 src=uRoomSource[j];
    if(src.w==0.)break;
    vec3 delta=src.xyz-vWorld;
    vec3 light=normalize(delta);
    float hit=max(0.,dot(r,light));
    vec3 hue=src.w<0.?vec3(.761,.894,.967)*uDay:vec3(1.,.907,.771);
    float flare=(.12*pow(hit,49.)+1.35*pow(hit,409.))/(1.+.029*dot(delta,delta));
    spec+=hue*flare;
    alpha+=flare*.411;
  }
  float edge=pow(max(0.,r.y),5.);
  spec+=vec3(.35,.325,.27)*edge;
  gl_FragColor=vec4(spec,min(.78,alpha*vStyle.w));
}
