varying vec3 vWorld;
varying float vMean;
uniform vec4 uPatchCenter;
uniform float uLocalGrid;
uniform sampler2D uEdge,uStones,uLakeCanvas,uCloudLayer;
uniform vec2 uLakeCurrent,uViewScale;
uniform mat4 uLakeVP;
uniform vec4 uRegion;
uniform vec3 uSuspension,uAlluvium;
uniform vec3 uMoon;
uniform vec4 uCelestial;
uniform vec4 uWake[8],uRippleArea;
uniform int uWakeCount;

vec3 reflectionSky(vec3 ray,float d){
  vec3 c=sky(ray);
  float up=max(.042,ray.y);
  vec2 where=weatherUV(vWorld.xz+ray.xz*((uCloudShadow.w-vWorld.y)/up));
  vec3 shape=textureLod(uFields,where,2.3).rag;
  float thick=shape.r+.172*(shape.g-.5)+uCloud*.792;
  float a=smoothstep(.964,1.215,thick);
  vec3 mist=mix(uHorizon,uAmbient*.497,.59*a);
  mist+=uLight*(.231+.205*shape.b)*(1.-.87*uHumidity);
  c=mix(c,mist,a*smoothstep(.02,.145,up));
  // Reuse the exact ray-marched cloud when the reflected sky is within
  // the real camera. Fall back to the same broad weather elsewhere.
  vec3 eyeRay=mat3(viewMatrix)*ray;
  vec2 uv=eyeRay.xy*uViewScale/max(.001,-eyeRay.z)+.5;
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  float inside=(1.-smoothstep(.416,.492,edge))*step(.01,-eyeRay.z);
  vec4 cover=textureLod(uCloudLayer,uv,0.);
  c=mix(c,c*(1.-cover.a)+cover.rgb*cover.rgb*1.02/max(.114,cover.a),inside);
  return c;
}

vec3 shoreline(vec3 rd,vec3 r,float d,vec3 fallback){
  if(uLakeCurrent.y==0.||abs(vMean-uLakeCurrent.x)>.01)return fallback;
  vec3 flatRay=rd*vec3(1.,-1.,1.);
  vec4 hit=uLakeVP*vec4(vWorld+(r-flatRay)*d*.715,1.);
  vec2 uv=.5+.5*hit.xy/max(.0001,hit.w);
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  float f=(1.-smoothstep(.445,.496,edge))*step(.04,hit.w);
  vec4 land=textureLod(uLakeCanvas,uv,0.);
  vec3 reflection=land.rgb/(.759*max(.13,land.a));
  float coverage=smoothstep(.045,.88,land.a);
  return mix(fallback,reflection*reflection,coverage*f);
}

void main(){
  vec2 p=vWorld.xz;
  vec2 local=abs(p-uPatchCenter.xz);
  if(uLocalGrid<.5&&abs(vMean-uPatchCenter.y)<.02&&max(local.x,local.y)<uPatchCenter.w-.16)discard;
  vec2 st=(p-uRegion.xy)*uRegion.zw;
  float distanceWet=(texture2D(uEdge,st).r*255.-128.)*.5;
  if(distanceWet< -4.2)discard;
  vec3 offset=vWorld-cameraPosition;
  float d=length(offset);
  vec3 view=offset/d;
  vec4 swell=texture2D(uFields,p*.014+vec2(.0045,.0028)*uTime);
  vec4 wind=texture2D(uFields,mat2(.081,.056,-.046,.114)*p-vec2(.032,.017)*uTime);
  vec4 skin=texture2D(uFields,mat2(.211,-.075,.18,.29)*p+vec2(.054,.024)*uTime);
  float shoreShape=sin(.079*p.x+.021*p.y)+.6*sin(.19*p.y-.017*p.x)+.36*sin(.312*p.x+.441*p.y);
  float green=smoothstep(-.37,1.47,shoreShape);
  float openBank=smoothstep(.24,.81,swell.a-.13*shoreShape);
  float bank=distanceWet+1.065*(swell.g-.483)+.496*(wind.r-.5);
  float band=(.35+3.49*openBank)*mix(1.,.28,smoothstep(414.,1950.,d));
  if(distanceWet<-(band+.29*(skin.a-.5)))discard;
  float wash=sin(3.072*bank+uTime*3.38+.91*swell.x);
  float swash=.127+.122*uRain+.128*openBank;
  float wetEdge=bank+swash*wash;
  float shadow=cloudLight(vWorld)*castLight(vWorld,vec3(0.,1.,0.));
  float shallow=1.-smoothstep(-.4,8.6,wetEdge);
  vec3 stone=texture2D(uStones,p*.239+.028*wind.rg).rgb;
  vec3 mud=stone*uAlluvium*(.689+.338*swell.y+.166*skin.g);
  mud*=.812-.169*smoothstep(-2.1,.3,bank)-.19*uWet;
  mud=mix(mud,vec3(.141,.164,.082),green*(.53+.47*skin.r));
  vec3 strand=illuminate(mud,vec3(0.,1.,0.),.686,shadow);
  if(wetEdge<0.){
    gl_FragColor=display(haze(strand,view,d,vWorld.y));
    return;
  }
  // Two shallow swells, shorter capillary waves and rain ripples.
  // Resolve sharp glints nearby and widen the lobe towards the horizon.
  float calm=1.-smoothstep(32.,295.,d);
  float gust=(.383+.39*swell.y+.46*uRain+.218*uCloud)*(.72+.28*wind.a);
  vec2 slope=.085*(swell.ga-.49)+(.11+.067*calm)*(wind.ag-.49);
  slope+=(.22+.218*uRain)*(skin.rg-.49)*calm;
  slope*=gust*(1.-.47*shallow)*(1.-.715*smoothstep(230.,1650.,d));
  vec3 crest=swellAt(p,uTime,(.467+.201*uCloud+.356*uRain)*(.49+.51*smoothstep(-.37,7.1,distanceWet)));
  slope-=crest.xy*(1.-smoothstep(61.,296.,d));
  vec3 spray=disturbance(vWorld,d,uRain);
  slope+=spray.xy;
  // A displacement wake changes the optical normal. Its bright and
  // dark arcs reflect the same light as the rest of the reservoir.
  float occluded=0.;
  if(uWakeCount>0&&d<46.&&all(greaterThan(p,uRippleArea.xy))&&all(lessThan(p,uRippleArea.zw))){
    float range=1.-smoothstep(19.,46.,d);
    for(int i=0;i<8;i++){
      if(i>=uWakeCount)break;
      vec4 bird=uWake[i];
      vec2 dx=p-bird.xy;
      vec2 axis=bird.wz;
      vec2 across=vec2(axis.y,-axis.x);
      vec2 q=vec2(dot(dx,across),-dot(dx,axis));
      float bow=length(q*vec2(1.,.658));
      occluded=max(occluded,range*(1.-smoothstep(.055,.246,bow)));
      float trail=smoothstep(.02,.219,q.y)*(1.-smoothstep(.38,2.4,q.y));
      float gap=abs(q.x)-(.163+.369*q.y);
      float wash=trail*(1.-smoothstep(.033,.277,abs(gap)));
      float bend=.172*(skin.a-.5)+.063*sin(q.y*13.11-uTime*3.);
      float wave=sin((gap+bend)*37.39+uTime*4.57);
      vec2 stir=wash*.095*wave*(across*sign(q.x)+.382*axis);
      stir+=.074*sin(43.*bow-uTime*5.)*(1.-smoothstep(.16,.34,bow))*dx/max(.015,bow);
      slope+=range*stir;
    }
  }
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 r=reflect(view,n);
  float fresnel=waterFresnel(view,n,.17+.24*uRain);
  vec3 skyLight=shoreline(view,r,d,reflectionSky(r,d));
  vec3 drift=texture2D(uFields,p*.00121+vec2(.00016,.00003)*uTime).rga;
  vec3 body=uSuspension*(.772+.254*swell.a+.132*wind.a+.315*(drift.b-.51));
  body*=vec3(.876+.253*drift.r,.942+.112*drift.g,1.172-.235*drift.r);
  vec3 tint=illuminate(body,vec3(0.,1.,0.),.744,shadow*.86);
  // Shallow light passes through the moving interface twice. The bottom
  // is seen through a refracted ray, not painted on top of the lake.
  float depth=max(.008,wetEdge*(.17+.061*swell.r)+.113*wash);
  if(depth<3.96){
    vec2 bed=p+throughWater(view,n,depth);
    vec3 pebbles=texture2D(uStones,bed*.265).rgb*uAlluvium;
    vec3 bottom=mix(pebbles*.826,vec3(.115,.186,.077),green*.493);
    float focus=sunNet(bed,slope,d)*shadow*sat(depth*3.7);
    vec3 through=illuminate(bottom,vec3(0.,1.,0.),.632,shadow*.872)*(1.+focus);
    vec3 travel=exp(-depth*vec3(2.006,1.198,1.032)*(1.+uWet*.642));
    tint=mix(tint,through,travel*(1.-smoothstep(2.91,3.96,depth)));
  }
  vec3 glint=waterSun(r,shadow,d,.151+.54*uRain);
  float lunar=pow(max(.0,dot(r,uMoon)),242.)*uCelestial.w*uNight;
  glint+=lunar*vec3(.061,.096,.153)*(1.-uHumidity*.86);
  vec3 c=mix(tint,skyLight*(.87+.118*shadow),fresnel+.021);
  c+=glint*(.581+.52*fresnel);
  float foam=(1.-smoothstep(.014,.354,wetEdge))*smoothstep(.243,.676,skin.a+wind.a*.129);
  foam+=smoothstep(.627,.872,skin.r+.113*spray.z)*(.31*spray.z+.114*shallow);
  c=mix(c,uAmbient*.55+uLight*shadow*.557,foam*.72);
  gl_FragColor=display(haze(c*(1.-.632*occluded),view,d,vWorld.y));
}
