// Running average of rotated sample positions. Each exposure uses fresh
// depth and ambient occlusion. No previous frame or motion colour enters.
varying vec2 vScreen;
uniform sampler2D uScene,uDepth;
uniform float uWeight;
uniform vec2 uClip;
void main(){
  vec3 colour=texture2D(uScene,vScreen).rgb;
  if(uContactGain>.001){
    float z=texture2D(uDepth,vScreen).r;
    #ifndef USE_REVERSED_DEPTH_BUFFER
      z=z*2.-1.;
    #endif
    float metric=.055*log2(1.+abs(uClip.y/(z+uClip.x)));
    colour*=contactAt(vScreen,metric);
  }
  gl_FragColor=vec4(colour,uWeight);
}
