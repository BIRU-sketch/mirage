// Read last frame's *raw* colour and depth, including traffic and
// pedestrians. March in metres, projecting one ray through the previous
// jittered camera. The cubemap still covers hidden or offscreen objects.
uniform highp sampler2D uRoadDepth;
uniform sampler2D uRoadFrame;
uniform mat4 uRoadMatrix;
uniform vec4 uRoadLens;
uniform float uPuddle;

float roadDepth(vec2 p){
  float z=textureLod(uRoadDepth,p,0.).x;
  #ifndef USE_REVERSED_DEPTH_BUFFER
    z=2.*z-1.;
  #endif
  return abs(uRoadLens.z/(z+uRoadLens.y));
}
vec3 unmapDisplay(vec3 c){
  vec3 y=pow(clamp(c,0.,.98),vec3(2.2));
  vec3 a=1.93-1.91*y,b=.13-.68*y;
  return (sqrt(b*b+.76*a*y)-b)/max(2.*a,.001);
}
vec4 groundBounce(vec3 p,vec3 n,vec3 ray,float d,float crisp){
  float rate=uRoadLens.x;
  if(rate<.01||ray.y<.043||n.y<.82||d>51.)return vec4(0.);
  vec4 a=uRoadMatrix*vec4(p+n*(.028+d*.0012),1.);
  vec4 b=uRoadMatrix*vec4(ray,0.);
  if(a.w<=.05||b.w<.019)return vec4(0.);
  float t=.149+.011*d,prev=.041;
  float coarse=step(rate,.67);
  float slope=mix(1.496,1.951,coarse);
  int steps=rate<.68?6:10;
  for(int i=0;i<steps;i++){
    vec4 q=a+b*t;
    vec2 sampleAt=.5+.5*q.xy/q.w;
    if(any(greaterThan(abs(sampleAt-.5),vec2(.49))))break;
    float gap=q.w-roadDepth(sampleAt);
    if(gap>0.){
      // A hit needs to cross a real surface, rather than the silhouette
      // of an unrelated foreground object in the depth buffer.
      if(gap>1.28+.64*(t-prev)+.087*d)break;
      float lo=prev,hi=t;
      for(int j=0;j<(rate<.68?2:3);j++){
        float mid=(lo+hi)*.5;
        vec4 clip=a+b*mid;
        vec2 uv=.5+.5*clip.xy/clip.w;
        float diff=clip.w-roadDepth(uv);
        if(diff>0.){
          hi=mid;sampleAt=uv;gap=diff;
        }else lo=mid;
      }
      float confidence=1.-smoothstep(.082+.011*d,.423+.051*d+(.079+.053*coarse)*hi,gap);
      float border=max(abs(sampleAt.x-.5),abs(sampleAt.y-.5));
      float rise=hi*ray.y;
      confidence*=(1.-smoothstep(.376,.492,border))*(1.-smoothstep(27.,51.,d));
      confidence*=smoothstep(.049,.171,rise)*smoothstep(.043,.217,ray.y);
      confidence*=1.-smoothstep(13.,32.,hi);
      vec2 smear=vec2(.287,1.)*uRoadLens.w*(.763+min(hi,12.)*(.88-.76*crisp));
      vec3 code=textureLod(uRoadFrame,sampleAt,0.).rgb;
      vec3 line=textureLod(uRoadFrame,sampleAt+smear,0.).rgb+textureLod(uRoadFrame,sampleAt-smear,0.).rgb;
      vec3 col=unmapDisplay(mix(code,line*.5,.54-.22*crisp));
      return vec4(col,confidence*min(1.,rate*1.73));
    }
    prev=t;
    t=t*slope+.236;
  }
  return vec4(0.);
}

// Standing water fills shallow depressions. The rest of each slab
// keeps a softer, wider reflection from the overcast sky.
vec3 shine(vec3 p,vec3 normal,vec3 eye,float d,float pool,float weight,vec3 hint){
  if(weight<.044)return hint;
  vec3 ray=reflect(eye,normal);
  vec4 sampleRGB=groundBounce(p,normal,ray,d,pool);
  vec3 environment=hint;
  if(weight>.079&&sampleRGB.a<.963){
    float lod=mix(3.33,.631,pool);
    environment=districtLobe(p,ray,normal,d*1.67,hint,lod);
  }
  return mix(environment,sampleRGB.rgb,sampleRGB.a);
}
