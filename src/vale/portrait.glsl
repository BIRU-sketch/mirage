varying vec4 vPlate,vData,vDye;
varying vec3 vNorm,vLocal,vToEye,vWorld;
uniform sampler2D uTailoring,uRearSuit;
uniform sampler2D uFront,uProfile,uBack,uIris,uRest,uCrown;
#ifdef SKIN
  varying vec3 vLids;
#endif
uniform vec3 uKey,uKeyRGB,uFill,uEdge,uEdgeRGB;
uniform vec2 uGaze;
uniform vec4 uExpression;
uniform float uBlink,uClay,uWetness,uTimeVale,uReactive,uFade;
uniform mat3 uHeadBasis;
uniform float uFlowAspect;
#ifdef VALE_FLOW
  varying vec2 vSkinMotion;
#endif
float motionByte(){
  if(uFlowAspect==0.)return 1.-.964*uReactive;
  #ifdef VALE_FLOW
    // Same 15 x 15 symbol space as the city's vehicles. One vertex can
    // be travelling with the camera while its neighbour is planted.
    if(all(lessThan(abs(vSkinMotion),vec2(.01685)))){
      vec2 code=7.+sign(vSkinMotion)*floor(sqrt(abs(vSkinMotion)/.0003)+.5);
      return dot(code,vec2(1.,15.))/255.;
    }
  #endif
  return 240./255.;
}
float cap(float x){return clamp(x,0.,1.);}

vec3 keyRadiance;
#ifdef STUDIO_LIGHT
uniform highp sampler2DShadow uValeDepth;
uniform mat4 uValeShadow;
uniform vec2 uValeStep;
float contactLight(vec3 N){
  // Receiver bias follows the surface. Project the differently biased
  // points through the light matrix for both conventional and reverse Z.
  float angle=cap(dot(N,uKey));
  float spread=1.;
  #ifdef SKIN
    spread=clamp(.00187/uValeStep.y,1.,3.52);
  #endif
  vec3 at=vWorld+(N*(1.56-.91*angle)+uKey*.61)*uValeStep.y*spread;
  vec3 s=(uValeShadow*vec4(at,1.)).xyz;
  float edge=max(abs(s.x-.5),abs(s.y-.5));
  if(edge>.498)return 1.;
  float w=uValeStep.x*1.86*spread;
  // Clamp the filter footprint at grazing angles.
  vec3 a=vec3(w,0.,0.);
  vec3 b=a.yxz;
  float shadow=texture(uValeDepth,s)*.28;
  shadow+=.12*(texture(uValeDepth,s+a)+texture(uValeDepth,s-a));
  shadow+=.12*(texture(uValeDepth,s-.5*a+.866*b)+texture(uValeDepth,s+.5*a-.866*b));
  shadow+=.12*(texture(uValeDepth,s+.5*a+.866*b)+texture(uValeDepth,s-.5*a-.866*b));
  #ifdef SKIN
    vec3 u=1.65*a+.951*b;
    vec3 v=1.65*a-.951*b;
    shadow*=.716;
    shadow+=.04733*(texture(uValeDepth,s+u)+texture(uValeDepth,s-u));
    shadow+=.04733*(texture(uValeDepth,s+v)+texture(uValeDepth,s-v));
    shadow+=.04733*(texture(uValeDepth,s+1.904*b)+texture(uValeDepth,s-1.904*b));
  #endif
  return mix(shadow,1.,smoothstep(.41,.498,edge));
}
#endif
float pow5(float x){return x*x*x*x*x;}
float stripe(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
float roughGloss(vec3 N,vec3 L,vec3 V,float a){
  vec3 H=normalize(V+L);
  float nh=cap(dot(N,H)),nv=cap(dot(N,V)),nl=cap(dot(N,L));
  float a2=a*a;
  float d=1.+nh*nh*(a2-1.);
  float shadow=nl/(mix(nl,1.,a*.5)*mix(nv,1.,a*.5));
  return a2*.07957747*shadow/(d*d);
}
vec3 finish(vec3 color){
  vec3 c=max(color,vec3(0));
  vec3 t=(c*(1.93*c+.13))/(c*(1.91*c+.68)+.19);
  return pow(max(t,vec3(0.)),vec3(.4545));
}
vec3 ambient(vec3 N){
  return uFill*mix(vec3(.47,.39,.34),vec3(1.08,1.12,1.19),N.y*.5+.5);
}
// Derivatives in local metres. Normalised perturbation tied to the asset,
// including on oblique cheek and ear surfaces.
vec3 relief(vec3 N,vec3 p,float h,float scale){
  vec3 a=dFdx(p),b=dFdy(p);
  vec3 s=cross(b,N),t=cross(N,a);
  float k=dot(a,s);
  vec3 grad=sign(k)*(dFdx(h)*s+dFdy(h)*t);
  return normalize(max(abs(k),1.e-14)*N-grad*scale);
}
vec3 fibre(vec3 N,vec3 V,vec3 L,vec3 tint){
  float f=dot(N,L);
  return tint*(.18+.82*cap(f));
}
#ifdef SKIN
vec3 dermis(vec3 N,vec3 V){
  vec2 front=vPlate.xy,side=vPlate.zw;
  vec3 a=texture2D(uFront,front).rgb;
  vec2 extra=front+vec2(.134,.009);
  float guard=smoothstep(.207,.261,front.x)*(1.-smoothstep(.342,.397,front.x))*(1.-smoothstep(.34,.378,front.y));
  if(guard>0.)a=mix(a,texture2D(uFront,extra).rgb,guard);
  if(uBlink>.02&&vLids.z>.001){
    a=mix(a,texture2D(uRest,vLids.xy).rgb,smoothstep(.02,.78,uBlink)*vLids.z);
  }
  vec3 b=texture2D(uProfile,side).rgb;
  vec3 rear=texture2D(uBack,vData.xy).rgb;
  vec3 albedo=mix(mix(b,a,vData.z),rear,vData.w);
  if(vLocal.y<1.694){
    float neck=(1.-smoothstep(1.639,1.681,vLocal.y))*smoothstep(-.057,.053,vLocal.z);
    vec2 atlasUV=vec2(.502+vLocal.x*1.18,.139+(1.64-vLocal.y)*.66);
    atlasUV.x=mix(atlasUV.x,.502,smoothstep(.21,.25,atlasUV.y)*.68);
    vec3 collar=texture2D(uTailoring,atlasUV).rgb;
    albedo=mix(albedo,collar*vec3(.877,.846,.79),neck);
  }
  float ao=vDye.x,lip=vDye.y,ear=vDye.z;
  // Bring a little colour back to the corners of the mouth and cheeks.
  vec2 mm=(vLocal.xy-vec2(0.,1.790))*1000.;
  float cheek=1.-smoothstep(3.,27.,length(vec2(abs(mm.x)-39.,mm.y+30.)));
  albedo*=1.+vec3(.048,-.014,-.021)*cheek*uExpression.z*smoothstep(.029,.101,vLocal.z);
  float lid=vDye.w;
  float reliefY=dot(albedo,vec3(.21,.69,.1));
  vec3 g=relief(N,-vToEye,reliefY,.00021);
  vec3 H=normalize(mix(N,g,.56));
  vec3 L=uKey;
  // Wider red diffusion lobe. Keep the pore response out of the diffuse light.
  float wrap=dot(N,L);
  vec3 v=vec3(wrap)+vec3(.142,.111,.096);
  vec3 soft=.5*(v+sqrt(v*v+vec3(.096,.082,.075)))/vec3(1.162,1.129,1.114);
  vec3 e=vec3(dot(N,uEdge))+vec3(.122,.091,.081);
  vec3 rim=.5*(e+sqrt(e*e+vec3(.078,.060,.048)))/vec3(1.141,1.107,1.093);
  vec3 diffuse=ambient(N)+keyRadiance*soft+uEdgeRGB*rim;
  float shine=.026+.021*lip+.046*uWetness;
  float F=shine+(.51-shine)*pow5(1.-max(0.,dot(H,V)));
  float width=.34-lip*.091-uWetness*.085;
  float gloss=roughGloss(H,L,V,width)*.81+roughGloss(H,L,V,width*.53)*.26;
  float edge=roughGloss(H,uEdge,V,width*.96);
  vec3 specular=(keyRadiance*gloss+uEdgeRGB*edge)*F;
  float scatter=ear*cap(-dot(N,L))*.058;
  vec3 translucency=keyRadiance*vec3(1.,.15,.055)*scatter;
  vec3 c=albedo*diffuse*ao+specular*mix(1.,.28,lid)*ao+translucency;
  return c;
}
#endif
#ifdef EYES
vec3 eye(vec3 N,vec3 V){
  vec3 localEye=V*uHeadBasis;
  vec2 offset=vData.xy;
  vec2 g=uGaze-vec2(.035*vData.w,.13);
  vec2 p=offset-g*vData.z;
  // Behind the wet corneal surface, the iris forms a shallow concave cup.
  float h=1.-smoothstep(0.,6.21,length(p));
  p-=clamp(localEye.xy,-.97,.97)*(.57+h*.91);
  float r=length(p);
  // Radially compress only the pupil and inner fibres in bright light.
  // Each eye has its own crypt orientation and subtle colour variation.
  float aperture=dot(uKeyRGB+uFill,vec3(.199,.668,.133));
  float radius=2.91-.70*smoothstep(.22,1.78,aperture);
  float warp=(1.98/radius-1.)*(1.-smoothstep(radius,5.98,r));
  float turn=vData.w*.577+.105;
  vec2 irisUV=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p*(1.+warp);
  vec2 uv=irisUV*vec2(.0768,-.0768)+vec2(.495,.496);
  vec3 iris=texture2D(uIris,uv).rgb*vec3(.603,.638,.679);
  iris*=.597+.49*cap(.42-p.y*.131);
  iris*=1.-.55*smoothstep(4.45,6.19,r);
  iris*=vec3(1.+.036*vData.w,1.,1.-.037*vData.w);
  float edge=1.-smoothstep(5.61,6.33,r);
  vec3 sclera=mix(vec3(.462,.437,.417),vec3(.382,.223,.192),smoothstep(5.,12.47,length(offset)));
  vec3 pigment=mix(sclera,iris,edge);
  float radiusX=offset.x-vData.w*.48;
  float upper=.214*radiusX*vData.w;
  float top=mix(2.73-.026*radiusX*radiusX+upper*.396+4.2*uGaze.y-.72*uExpression.z,-4.,uBlink);
  float bottom=-6.31+.0135*radiusX*radiusX-.036*radiusX*vData.w+.21*uExpression.z;
  float u=top-offset.y;
  float contact=smoothstep(-1.4,5.62,u)*(.97-.553*smoothstep(6.,12.2,length(offset)));
  contact*=.39+.61*smoothstep(-.82,2.31,offset.y-bottom);
  // Very fine episcleral vessels fade towards the limbus.
  float vessel=offset.y+.58*sin(offset.x*1.44+offset.y*.44)+.26*sin(dot(offset,vec2(3.38,2.84)));
  float blood=pow(cap(.5+.5*cos(vessel*3.12)),18.);
  float scleral=smoothstep(5.8,9.84,r);
  float vessel2=offset.y+1.33*sin(offset.x*.674+offset.y*.364+vData.w)+.21*sin(offset.x*3.52+offset.y*3.);
  blood+=.8*pow(cap(.5+.5*cos(vessel2*4.36)),12.);
  pigment.gb*=1.-.143*blood*scleral;
  pigment*=1.+(.019*sin(dot(offset,vec2(22.6,32.41)))+.023*sin(vessel*6.21))*scleral;
  vec3 L=uKey;
  float nv=cap(dot(N,V));
  vec3 through=(ambient(N)*.78+keyRadiance*(.18+.57*cap(dot(N,L)))+uEdgeRGB*cap(dot(N,uEdge))*.27);
  vec3 c=pigment*through*mix(.076,.913,contact);
  c+=edge*iris*cap(-.13-p.y*.27)*through*.113;
  vec3 cornea=normalize(mix(N,normalize(N+uHeadBasis*vec3(p*.061,0.)),edge));
  vec3 R=reflect(-V,cornea);
  vec2 broad=vec2(dot(R,normalize(cross(vec3(.0001,1.,0.),L))),R.y-L.y);
  float box=(1.-smoothstep(.21,.27,abs(broad.x)))*(1.-smoothstep(.126,.163,abs(broad.y)))*smoothstep(.81,.88,dot(R,L));
  float dotLight=pow(cap(dot(R,L)),126.);
  float F=.025+.76*pow5(1.-nv);
  vec3 spec=keyRadiance*(.79*box+3.2*dotLight)+uEdgeRGB*pow(cap(dot(R,uEdge)),68.)*.85;
  spec+=uFill*F*(.46+smoothstep(.14,.33,R.y)*1.82);
  // A secondary small window reflected across the rounded cornea.
  vec3 windowLight=normalize(vec3(.42,.34,.83));
  spec+=uFill*pow(cap(dot(R,windowLight)),268.)*1.75;
  spec*=smoothstep(-.8,.7,u);
  // The thin concave tear meniscus just above the lower lid.
  float rim=offset.y-bottom-.755+.044*sin(offset.x*2.52);
  float wet=exp(-abs(rim)*6.74)*(1.-smoothstep(7.,11.,abs(radiusX)));
  float catchLight=.067+.34*pow(cap(.5+.5*sin(offset.x*.642+R.x*2.99)),6.);
  c+=wet*catchLight*(keyRadiance+.72*uFill)*(1.-uBlink);
  return c+spec*smoothstep(.18,.65,nv);
}
#endif
#ifdef HAIR
vec3 groom(vec3 N,vec3 V){
  vec3 profile=texture2D(uProfile,vPlate.zw).rgb;
  vec3 a=texture2D(uFront,vPlate.xy).rgb;
  vec3 b=texture2D(uBack,vPlate.xy).rgb;
  vec3 crown=texture2D(uCrown,vData.xy).rgb;
  vec3 grain=mix(mix(profile,vData.z>0.?a:b,abs(vData.z)),crown,vData.w);
  float lum=dot(grain,vec3(.26,.62,.12));
  vec3 G=relief(N,-vToEye,lum,.0007);
  vec3 T=normalize(mix(N,G,.47));
  float rim=pow5(1.-cap(dot(T,V)));
  vec3 key=keyRadiance*(.23+.76*cap(dot(T,uKey)));
  vec3 edge=uEdgeRGB*(.072+.74*cap(dot(T,uEdge)));
  vec3 reflection=keyRadiance*roughGloss(T,uKey,V,.39)+uEdgeRGB*roughGloss(T,uEdge,V,.38);
  float gleam=.009+.045*smoothstep(.027,.22,lum);
  return (grain*(ambient(N)+key+edge)+reflection*gleam)*vDye.x+rim*uFill*vec3(.13,.081,.066);
}
#endif
#ifdef LOCKS
float lobe(vec3 tangent,vec3 N,vec3 H){
  vec3 t=normalize(tangent+N*.145);
  float d=dot(t,H);
  return .071*exp(-d*d*27.)+.036*exp(-(d+.24)*(d+.24)*17.);
}
vec3 threads(vec3 N,vec3 V){
  vec3 T=normalize(vData.xyz);
  vec3 base=vPlate.rgb*vPlate.rgb;
  vec3 scatter=ambient(N)+keyRadiance*(.12+.79*cap(dot(N,uKey)))+uEdgeRGB*(.13+.65*cap(dot(N,uEdge)));
  vec3 gloss=keyRadiance*lobe(T,N,normalize(V+uKey))+uEdgeRGB*lobe(T,N,normalize(V+uEdge));
  return (base*scatter+gloss*(vec3(.14)+base))*vDye.r;
}
#endif
#ifdef SUIT
  // VALE_CLOTH
#endif
void main(){
  if(uFade<.999&&stripe(gl_FragCoord.xy)>uFade)discard;
  vec3 V=normalize(vToEye);
  vec3 N=normalize(vNorm);
  if(!gl_FrontFacing)N=-N;
  keyRadiance=uKeyRGB;
  #ifdef STUDIO_LIGHT
    float shadow=contactLight(N);
    #ifdef SKIN
      keyRadiance*=mix(vec3(.351,.251,.205),vec3(1.),shadow);
    #elif defined(EYES) || defined(LOCKS)
      keyRadiance*=mix(.657,1.,shadow);
    #else
      keyRadiance*=mix(.171,1.,shadow);
    #endif
  #endif
  vec3 color=vec3(0.);
  #ifdef SKIN
    color=dermis(N,V);
  #elif defined(SUIT)
    color=cloth(N,V);
  #elif defined(LOCKS)
    color=threads(normalize(vNorm),V);
  #elif defined(HAIR)
    color=groom(N,V);
  #elif defined(EYES)
    color=eye(N,V);
  #elif defined(LASHES)
    color=vDye.rgb*vDye.rgb*(uFill+keyRadiance*.42);
  #endif
  if(uClay>.5)color=vec3(.46,.43,.4)*(ambient(N)+cap(dot(N,uKey))*keyRadiance+cap(dot(N,uEdge))*uEdgeRGB);
  gl_FragColor=vec4(finish(color),motionByte());
}
