// Reconstruct on the presentation grid. All motion vectors use the
// unjittered cameras. A source texel is a sample at its centre plus phase,
// so its contribution depends on the distance to this output pixel.
varying vec2 vScreen;
uniform sampler2D uScene,uDepth,uHistory;
uniform vec2 uPixel,uSourceSize,uPhase;
uniform mat4 uDelta;
uniform float uHistoryWeight,uHover;
uniform vec2 uClip;
float packedZ(float z){return .055*log2(1.+abs(uClip.y/(z+uClip.x)));}
uniform vec2 uOutputPixel;
// Five bilinear samples of the separable Catmull-Rom reconstruction.
// Exclude the very small diagonal terms and normalize the remaining sum.
vec4 reproject(vec2 p){
  vec2 local=p/uOutputPixel-.5;
  vec2 f=fract(local);
  vec2 a=-.5*f*(f-1.)*(f-1.),d=.5*f*f*(f-1.);
  vec2 b=1.+f*f*(1.5*f-2.5),c=1.-a-b-d;
  vec2 pair=b+c;
  vec2 pos=(floor(local)+.5)*uOutputPixel;
  vec2 mid=pos+(c/pair)*uOutputPixel;
  vec2 lo=pos-uOutputPixel,hi=pos+2.*uOutputPixel;
  vec4 past=texture2D(uHistory,mid);
  vec3 lr=texture2D(uHistory,vec2(lo.x,mid.y)).rgb*a.x+
          texture2D(uHistory,vec2(hi.x,mid.y)).rgb*d.x;
  vec3 tb=texture2D(uHistory,vec2(mid.x,lo.y)).rgb*a.y+
          texture2D(uHistory,vec2(mid.x,hi.y)).rgb*d.y;
  vec3 col=(past.rgb*pair.x*pair.y+lr*pair.y+tb*pair.x)/(pair.x+pair.y-pair.x*pair.y);
  return vec4(col,past.a);
}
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
  float kernel=exp2(-dot(shift,shift)*16.41);
  float code=floor(source.a*255.+.5);
  float actor=(1.-step(249.,code))*step(.5,abs(code-112.));
  float ao=contactAt(nearest,metric);
  // A held camera needs no subpixel history interpolation on the
  // background. Still discard what a moving object just uncovered.
  if(uHover>.5&&actor<.5){
    vec4 prior=texture2D(uHistory,vScreen);
    float slack=mix(.212,.019,smoothstep(.569,.84,metric));
    vec3 history=clamp(prior.rgb,low*ao-slack,high*ao+slack);
    float weight=min(.997-.179*kernel,uHistoryWeight*1.056);
    weight*=1.-step(.673,prior.a);
    float smoothWeight=.056*(1.-kernel)*(1.-step(.673,prior.a));
    vec3 sampleNow=mix(c,texture2D(uScene,xy*uPixel).rgb,smoothWeight);
    gl_FragColor=vec4(mix(sampleNow*ao,history,weight),.66*metric);
    return;
  }
  vec4 clip=uDelta*vec4(vScreen*2.-1.,depth,1.);
  vec2 previous=.5+.5*clip.xy/clip.w;
  // Rotation can move the image rapidly without revealing new layers.
  // Estimate only the part of screen motion due to translation by
  // differentiating the homogeneous reprojection with respect to depth.
  vec2 travel=uDelta[2].xy-uDelta[2].w*(clip.xy/clip.w);
  float parallax=length(uSourceSize*travel)*abs(.5*(depth+uClip.x)/clip.w);
  // A moving actor has a small correction relative to the camera-only
  // reprojection. A spare byte carries two signed, non-linear components.
  float unknown=step(225.,code)*actor;
  vec2 symbol=(vec2(mod(code,15.),floor(code/15.))-7.)*(actor-unknown);
  vec2 delta=symbol*abs(symbol)*.0003*vec2(uOutputPixel.x/uOutputPixel.y,1.);
  previous+=delta;
  float speed=length(uSourceSize*delta);
  vec4 past=reproject(previous);
  float was=step(.673,past.a);
  past.a=mix(past.a/.66,(past.a-.684)/.31,was);
  float edge=packedZ(clip.z/clip.w)-past.a;
  float separation=abs(edge);
  float reach=parallax*exp2(max(0.,edge)*18.18);
  float slide=smoothstep(.107,2.504,reach);
  float change=abs(was-actor);
  float uncovered=smoothstep(.1,.884,reach)*smoothstep(.016,.063,edge);
  float motion=length((previous-vScreen)*uSourceSize);
  float moving=smoothstep(.013,.58,motion);
  // Approximate an edge-clamped interpolation when history is unavailable.
  vec4 filtered=texture2D(uScene,xy*uPixel);
  vec3 smoothColor=filtered.rgb;
  float slack=mix(mix(.212,.067,moving),.034,slide);
  slack=mix(slack,.019,max(change,smoothstep(.569,.84,metric)));
  vec3 history=clamp(past.rgb,low*ao-slack,high*ao+slack);
  float departure=length(smoothColor*ao-history);
  float rejection=max(smoothstep(.018,.078,separation)*mix(.014+.441*moving,.996,slide),
      smoothstep(.229,.639,departure)*mix(.026+.704*moving,.975,slide));
  float current=mix(.003+.179*kernel,.058+.193*kernel,moving);
  current=mix(current,.081+.249*kernel,slide);
  float weight=min(1.-current,uHistoryWeight*1.056);
  weight*=1.-max(.971*rejection,uncovered);
  // A moving silhouette just revealed the surface behind it.
  float released=(1.-actor)*was;
  weight*=1.-released;
  float invalid=max(unknown,change);
  float travelMask=smoothstep(.24,6.28,speed);
  float relativeSpeed=max(slide,smoothstep(.06,1.2,speed));
  float response=actor*(.161+.369*travelMask);
  weight*=1.-max(response,invalid*mix(.36,.947,relativeSpeed));
  weight*=1.-actor*.831*smoothstep(.011,.062,separation)*relativeSpeed;
  if(any(greaterThan(abs(previous-.5),vec2(.5)))||clip.w<=0.)weight=0.;
  vec3 sampleColor=mix(smoothColor,c,min(1.,weight*1.13)*(mix(.941,.771,moving)+.059*kernel));
  float tag=actor;
  #ifdef ON_FOOT
    // The nearest texel can be street while the filtered colour still
    // contains part of a cuff or heel. Keep that fraction out of the
    // street's long-lived history. Reuse the existing bilinear fetch.
    float covered=1.-step(.997,filtered.a);
    tag=max(tag,covered);
    weight*=1.-covered*(1.-actor);
    sampleColor=mix(sampleColor,smoothColor,.69*tag);
    vec3 mid=.5*(low+high);
    sampleColor=mix(sampleColor,clamp((sampleColor-mid)*1.16+mid,low,high),covered);
  #else
    sampleColor=mix(sampleColor,c,released);
  #endif
  gl_FragColor=vec4(mix(sampleColor*ao,history,weight),mix(.66*metric,.684+.31*metric,tag));
}
