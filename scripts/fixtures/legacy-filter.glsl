// Reconstruct on the presentation grid. All motion vectors use the
// unjittered cameras. A source texel is a sample at its centre plus phase,
// so its contribution depends on the distance to this output pixel.
varying vec2 vScreen;
uniform sampler2D uScene,uDepth,uHistory;
uniform vec2 uPixel,uSourceSize,uPhase;
uniform mat4 uDelta;
uniform float uHistoryWeight;
uniform vec2 uClip;
float packedZ(float z){return .055*log2(1.+abs(uClip.y/(z+uClip.x)));}
void main(){
  vec2 xy=vScreen*uSourceSize-uPhase;
  vec2 nearest=(floor(xy)+.5)*uPixel;
  vec2 shift=fract(xy)-.5;
  vec2 dx=vec2(uPixel.x,0.),dy=vec2(0.,uPixel.y);
  vec4 source=texture2D(uScene,nearest);
  vec3 c=source.rgb;
  vec3 l=texture2D(uScene,nearest-dx).rgb;
  vec3 r=texture2D(uScene,nearest+dx).rgb;
  vec3 t=texture2D(uScene,nearest+dy).rgb;
  vec3 b=texture2D(uScene,nearest-dy).rgb;
  vec3 low=min(c,min(min(l,r),min(t,b)));
  vec3 high=max(c,max(max(l,r),max(t,b)));
  float depth=texture2D(uDepth,nearest).r;
  #ifndef USE_REVERSED_DEPTH_BUFFER
    depth=depth*2.-1.;
  #endif
  float metric=packedZ(depth);
  vec4 clip=uDelta*vec4(vScreen*2.-1.,depth,1.);
  vec2 previous=.5+.5*clip.xy/clip.w;
  vec4 past=texture2D(uHistory,previous);
  float separation=abs(past.a-packedZ(clip.z/clip.w));
  float motion=length((previous-vScreen)*uSourceSize);
  float moving=smoothstep(.04,.91,motion);
  float ao=contactAt(nearest,metric);
  // Approximate an edge-clamped interpolation when history is unavailable.
  vec3 smoothColor=texture2D(uScene,xy*uPixel).rgb;
  vec3 history=clamp(past.rgb,low*ao-.043,high*ao+.043);
  float departure=length(smoothColor*ao-history);
  float rejection=max(smoothstep(.018,.078,separation)*(.48+.52*moving),
      smoothstep(.229,.639,departure)*(.42+.51*moving));
  float kernel=exp2(-dot(shift,shift)*7.5);
  float weight=min(uHistoryWeight,1.-mix(.061,.277,kernel));
  weight*=1.-.972*rejection;
  float reactive=max(1.-source.a,1.-smoothstep(.001,.019,past.a));
  weight*=1.-.87*reactive;
  if(any(greaterThan(abs(previous-.5),vec2(.5)))||clip.w<=0.)weight=0.;
  vec3 sampleColor=mix(smoothColor,c,min(1.,weight*1.13)*(.77+.23*kernel));
  gl_FragColor=vec4(mix(sampleColor*ao,history,weight),source.a<.45?0.:metric);
}

