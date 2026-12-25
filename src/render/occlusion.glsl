// Approximate local ambient visibility in a single depth pass. Positive Z
// points away from the eye. This works with either projection convention.
varying vec2 vScreen;
uniform sampler2D uDepth;
uniform vec2 uClip,uPixel,uField;
uniform float uJitter,uDensity;
float linearDepth(vec2 uv){
  float z=texture2D(uDepth,uv).r;
  #ifndef USE_REVERSED_DEPTH_BUFFER
    z=z*2.-1.;
  #endif
  return abs(uClip.y/(z+uClip.x));
}
vec3 positionAt(vec2 uv){
  return vec3((uv-.5)*uField,1.)*linearDepth(uv);
}
void main(){
  vec2 uv=(floor(vScreen/uPixel)+.5)*uPixel;
  vec3 p=positionAt(uv);
  float enc=.055*log2(p.z+1.);
  vec2 code=vec2(floor(enc*255.)/255.,fract(enc*255.));
  if(p.z>1150.){
    gl_FragColor=vec4(0.,code,1.);
    return;
  }
  vec2 dx=vec2(uPixel.x,0.),dy=vec2(0.,uPixel.y);
  vec3 l=p-positionAt(uv-dx),r=positionAt(uv+dx)-p;
  vec3 d=p-positionAt(uv-dy),u=positionAt(uv+dy)-p;
  // One-sided differences keep a foreground normal from pointing to
  // the horizon when it shares a pixel edge with the sky.
  vec3 norm=cross(abs(d.z)<abs(u.z)?d:u,abs(l.z)<abs(r.z)?l:r);
  vec3 n=norm*inversesqrt(max(dot(norm,norm),1.e-18));
  float metersPerPixel=uPixel.y*uField.y*p.z;
  float range=min(39.,1.72+.069*p.z);
  float radius=clamp(range/metersPerPixel,3.3,61.);
  float fall=1./(range*range);
  float bias=.045*metersPerPixel+.00021;
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+uJitter;
  float phi=6.2831853*seed;
  vec2 dir=vec2(cos(phi),sin(phi));
  const mat2 turn=mat2(-.73736888,.67549029,-.67549029,-.73736888);
  float sum=0.;
  #ifdef QUICK_CONTACTS
    const int SAMPLES=8;
  #else
    const int SAMPLES=16;
  #endif
  for(int i=0;i<SAMPLES;i++){
    float q=(float(i)+.62)/float(SAMPLES);
    vec2 pixel=round(dir*(1.45+q*q*radius));
    vec3 v=positionAt(uv+pixel*uPixel)-p;
    float d2=dot(v,v);
    float horizon=max(0.,(dot(v,n)-bias)*inversesqrt(max(1.e-8,d2))-.085);
    float k=max(0.,1.-d2*fall);
    sum+=horizon*k*k;
    dir=turn*dir;
  }
  float ao=clamp(sum*(1./float(SAMPLES))*uDensity,0.,.54);
  ao*=1.-smoothstep(420.,1150.,p.z);
  gl_FragColor=vec4(ao,code,1.);
}

