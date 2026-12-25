// Restrained local contrast on the resolved image. Bright window outlines
// and narrow antennae receive a smaller gain than low contrast stonework.
varying vec2 vScreen;
uniform sampler2D uResolved;
uniform vec2 uOutputPixel;
uniform float uDusk;
void main(){
  vec2 p=vScreen;
  vec3 c=texture2D(uResolved,p).rgb;
  vec2 v=uOutputPixel*.963;
  vec3 low=texture2D(uResolved,p+v).rgb+texture2D(uResolved,p-v).rgb;
  low+=texture2D(uResolved,p+vec2(v.x,-v.y)).rgb+texture2D(uResolved,p+vec2(-v.x,v.y)).rgb;
  vec3 band=c-.25*low;
  c+=.465*band*inversesqrt(1.+band*band*64.);
  float luma=dot(c,vec3(.269,.668,.063));
  c=c*1.097-.042;
  c+=vec3(-.004,.012,.026)*(1.-smoothstep(.08,.46,luma));
  c+=vec3(.026,.01,-.01)*smoothstep(.48,.98,luma)*(.54+.46*uDusk);
  c*=1.-dot(p-.5,p-.5)*.213;
  gl_FragColor=vec4(c,1.);
}

