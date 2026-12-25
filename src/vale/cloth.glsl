uniform sampler2D uHands;
// Wool has a diffuse body and a grazing lint lobe. Cotton has much less
// sheen. The colour is deliberately low contrast to keep the weave from
// shimmering at the scale of a third-person camera.

float hashF(vec2 q){
  vec3 v=fract(q.xyx*vec3(.1031,.1087,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
vec3 cloth(vec3 N,vec3 V){
  int tag=int(vData.x+.5);
  float ao=vDye.a;
  vec3 dye=vDye.rgb;
  vec3 L=uKey;
  vec3 p=vLocal*1000.;
  bool fabric=tag<10||tag==16;
  bool linen=tag==2||tag==7||tag==8;
  bool lining=tag==3;
  bool leather=tag==13;
  vec3 albedo=pow(dye,vec3(2.18));
  float grain=0.;
  vec3 texel=p;
  vec2 plane=vec2(p.x+p.z*.511,p.y+p.z*.305);
  float span=length(fwidth(p));
  vec2 uv=plane*.78;
  float fade=1.-smoothstep(.73,3.4,span);
  float fine=1.-smoothstep(.28,1.26,span);
  float yarn=sin((uv.x*.681+uv.y)*10.6)*cos((uv.x-uv.y*.44)*6.2);
  float lint=hashF(floor(uv*3.81))-.5;
  float slub=hashF(floor(uv*.698))-.5;
  grain=(lint*.37+yarn*.093)*fine+slub*.19*fade;
  if(fabric){
    albedo*=1.+grain*(linen?.23:1.08);
    albedo*=1.-uWetness*(linen?.06:.21);
    if(tag==0||tag==6||tag==1){
      // Modulate low frequency colour with the warp of the corresponding
      // sewn panel. Clamp the transfer at placket, button and pocket edges.
      float plate=texture2D(uTailoring,vPlate.xy).b;
      float rear=texture2D(uRearSuit,vPlate.zw).b;
      float side=smoothstep(-.045,.042,vLocal.z);
      float raw=mix(rear,plate,side);
      albedo*=.76+.22*clamp(raw*39.,.36,2.03);
    }
  }
  vec3 g=relief(N,-vToEye,grain,.00028);
  if(fabric)N=normalize(mix(N,g,.83*fade));
  float nv=cap(dot(V,N));
  float nl=cap(dot(N,L));
  float rim=cap(dot(N,uEdge));
  vec3 irradiance=ambient(N)+keyRadiance*(.025+.95*nl)+uEdgeRGB*(.024+.95*rim);
  float gloss=roughGloss(N,L,V,.47);
  float edge=roughGloss(N,uEdge,V,.47);
  vec3 spec=vec3(0.);
  if(fabric){
    float grazing=pow(1.-nv,3.05);
    float sheen=(linen?.049:(lining?.061:.023))*(.73+.72*fine*lint);
    float back=pow(cap(dot(-V,L)),3.);
    spec=(keyRadiance*gloss+uEdgeRGB*edge)*sheen*.69;
    spec+=sheen*(keyRadiance*(.16+.71*nl+back*.55)+uEdgeRGB*(.12+.86*rim)+uFill*.35)*grazing;
    spec+=albedo*vec3(.12,.16,.22)*grazing;
    if(lining)spec+=keyRadiance*roughGloss(N,L,V,.206)*.042;
  }else if(tag==17||tag==18){
    vec3 back=texture2D(uHands,vPlate.xy).rgb;
    vec3 palm=texture2D(uHands,vPlate.zw).rgb;
    float blend=smoothstep(-.74,.70,vData.y);
    albedo=mix(palm,back,blend)*vec3(.91,.936,.956);
    irradiance+=uFill*vec3(.14,.097,.074);
    spec=(keyRadiance*gloss+uEdgeRGB*edge)*(.018+.037*vData.z);
  }else{
    bool metal=tag==11;
    float rough=metal?.149:(leather?.192:.265);
    vec3 reflections=keyRadiance*roughGloss(N,L,V,rough)+uEdgeRGB*roughGloss(N,uEdge,V,rough);
    vec3 R=reflect(-V,N);
    float world=.19+.76*smoothstep(.07,.47,R.y)+.59*smoothstep(-.41,.1,-R.y);
    float box=pow(max(0.,dot(R,normalize(vec3(.47,.41,.7)))),28.);
    if(tag==19){
      // Smoky sapphire crystal above the radial green dial.
      vec2 q=vec2(dot(p-vec3(314.14,917.,44.75),vec3(.368,0.,-.93)),p.y-917.);
      float r=length(q);
      float a=atan(q.x,q.y);
      float ridge=.073*sin(158.*a)+.058*sin(19.61*r);
      float radial=pow(abs(cos(a-.373+R.y*1.53)),2.31);
      float pool=1.-smoothstep(12.96,13.26,r);
      float rim=1.-smoothstep(12.12,17.,r);
      albedo=vec3(.004,.039,.061)*(.52+pool*.719+rim*.68+ridge+radial*1.71);
      albedo+=vec3(.128,.252,.31)*pow(radial,4.)*rim*.423;
      albedo*=.81+.19*smoothstep(.0,4.,r);
      float window=pow(cap(.5+.5*R.y+.014*q.x),4.);
      spec+=uEdgeRGB*window*vec3(.051,.076,.104);
      ao=mix(.67,1.,ao);
      world*=.71;
    }
    float shine=metal?.76:(leather?.038:.041);
    float F=shine+(.81-shine)*pow5(1.-nv);
    spec+=(reflections+uFill*world*(metal?1.:.16)+keyRadiance*box*(metal?1.3:.35))*F;
    if(metal){
      float strip=abs(fract(dot(R,vec3(.72,.86,.37))*1.673+.2)-.5);
      vec3 chrome=uFill*(.05+smoothstep(.217,.24,strip)*.319)+keyRadiance*.588*smoothstep(.405,.438,strip);
      spec=(spec*.506+chrome*(.34+nv))*dye;
      ao=mix(.24,1.,ao);
      albedo*=.115;
    }
    if(leather){
      float pores=.081*(hashF(floor(plane*8.441))-.49)*fade;
      albedo*=1.+pores;
      spec*=.855+pores*2.44;
    }
  }
  return (albedo*irradiance+spec)*ao;
}
