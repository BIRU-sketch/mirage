varying vec3 vWorld,vNormal;
uniform sampler2D uSoil, uGrass, uCover, uPaving, uStreetscape;
uniform float uSoilRange;
#ifndef RIVER
uniform sampler2D uFoliage;
uniform vec4 uGroveEye;
uniform float uPlanting;
#endif
uniform vec3 uPatch;
#if !defined(RIVER) || defined(GRAVEL)
uniform sampler2D uClumps;
uniform vec4 uBed;
#endif

// Blend three independently oriented pieces of local soil. All corners
// of a triangle refer to the same lattice nodes as its neighbours.
// Compute gradients before applying the cell-dependent transforms.
vec3 soilPatch(sampler2D surface,vec2 anchor,vec2 p,vec2 dx,vec2 dy){
  vec3 seed=fract(vec3(anchor.xyx)*vec3(.11369,.13787,.09991));
  seed+=dot(seed,seed.yzx+19.19);
  vec3 rnd=fract((seed.xxy+seed.yzz)*seed.zyx);
  vec2 axis=rnd.xy-.5;
  axis=(axis+vec2(.001,0.))*inversesqrt(max(.000032,dot(axis,axis)));
  mat2 action=mat2(axis.x,axis.y,-axis.y,axis.x);
  return textureGrad(surface,action*p+rnd.yz,action*dx,action*dy).rgb;
}
vec3 brokenSurface(sampler2D surface,vec2 p,float size,vec3 mean,float contrast){
  vec2 st=p*size,dx=dFdx(st),dy=dFdy(st);
  vec2 cells=mat2(1.,0.,-.57735,1.1547)*p*.1391;
  vec2 id=floor(cells),f=fract(cells);
  float up=step(1.,f.x+f.y);
  vec3 weight=vec3(abs(1.-f.x-f.y),mix(f,1.-f,up));
  weight*=weight;
  weight*=inversesqrt(max(.005,dot(weight,weight)));
  vec3 texel=soilPatch(surface,id+up,st,dx,dy)*weight.x;
  texel+=soilPatch(surface,id+vec2(1.-up,up),st,dx,dy)*weight.y;
  texel+=soilPatch(surface,id+vec2(up,1.-up),st,dx,dy)*weight.z;
  return (texel-mean*dot(weight,vec3(1.)))*contrast+mean;
}
// Keep the four samples independent. The occupancy texture also stores
// sky visibility in the mip chain, so roofs always address level zero.
float cityHeight(vec2 p){
  vec2 q=p/30720.;
  float h=textureLod(uMass,q+.5,0.).r;
  return sq(h*21.25)*step(max(abs(q.x),abs(q.y)),.5);
}
#ifdef FOUNDATIONS
uniform vec4 uPit;
uniform vec2 uPitAxes;
#endif
void main(){
  #ifdef FOUNDATIONS
    vec2 delta=vWorld.xz-uPit.xy;
    vec2 cellar=vec2(dot(delta,uPitAxes),dot(delta,vec2(-uPitAxes.y,uPitAxes.x)));
    if(all(lessThan(abs(cellar),uPit.zw)))discard;
  #endif
  vec3 dir=vWorld-cameraPosition;
  float d=length(dir);
  vec3 rd=dir/d;
  vec2 p=vWorld.xz;
  vec2 uv=1.-abs(mod(p/49152.+.5,2.)-1.);
  vec3 photo=texture2D(uOrtho,uv).rgb;
  vec4 land=texture2D(uCover,1.-abs(mod(p/40960.+.5,2.)-1.));
  vec3 cover=land.rgb;
  // Roads and cultivated land occupy opposite sides of the blue
  // channel. Mips integrate both into neutral grass at their margins.
  float crop=128./255.-cover.b;
  cover.b=max(0.,-crop*2.);
  float grain=texture2D(uFields,p/158.).a;
  float cloud=texture2D(uFields,p/805.).a;
  float light=dot(photo,vec3(.29,.58,.13));
  #ifdef DISTANT_GROUND
  vec4 parcel=vec4(0.);
  #else
  vec2 local=(p-uPatch.xy)/uPatch.z;
  float fade=(1.-smoothstep(.335,.49,max(abs(local.x),abs(local.y))))*(1.-smoothstep(285.,395.,d));
  vec4 parcel=texture2D(uStreetscape,local+.5)*fade;
  #endif
  #ifdef RIVER
  vec2 boundary=abs(p-uBanks.xy);
  float within=uBanks.z-max(boundary.x,boundary.y);
  float riverEdge=vFlow.z+(1.-smoothstep(.38,.98,length(vFlow.xy)))*(.216*(grain-.5)+.084*(texture2D(uFields,p*.18).a-.5))-uWet*.09;
  if(riverEdge<.0&&within>1.){
    vec3 surface=bend(vWorld,rd,d,riverEdge,cloud,uSoil);
    gl_FragColor=display(haze(surface,rd,d,vWorld.y));
    return;
  }
  #endif
  float suburban=smoothstep(.005,.29,cover.g+.76*cover.b);
  float vegetation=smoothstep(.037,.31,cover.r+.19*(grain-.51)+.14*(cloud-.34));
  vegetation*=1.-max(parcel.b,.77*suburban);
  // Join the last mip of the measured materials before the first
  // clipmap boundary. Preserve the entire cover, relief and photo fields.
  const vec3 grassMean=vec3(.55436,.50506,.38834);
  const vec3 soilMean=vec3(.4838,.36943,.25388);
  const vec3 pavingMean=vec3(.49956,.45635,.40174);
  #ifdef DISTANT_GROUND
  const float variation=0.,tufts=0.;
  const vec2 warp=vec2(0.);
  vec3 grassy=grassMean,dirt=soilMean,paving=pavingMean;
  #else
  float variation=1.-smoothstep(uSoilRange*.64,uSoilRange+.001,d);
  vec2 warp=(texture2D(uFields,p*.00628).rg-.5)*variation;
  float tufts=smoothstep(.29,.76,warp.y+.19*grain+.39);
  vec3 grassy=texture2D(uGrass,p*.19+.67*warp).rgb;
  vec3 dirt=texture2D(uSoil,p*.093).rgb;
  if(variation>.001){
    dirt=mix(dirt,brokenSurface(uSoil,p,.0961,soilMean,.776),variation);
    float broad=variation*smoothstep(5.,20.,d)*(1.-.77*suburban);
    if(broad>.001)grassy=mix(grassy,brokenSurface(uGrass,p,.175,grassMean,.713),broad);
  }
  vec3 paving=texture2D(uPaving,p*.24).rgb;
  float terminal=smoothstep(934.,1258.,d);
  grassy=mix(grassy,grassMean,terminal);
  dirt=mix(dirt,soilMean,terminal);
  paving=mix(paving,pavingMean,terminal);
  #endif
  vec3 dust=mix(dirt*vec3(.93,1.01,1.1),dirt*vec3(.859,1.0,1.34),suburban);
  vec3 field=grassy*vec3(.49,.663,.416);
  field*=mix(vec3(1.),mix(vec3(.77,.924,.883),vec3(1.22,1.027,.864),tufts),variation);
  // Restore garden patches, grassy verges and walked soil between the
  // 20 m samples. The finer local mask and the same correlated windrows
  // used for grass leave unpaved gaps within dense residential blocks.
  float apron=smoothstep(.205,.735,parcel.g);
  float unruly=warp.y*.49+warp.x*.206+(grain-.46)*.382;
  float undergrowth=smoothstep(.053,.251,cover.r+.093+unruly);
  float margin=(1.-apron)*(1.-.62*parcel.b)*(1.-.4*suburban);
  float pocket=variation*margin*undergrowth;
  vegetation=sat(vegetation+.754*pocket*(1.-vegetation)+warp.x*.211*(1.-parcel.b));
  vec3 base=mix(dust,field,vegetation+.29*(1.-max(suburban,parcel.b)));
  float tilled=smoothstep(.042,.445,crop)*(1.-suburban)*(1.-max(parcel.b,parcel.g))*(1.-smoothstep(1180.,2020.,d));
  // Gentle changes in aspect and field length suggest holdings on
  // the floodplain. Optical colour and growth stay in photo space.
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  if(tilled>.01){
    vec2 plot=mat2(.971,-.239,.239,.971)*p;
    vec2 drift=textureLod(uFields,p*.000348,2.25).rg-.5;
    plot+=drift*36.+vec2(grain-.51,cloud-.5)*vec2(1.03,5.56)+vec2(4.52,1.42)*(cloud-.491);
    float strip=floor(plot.x/45.2);
    float noise=hash12(vec2(strip,17.));
    vec2 local=vec2(plot.x/45.2,plot.y/(64.+noise*47.)+noise*7.);
    vec2 within=abs(fract(local)-.5);
    float key=hash12(floor(local));
    float ridges=min((.5-within.x)*45.,(.5-within.y)*85.);
    float bank=1.-smoothstep(.26,1.21+pixel*.38,ridges);
    bank*=1.-smoothstep(1.3,4.8,pixel);
    float tracks=sin((plot.x+(.154-.329*key)*plot.y)*(.77+.21*noise))*.04;
    tracks+=.093*cos((plot.x+(.154-.329*key)*plot.y)*7.12)*(1.-smoothstep(.073,.43,pixel));
    float growth=smoothstep(.136,.635,cover.r+.117*(grain-.43)+.307*(key-.5));
    vec3 loam=dirt*vec3(.96,1.01,.93);
    vec3 leafy=grassy*vec3(.461,.704,.371);
    vec3 dry=grassy*vec3(.856,.784,.59);
    vec3 parcelColour=mix(loam,dry,smoothstep(.029,.38,cover.r+.146*key));
    parcelColour=mix(parcelColour,leafy,growth);
    vec3 cropColour=photo*vec3(.859,.862,.721);
    vec3 plant=mix(parcelColour,cropColour,.31+smoothstep(120.,620.,d)*.225);
    plant*=.88+.27*key+tracks+.1*(cloud-.54);
    plant=mix(plant,mix(loam*.74,leafy*.78,noise),bank*.643);
    base=mix(base,plant,tilled);
  }
  float grit=smoothstep(.16,.82,grain)*smoothstep(.15,.94,cloud);
  float localHard=parcel.g-.096*variation*unruly;
  float wholeBlock=suburban*(.64-.344*variation*(1.-apron)-.219*pocket);
  float built=max(localHard,wholeBlock);
  float paved=smoothstep(.27,.88,built+.34*grit-.085);
  paving*=vec3(.851,.932,1.011)*(.86+.18*cloud);
  base=mix(base,paving,paved);
  base*=1.-.19*parcel.a;
  base*=1.+variation*(.117*unruly-.107*parcel.b*(1.-paved));
  #if !defined(DISTANT_GROUND) && (!defined(RIVER) || defined(GRAVEL))
  if(d<42.&&uBed.w>0.){
    vec2 st=(p-uBed.xy)*uBed.z+.5;
    float shelter=textureLod(uClumps,st,0.).r;
    float verge=(1.-smoothstep(21.,42.,d))*uBed.w*(1.-max(.6*suburban,paved));
    float plant=verge*shelter*(.61+.39*vegetation);
    base=mix(base,field,.55*plant);
    base*=1.-.413*plant;
  }
  #endif
  vec3 albedo=base*(.678+.296*grain+.247*cloud+.15*light);
  albedo*=1.-.31*uWet;
  albedo=mix(albedo,photo*vec3(.79,.821,.793)*(.78+.38*grain),smoothstep(228.,2650.,d)*.885);
  albedo=mix(albedo,vec3(.22,.225,.23),smoothstep(.075,.56,cover.b)*smoothstep(650.,2550.,d));
  // Beyond the mesh budget, sample shorter building heights at their
  // projected roof positions. Displace the shade in the sun direction.
  float farCity=smoothstep(1080.,2850.,d);
  float lamps=0.;
  if(farCity>.001 && max(abs(p.x),abs(p.y))<15414.){
    vec2 stepView=-rd.xz/max(.19,-rd.y);
    float h=cityHeight(p);
    float mid=cityHeight(p+stepView*4.);
    float tall=cityHeight(p+stepView*10.);
    float frontage=smoothstep(3.,4.7,mid)*(1.-smoothstep(5.,7.,h));
    float wall=max(frontage,smoothstep(8.8,12.,tall)*.9);
    float built=smoothstep(1.25,3.54,h);
    float roof=max(built,wall);
    float blocker=cityHeight(p+uSun.xz*7.6);
    float shade=smoothstep(.45,3.27,blocker-uSun.y*7.6-h);
    float corrugated=hash12(floor((p+stepView*3.)*.105));
    vec3 district=mix(albedo,photo*vec3(.97,.983,1.05)+vec3(.063,.058,.04),roof);
    district*=1.-wall*.27+(corrugated-.5)*roof*.29-shade*.34;
    district*=.922+.142*built;
    albedo=mix(albedo,district,farCity);
    lamps=farCity*wall*smoothstep(.73,1.,corrugated);
  }
  vec3 normal=normalize(vNormal);
  #ifdef RIVER
  float lined=smoothstep(.46,.96,length(vFlow.xy));
  float bank=(1.-smoothstep(.85,1.05,riverEdge/(3.72-2.31*lined)))*vFlow.w;
  float verge=(1.-smoothstep(2.,9.,riverEdge))*vFlow.w;
  vec3 slope=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  normal=normalize(mix(normal,slope,max(bank,.48*verge)));
  vec3 shore=riprap(vWorld,paving,dirt,riverEdge,grain,lined);
  albedo=mix(albedo,field*(.85+.22*grain+.173*cloud),verge*.92*(1.-paved));
  albedo=mix(albedo,shore,bank);
  #endif
  #ifndef DISTANT_GROUND
  // Recover a subtle contact-scale slope from the material signal.
  float height=dot(base,vec3(.59,.41,0.));
  vec3 dx=dFdx(vWorld),dy=dFdy(vWorld);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  float jacobian=dot(dx,u);
  vec3 incline=u*dFdx(height)+v*dFdy(height);
  float amount=(1.-smoothstep(16.,87.,d))*(1.-.79*paved)*variation;
  normal=normalize(max(.000017,abs(jacobian))*normal-sign(jacobian)*incline*.064*amount);
  #endif
  #ifndef RIVER
  // Blend the footprints of many small crowns with the shaded terrain.
  // The same radial falloff drives the thinning of individual trees.
  // Read derivatives in uniform flow even on the boundary of a forest.
  vec2 dxCrown=dFdx(p),dyCrown=dFdy(p);
  float woods=length(vec3(p,0.)-uGroveEye.xyz)/uGroveEye.w;
  float reach=smoothstep(.14,.76,woods);
  float stand=land.a*(.53+.47*uPlanting)*reach;
  if(stand>.016){
    // Sample above the ground along the camera ray, limiting the shift
    // near the horizon. The periodic field represents crown texture, not
    // the distribution of woodland. The latter is in geographic space.
    vec2 treeUV=(p-rd.xz*((5.+9.*land.a)/max(.35,-rd.y)))/640.;
    vec4 crown=textureGrad(uFoliage,treeUV,dxCrown/640.,dyCrown/640.);
    float mean=smoothstep(3.,10.,max(length(dxCrown),length(dyCrown)));
    float overlap=1.-(1.-stand)*(1.-.34*stand);
    float leaves=smoothstep(.87,1.13,crown.a+overlap);
    leaves=mix(leaves,overlap,mean)*smoothstep(.016,.115,stand);
    // Soil between nearby crowns receives less sky light.
    albedo*=1.-.356*stand;
    vec3 leaf=mix(vec3(.161,.213,.128),vec3(.134,.177,.144),land.a);
    float contrast=.589+.87*crown.b+.13*(cloud-.5);
    vec3 tint=leaf*contrast*(.86+.25*grain)*(1.-.16*uWet);
    albedo=mix(albedo,tint,leaves);
    vec2 slope=crown.rg*2.-1.;
    normal=normalize(normal+vec3(slope.x,0.,slope.y)*leaves*1.075);
  }
  #endif
  float shadow=cloudLight(vWorld)*castLight(vWorld,normal);
  float occlusion=1.-parcel.r*.9;
  vec3 lit=illuminate(albedo,normal,.76*occlusion*skyAccess(p,0.),shadow*(.77+.23*occlusion));
  #ifndef DISTANT_GROUND
    lit+=lampsAt(vWorld,normal,rd,d,albedo,.119*uWet)*occlusion;
  #endif
  float lights=texture2D(uFields,p/8060.).b;
  lit+=uLighting*smoothstep(160.,3200.,d)*(cover.g*pow(lights,4.)+cover.b*.085+lamps*.219)*vec3(2.25,.96,.34);
  gl_FragColor=display(haze(lit,rd,d,vWorld.y));
}
