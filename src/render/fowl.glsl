varying vec3 vWorld,vNormal,vTint;
varying vec2 vUv;
void main(){
  vec3 ray=vWorld-cameraPosition;
  float d=length(ray);
  ray/=d;
  vec3 n=normalize(vNormal);
  vec3 tone=vTint;
  if(d<19.){
    vec3 textureDetail=texture2D(uFields,vUv*vec2(.631,.304)).bga;
    vec2 pattern=vUv*vec2(19.,15.)+textureDetail.yz*.26;
    float u=fract(pattern.x+floor(pattern.y)*.5)-.5;
    float seam=smoothstep(.71,.96,fract(pattern.y+u*u*1.7));
    float shade=.943+.155*textureDetail.y+.183*(textureDetail.x-.48)-.098*seam;
    tone*=mix(shade,1.,smoothstep(3.4,14.,d));
  }
  float shadow=cloudLight(vWorld)*castLight(vWorld,n);
  float sheen=pow(sat(dot(uSun,reflect(ray,n))),29.);
  vec3 c=illuminate(tone,n,.648+.22*n.y,shadow)+uLight*sheen*.044*shadow;
  gl_FragColor=display(haze(c,ray,d,vWorld.y));
}
