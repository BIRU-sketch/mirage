uniform sampler2D uCloudLayer;
uniform vec2 uFilm;
uniform float uAloft;
varying vec3 vFlux;
void main(){
  vec2 r=gl_PointCoord*2.-1.;
  float cloud=texture2D(uCloudLayer,gl_FragCoord.xy/uFilm).a*(1.-uAloft);
  gl_FragColor=vec4(vFlux*exp(-dot(r,r)*2.48)*(1.-cloud),1.);
}

