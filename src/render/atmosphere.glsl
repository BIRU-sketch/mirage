uniform sampler2D uFields;
uniform sampler2D uOrtho;
uniform sampler2D uAir;
uniform float uTime, uDay, uNight, uLighting, uDusk, uCloud, uHumidity, uWet, uRain, uHaze;
uniform vec3 uSun, uLight, uAmbient, uHorizon, uZenith;
uniform vec3 uBasin, uAirLayer;
uniform vec4 uBeamWindow;
uniform float uBeamStrength;
float sat(float x){ return clamp(x,0.,1.); }
float sq(float x){ return x*x; }
// Box-filter a repeating strip. Integrate only the part of each stripe
// inside the pixel, preserving its average coverage beyond one repeat.
// Pass a derivative of the continuous coordinate, never fract(coord).
float stripAA(float coord,float radius,float footprint){
  float p=clamp(footprint,.0005,1.);
  vec2 interval=fract(coord)+radius+vec2(-.5,.5)*p;
  vec2 area=floor(interval)*(2.*radius)+min(fract(interval),2.*radius);
  return sat((area.y-area.x)/p);
}
float hash12(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float altitudeFactor(){return exp(-max(0.,cameraPosition.y-320.)*.00029);}
vec3 horizon(vec3 rd){
  float facing=max(0.,dot(rd,uSun));
  vec3 glow=vec3(1.,.537,.24)*(.14*uDay+1.21*uDusk)*sq(sq(facing))*(1.-uHumidity*.85);
  return uHorizon+glow;
}
vec3 sky(vec3 rd){
  float up=max(rd.y,0.);
  float high=altitudeFactor();
  float mie=max(0.,dot(rd,uSun));
  float air=exp(-up*mix(8.2,5.44,high));
  vec3 scattering=mix(uZenith*(.54+.46*high),horizon(rd),air);
  float azimuth=dot(rd.xz,uSun.xz)*inversesqrt(max(.0000001,dot(rd.xz,rd.xz)*dot(uSun.xz,uSun.xz)));
  vec2 uv=sqrt(vec2(sat(.5-.5*azimuth),up));
  // The bottom 84 rows hold the sky, the next 90 hold visibility.
  uv.y=min(uv.y*84.,83.5)/174.;
  vec3 packedLight=textureLod(uAir,uv,0.).rgb;
  packedLight*=packedLight;
  vec3 physical=packedLight/max(vec3(.004),vec3(1.)-packedLight);
  float influence=smoothstep(-.138,.096,uSun.y)*(1.-.81*smoothstep(.45,.98,uHumidity));
  influence*=.54+.433*smoothstep(.0,.181,up);
  vec3 total=mix(scattering,physical,influence);
  return total+uLight*(.0028/(1.016-mie)+.0005/(1.001-mie));
}
vec3 haze(vec3 col,vec3 rd,float d,float y){
  // Exponential concentration above the plateau. Integrate over the
  // entire sightline, so a ridge above the layer stays clear even when
  // viewed from the city. Use the analytic limit near horizontal.
  vec2 u=(vec2(cameraPosition.y,y)-150.)*uAirLayer.x;
  vec2 rho=exp(-u);
  float slope=u.y-u.x;
  float mean=abs(slope)<.018?.5*(rho.x+rho.y):(rho.x-rho.y)/slope;
  float fog=1.-exp(-d*(uAirLayer.y+uHaze*mean));
  fog=max(fog,smoothstep(17000.,34200.,d)*(1.-smoothstep(.05,.8,-rd.y)));
  float facing=sat(dot(rd,uSun));
  vec3 veil=uBasin+vec3(.347,.197,.073)*uAirLayer.z*sq(facing);
  if(uBeamStrength>.001){
    vec2 pixel=clamp(gl_FragCoord.xy*uBeamWindow.xy,vec2(.5),uBeamWindow.zw);
    vec2 uv=(pixel+vec2(0.,84.))/vec2(160.,174.);
    vec4 occluded=textureLod(uAir,uv,0.);
    vec4 span=clamp(d-vec4(0.,46.,162.,459.),vec4(0.),vec4(46.,116.,297.,767.));
    float scale=1./max(1.,d);
    float blocked=dot(span,occluded)*scale;
    float sunlit=min(1.,1226.*scale)-blocked;
    vec3 inscatter=uLight*(.005+.046*(.088+.912*facing)/(1.028-facing));
    veil+=uBeamStrength*(sunlit*inscatter-blocked*veil*vec3(.837,.713,.512));
  }
  vec3 air=mix(veil,horizon(rd),smoothstep(.126,.926,fog));
  if(rd.y>.001&&fog>.39)air=mix(air,sky(rd),smoothstep(.0,.26,rd.y)*smoothstep(.39,.98,fog));
  return mix(col,air,fog);
}
vec2 weatherUV(vec2 p){return p/22400.+uTime*vec2(.00023,.000066);}
// Back-project each receiver into the broad weather field at the
// densest part of the layer. Use a wider penumbra near the horizon.
uniform vec4 uCloudShadow;
float cloudLight(vec3 at){
  vec2 p=at.xz+(uCloudShadow.w-at.y)*uCloudShadow.xy;
  vec2 weather=textureLod(uFields,weatherUV(p),uCloudShadow.z).ra;
  float thick=weather.r+.168*(weather.g-.5)+uCloud*.792;
  return 1.-(.54-.34*uRain)*smoothstep(.978,1.192,thick);
}
vec3 illuminate(vec3 base, vec3 n, float exposure, float shadow){
  vec3 diffuse=uAmbient*(.72+.28*n.y)*exposure;
  float front=dot(uSun,n);
  vec3 bounce=vec3(.1,.072,.046)*uDay*exposure*max(0.,-front);
  return base*base*(diffuse+bounce+uLight*max(front,0.)*shadow);
}
uniform highp sampler2D uLocal;
uniform vec3 uLampGrid;
uniform int uLampLimit;
// One address lookup per five-metre square. Empty slots terminate the
// loop early. The two source texels are shared across adjacent cells.
vec3 lampsAt(vec3 at,vec3 n,vec3 ray,float dist,vec3 base,float polish){
  if(uLampGrid.z<=0.||dist>264.)return vec3(0.);
  vec2 tile=(at.xz-uLampGrid.xy)*uLampGrid.z;
  if(any(lessThan(tile,vec2(0.)))||any(greaterThanEqual(tile,vec2(128.))))return vec3(0.);
  ivec4 code=ivec4(texelFetch(uLocal,ivec2(tile),0));
  vec3 diffuse=vec3(0.),gloss=vec3(0.);
  vec3 ref=reflect(ray,n);
  int limit=dist>84.&&uLampLimit<8?2:uLampLimit;
  for(int i=0;i<limit;i++){
    int pair=code[i>>1];
    int id=(i&1)==0?(pair&4095):(pair>>12);
    if(id==0)break;
    ivec2 p=ivec2((id*2)&127,128+(id>>6));
    vec4 source=texelFetch(uLocal,p,0);
    vec3 delta=source.xyz-at;
    float r2=dot(delta,delta);
    float f=1.-r2/(source.w*source.w);
    if(f<=0.)continue;
    vec4 light=texelFetch(uLocal,p+ivec2(1,0),0);
    vec3 L=delta*inversesqrt(max(.001,r2));
    float cone=mix(1.,smoothstep(-.12,.62,L.y),light.w);
    float weight=f*f*cone/(.422+6.87*(1.-f));
    vec3 energy=light.rgb*weight;
    float incidence=dot(L,n);
    diffuse+=energy*(.081+.929*sat(incidence));
    if(polish>.08&&incidence>0.){
      float s8=sq(sq(sq(max(0.,dot(ref,L)))));
      float s16=sq(s8);
      float sparkle=sq(s16)*s16+.093*s8;
      gloss+=energy*sparkle;
    }
  }
  float range=1.-smoothstep(156.,264.,dist);
  return (base*base*diffuse+polish*gloss)*uLighting*range;
}
vec4 display(vec3 c){
  c=max(vec3(0.),c);
  vec3 v=(c*(1.93*c+.13))/(c*(1.91*c+.68)+.19);
  v=pow(max(v,vec3(0.)),vec3(.4545));
  return vec4(v,1.);
}
uniform highp sampler2DShadow uShadow,uShadowNear,uShadowMotion;
uniform mat4 uSunMatrix,uNearMatrix,uMotionMatrix;
uniform float uMotionStep;
uniform vec4 uShadowInfo;
float shadowCoverage(vec3 coord){
  return 1.-smoothstep(.38,.5,max(abs(coord.x-.5),abs(coord.y-.5)));
}
float castLight(vec3 at,vec3 n){
  if(uShadowInfo.x<=0. || dot(n,uSun)<0.)return 1.;
  vec3 bias=n*.81+uSun*.32;
  float visibility=1.;
  vec3 p=(uSunMatrix*vec4(at+bias*uShadowInfo.z,1.)).xyz;
  float cover=shadowCoverage(p);
  if(cover>0.)visibility=mix(1.,texture(uShadow,p),cover);
  if(uShadowInfo.y>0.){
    p=(uNearMatrix*vec4(at+bias*uShadowInfo.w,1.)).xyz;
    cover=shadowCoverage(p);
    if(cover>0.){
      vec2 stepUv=vec2(.61,.22)*uShadowInfo.y;
      float shadow=.25*(texture(uShadowNear,p+vec3(stepUv,0.))+texture(uShadowNear,p-vec3(stepUv,0.))
       +texture(uShadowNear,p+vec3(-stepUv.y,stepUv.x,0.))+texture(uShadowNear,p+vec3(stepUv.y,-stepUv.x,0.)));
      visibility=mix(visibility,shadow,cover);
    }
  }
  if(uMotionStep>0. && visibility>.04){
    p=(uMotionMatrix*vec4(at+bias*uMotionStep*.6,1.)).xyz;
    cover=shadowCoverage(p);
    if(cover>0.)visibility=min(visibility,mix(1.,texture(uShadowMotion,p),cover));
  }
  return visibility;
}
// Sample the distant shape of the city from the surveyed building field.
// The square-root encoding preserves variation on low, corrugated roofs.
uniform sampler2D uMass;
uniform float uShelter;
float skyAccess(vec2 p,float h){
  if(uShelter<.001||h>104.)return 1.;
  vec2 uv=(p-2.5)/30720.+.5;
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  float weight=1.-max(smoothstep(.465,.5,edge),smoothstep(50.,104.,h));
  float level=1.+log2(1.+max(0.,h-1.)*.1);
  float closed=textureLod(uMass,uv,min(4.,level)).r;
  return max(.19,1.-closed*weight*uShelter);
}
uniform sampler2D uRelief;
uniform float uReflection;
uniform samplerCube uProbe;
uniform vec4 uProbeOrigin;
float roofHeight(vec2 p){
  vec2 uv=p/30720.+.5;
  if(any(greaterThan(abs(uv-.5),vec2(.5))))return 0.;
  return sq(textureLod(uMass,uv,0.).r*21.25);
}
float landAt(vec2 p){
  return texelFetch(uRelief,ivec2(clamp(floor(p/32.+768.5),vec2(0.),vec2(1536.))),0).r;
}
// Short occupancy trace for nearby glass and wet pavement. The ray goes
// through the real surrounding heights, including buildings off screen.
// Use a coarser environmental approximation in the distance.
vec3 districtLobe(vec3 origin,vec3 ray,vec3 n,float d,vec3 fallback,float blur){
  float range=325.*uReflection;
  if(d>=range||ray.y>.69)return fallback;
  // At a window the reflected ray starts a distance away from the capture
  // centre. A depth sample gives a sphere around that centre. Intersect
  // this ray with it once, then fetch the corrected direction. Suppress
  // occluders between the probe and the surface that is reflecting it.
  float fade=1.-smoothstep(range*.63,range,d);
  if(uProbeOrigin.w>.002){
    vec3 offset=origin-uProbeOrigin.xyz;
    float lateral=dot(offset,ray);
    float radius=dot(offset,offset);
    vec4 first=textureLod(uProbe,ray+offset*.004,.0);
    float dist=exp2(first.w*12.5)-1.;
    float forward=sqrt(max(.01,dist*dist+lateral*lateral-radius))-lateral;
    vec4 sampleRGB=textureLod(uProbe,ray*max(3.,forward)+offset,blur);
    vec3 c=sampleRGB.rgb*sampleRGB.rgb*1.736;
    float hit=(1.-smoothstep(.91,.995,sampleRGB.a))*smoothstep(.2,6.,forward);
    vec3 air=mix(fallback,sky(ray),smoothstep(-.01,.13,ray.y)*.67);
    vec3 probe=mix(air,c,hit);
    if(uProbeOrigin.w>.999)return mix(fallback,probe,fade);
    fallback=mix(fallback,probe,uProbeOrigin.w*fade);
    if(hit>.2)return fallback;
  }
  vec3 initial=origin+n*3.2;
  float t=10.,last=3.;
  vec3 found=initial;
  float elevation=0.;
  bool hit=false;
  for(int i=0;i<10;i++){
    vec3 p=initial+t*ray;
    float y=landAt(p.xz),roof=roofHeight(p.xz);
    if(p.y<y+roof){
      found=p;
      elevation=y;
      hit=true;
      break;
    }
    last=t;t=t*1.462+2.25;
  }
  if(!hit)return mix(fallback,sky(ray),fade*smoothstep(.0,.19,ray.y)*.56);
  for(int i=0;i<2;i++){
    float mid=(last+t)*.5;
    vec3 p=initial+mid*ray;
    if(p.y<elevation+roofHeight(p.xz)){found=p;t=mid;}else last=mid;
  }
  vec3 rgb=textureLod(uOrtho,found.xz/49152.+.5,.0).rgb;
  float level=found.y-elevation;
  vec2 grid=vec2((found.x+found.z)*.34,level*.294);
  float light=hash12(floor(grid));
  float slat=smoothstep(.1,.17,fract(grid.y));
  vec3 facade=mix(rgb,vec3(.26,.31,.33),.53);
  vec3 city=mix(rgb,facade*(.9+.24*light-.26*slat),smoothstep(1.,3.,level));
  city=city*city*(uAmbient*.62+uLight*(.12+.28*max(dot(ray,uSun),0.)));
  city+=step(.77,light)*slat*uLighting*vec3(.152,.081,.034)*smoothstep(.3,4.,level);
  return mix(fallback,city,fade*.92);
}
vec3 traceDistrict(vec3 origin,vec3 ray,vec3 n,float d,vec3 fallback){
  return districtLobe(origin,ray,n,d,fallback,0.);
}
