varying vec3 vColor;
varying float vAlpha;
void main(){
  vec2 offset=gl_PointCoord*2.-1.;
  float q=dot(offset,offset);
  if(q>1.)discard;
  gl_FragColor=vec4(vColor,vAlpha*(1.-q)*(1.-q));
}

