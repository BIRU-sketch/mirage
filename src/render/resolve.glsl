varying vec2 vScreen;
uniform sampler2D uScene,uDepth,uHistory;
uniform vec2 uPixel;
uniform mat4 uDelta;
uniform float uHistoryWeight;
uniform vec2 uClip;

// Reconstruct metric view depth from the projection matrix. This holds
// both for reversed, zero-to-one clip control and a regular depth buffer.
float distanceAt(float z){return abs(uClip.y/(z+uClip.x));}
float packDepth(float d){return .055*log2(max(.04,d)+1.);}

void main(){
  vec2 uv=vScreen;
  vec2 dx=vec2(uPixel.x,0.),dy=vec2(0.,uPixel.y);
  float depth=texture2D(uDepth,uv).r;
  #ifndef USE_REVERSED_DEPTH_BUFFER
    depth=depth*2.-1.;
  #endif
  vec4 pt=uDelta*vec4(uv*2.-1.,depth,1.);
  vec2 previous=.5+.5*pt.xy/pt.w;
  vec4 past=texture2D(uHistory,previous);
  vec4 source=texture2D(uScene,uv);
  vec3 c=source.rgb;
  vec3 a=texture2D(uScene,uv-dx).rgb;
  vec3 b=texture2D(uScene,uv+dx).rgb;
  vec3 l=texture2D(uScene,uv-dy).rgb;
  vec3 r=texture2D(uScene,uv+dy).rgb;
  vec3 lo=min(c,min(min(a,b),min(l,r))),hi=max(c,max(max(a,b),max(l,r)));
  vec3 mean=(c*2.+a+b+l+r)/6.;
  float metric=packDepth(distanceAt(depth));
  float ao=contactAt(uv,metric);
  c*=ao;mean*=ao;
  vec3 history=clamp(past.rgb,lo*ao-.039,hi*ao+.039);
  float delta=length(c-history);
  float distanceError=abs(past.a-packDepth(distanceAt(pt.z/pt.w)));
  float weight=uHistoryWeight*(1.-.89*smoothstep(.009,.049,distanceError));
  weight*=1.-.66*smoothstep(.17,.62,delta);
  weight*=.24+.76*source.a;
  if(any(greaterThan(abs(previous-.5),vec2(.5)))||pt.w<=0.)weight=0.;
  // The five-tap variance bound rejects newly exposed surfaces and helps
  // moving agents leave little history at their old positions.
  vec3 variance=max(.025+(hi-lo)*.545,abs(c-mean));
  history=clamp(history,mean-variance,mean+variance);
  vec3 result=mix(c,history,weight);
  gl_FragColor=vec4(result,source.a<.45?0.:metric);
}
