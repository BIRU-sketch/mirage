// A single, directional five-tap filter for the adaptive fallback.
// Preserve thin dark lines by blending only across strong edges.
varying vec2 vScreen;
uniform sampler2D uScene;
uniform sampler2D uDepth;
uniform vec2 uClip;
uniform vec2 uPixel;
uniform float uDusk;
float edgeLum(vec3 rgb){return dot(rgb,vec3(.269,.668,.063));}
void main(){
  vec2 p=vScreen;
  vec2 x=vec2(uPixel.x,0.),y=vec2(0.,uPixel.y);
  vec3 c=texture2D(uScene,p).rgb;
  vec3 l=texture2D(uScene,p-.833*x).rgb,r=texture2D(uScene,p+.833*x).rgb;
  vec3 t=texture2D(uScene,p+.833*y).rgb,b=texture2D(uScene,p-.833*y).rgb;
  vec2 grad=abs(vec2(edgeLum(r-l),edgeLum(t-b)));
  vec3 blur=mix(l+r,t+b,smoothstep(-.055,.055,grad.x-grad.y))*.5;
  float edge=smoothstep(.061,.296,max(grad.x,grad.y));
  c=mix(c,blur,edge*.56);
  if(uContactGain>.001){
    float z=texture2D(uDepth,p).r;
    #ifndef USE_REVERSED_DEPTH_BUFFER
      z=z*2.-1.;
    #endif
    float d=abs(uClip.y/(z+uClip.x));
    c*=contactAt(p,.055*log2(d+1.));
  }
  float luma=edgeLum(c);
  c=c*1.097-.042;
  c+=vec3(-.004,.012,.026)*(1.-smoothstep(.08,.46,luma));
  c+=vec3(.026,.01,-.01)*smoothstep(.48,.98,luma)*(.54+.46*uDusk);
  c*=1.-dot(p-.5,p-.5)*.213;
  gl_FragColor=vec4(c,1.);
}
