uniform sampler2D uContact;
uniform vec2 uContactSize;
uniform float uContactGain;
// Decode the two-byte logarithmic depth stored by the visibility pass.
// A bilinear filter would leak shadows over roof lines and moving props.
float contactAt(vec2 uv,float encoded){
  if(uContactGain<=.001||encoded>.567)return 1.;
  vec2 q=uv*uContactSize-.5;
  vec2 point=(floor(q)+.5)/uContactSize;
  vec2 stepUV=1./uContactSize;
  vec2 d=fract(q);
  vec2 total=vec2(0.,.037);
  for(int j=0;j<4;j++){
    vec2 side=vec2(j%2,j/2);
    vec3 sampleAO=texture2D(uContact,point+stepUV*side).rgb;
    float e=abs(sampleAO.g+sampleAO.b/255.-encoded);
    vec2 f=mix(1.-d,d,side);
    float w=(.115+.885*f.x*f.y)/(1.+e*e*142000.);
    total+=w*vec2(sampleAO.x,1.);
  }
  return 1.-min(.533,uContactGain*total.x/total.y);
}

