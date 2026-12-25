// Orbit 2057. All points are directions on the physical screen.
// Radii denote a projection for a theatre and are not to scale.
uniform sampler2D uAtlas;
uniform float uTime;
varying vec3 vDirection,vPoint;
uniform vec4 uOpening;
flat varying float vPlanet;
const float tau=6.28318530718;
float lightness(float t){return clamp(t,0.,1.);}
vec3 strip(float band,vec2 uv,float lod){
  vec2 st=vec2(fract(uv.x),(band+clamp(uv.y,.002,.998))*.25);
  return textureLod(uAtlas,st,lod).rgb;
}
vec2 sphere(vec3 n){
  return vec2(.5+atan(n.x,n.z)/tau,.5-asin(clamp(n.y,-1.,1.))*2./tau);
}
vec3 earth(vec3 n,vec3 light,float t,float lon,float limb){
  vec3 p=vec3(n.x,.987743*n.y+.15609*n.z,.987743*n.z-.15609*n.y);
  vec2 st=sphere(p)+vec2(lon/tau,0.);
  vec3 land=strip(0.,st,.32);
  vec3 lights=strip(2.,st,.32);
  float cloud=strip(1.,st+vec2(.00031*t,.0026*sin(6.*p.y+.047*t)),.54).r;
  float daylight=dot(n,light);
  float sunny=smoothstep(-.076,.095,daylight);
  float sun=pow(max(0.,daylight),.606);
  float water=smoothstep(.036,.261,land.b-land.r);
  vec3 diffuse=mix(land*land,vec3(.006,.068,.153)+land*land*.331,water);
  vec3 plume=mix(vec3(.827,.885,.97),vec3(1.,.533,.213),1.-smoothstep(.006,.29,daylight));
  diffuse=mix(diffuse,plume,lightness(cloud*.986));
  vec3 glint=normalize(vec3(0.,0.,1.)+light);
  diffuse+=water*(1.-cloud)*vec3(1.,.8,.432)*.69*pow(max(0.,dot(n,glint)),67.);
  vec3 c=(.017+sun*1.13)*diffuse;
  c+=vec3(1.,.593,.247)*max(0.,lights.r-.059)*1.37*(1.-sunny)*(1.-cloud*.74);
  vec2 addis=st-vec2(.6076667,.450111);
  float r=length(addis*vec2(1.,.5));
  c+=vec3(1.,.626,.191)*(.442*exp(-898.*r)+.038*exp(-180.*r));
  c+=vec3(.045,.241,.521)*sunny*(.049+pow(1.-limb,2.66));
  c+=vec3(.136,.672,1.)*pow(1.-limb,8.)*lightness(daylight+.524);
  return c;
}
// Layered zonal winds, with an independently rotating storm.
vec3 giant(vec3 n,vec3 sun,float t){
  vec2 st=sphere(n);
  vec2 eye=vec2(fract(st.x+.43+.006*t)-.5,(st.y-.597)*1.128);
  float d=length(eye*vec2(.76,1.54));
  float swirl=exp(-d*28.);
  vec2 tex=st+vec2(.008*t+.015*sin(st.y*74.),.062*swirl*sin(21.*eye.x+2.4));
  vec3 v=strip(1.,tex,.62);
  float q=st.y+.007*v.g+.005*sin(st.x*51.+st.y*103.)+.065*swirl;
  float belt=.51+.334*sin(57.*q)+.117*sin(113.*q)+.097*sin(439.*q);
  vec3 base=mix(vec3(.787,.587,.364),vec3(.326,.148,.047),belt);
  base=mix(base,vec3(.754,.171,.048),1.-smoothstep(.026,.035,d));
  float angle=max(0.,dot(sun,n));
  return base*(.782+.536*v.g)*(.106+angle);
}
vec3 model(vec3 n,float type){
  float a=atan(n.x,n.z)+uTime*.038;
  float z=sqrt(max(0.,1.-n.y*n.y));
  vec3 p=vec3(z*sin(a),n.y,z*cos(a));
  vec2 uv=sphere(p);
  vec3 light=normalize(vec3(.362,.51,.686));
  vec3 v=strip(1.,uv,.65);
  vec3 c;
  if(type>8.5){
    float lon=.691+.339*sin(.138*uTime);
    return earth(n,normalize(vec3(.09,.303,.958)),uTime,lon,.851)+.239*strip(0.,sphere(n)+vec2(lon/tau,0.),.52);
  }
  if(type<.5){
    c=vec3(1.866,.132,.01)+vec3(2.,.702,.199)*v.r;
    c+=vec3(2.,.512,.091)*strip(1.,uv*2.-vec2(.023*uTime,.05),1.).r;
    return c;
  }else if(type<1.5)c=vec3(.51,.439,.387)*(.24+v.r);
  else if(type<2.5)c=vec3(.861,.487,.155)*(.804+v.r*.891);
  else if(type<3.5)return earth(n,light,uTime,.69+.134*sin(.21*uTime),max(0.,n.z))+.236*strip(0.,sphere(n)+vec2(.11,0.),.36);
  else if(type<4.5)c=vec3(.821,.219,.065)*(.376+v.r);
  else if(type<5.5)return .14+giant(p,light,uTime);
  else if(type<6.5)c=vec3(.921,.657,.374)*(.74+.173*sin(97.*p.y+.371*v.r)+.111*v.r);
  else if(type<7.5)c=vec3(.106,.706,.826)*(.933+.154*v.r);
  else c=vec3(.076,.286,.784)*(.98+.133*sin(51.*p.y+.521*v.r)+.337*v.r);
  return c*(.501+.77*max(0.,dot(n,light)));
}
vec3 gas(vec3 n,float sunlight){
  float q=n.y+.007*sin(37.*n.x)+.002*sin(93.*n.x+67.*n.z);
  float m=.65+.128*sin(63.*q)+.058*sin(188.*q)+.04*sin(249.*q);
  vec3 base=mix(vec3(.424,.246,.137),vec3(1.,.773,.423),m);
  base=mix(base,vec3(.237,.393,.469),smoothstep(.44,1.,abs(q)));
  return base*(.021+1.115*max(0.,sunlight));
}

vec3 show(vec3 ray){
  // A 132 s loop. Earthrise over eastern Africa, the terminator,
  // a slow passage through the ring plane, then the open star field.
  float sec=mod(uTime+12.,132.);
  float earthMix=1.-smoothstep(67.,76.,sec)+smoothstep(124.,132.,sec);
  float ringMix=smoothstep(70.,83.,sec)*(1.-smoothstep(112.,123.,sec));
  float a=(sec-54.)*.04759989;
  float phase=sin(a);
  float pitch=.775+.143*phase,yaw=.287*sin(a*.999999);
  vec3 f=vec3(cos(pitch)*sin(yaw),sin(pitch),-cos(pitch)*cos(yaw));
  vec3 r=vec3(cos(yaw),0.,sin(yaw)),up=cross(r,f);
  vec3 rd=vec3(dot(ray,r),dot(ray,up),-dot(ray,f));
  float turn=.135*sin(a);
  vec3 field=vec3(ray.x,ray.y*.76+ray.z*.65,ray.z*.76-ray.y*.65);
  vec2 uv=sphere(field)+vec2(.428+turn,.061*sin(a));
  // Overlap the two ends in longitude. The last sample flows into
  // the first as the star field turns through the rear of the dome.
  float span=fract(uv.x+.062);
  float x=.124+.876*span;
  vec3 deep=strip(3.,vec2(x,uv.y),.1);
  if(x>.876)deep=mix(deep,strip(3.,vec2(x-.876,uv.y),.1),smoothstep(.876,1.,x));
  deep*=smoothstep(0.,.136,1.-abs(field.y));
  vec3 c=deep*deep*1.263+deep*.109+vec3(.00054,.00158,.00487);
  bool earthView=earthMix>=ringMix;
  float fade=max(earthMix,ringMix);
  float z=earthView?2.49+.544*phase:3.884+.331*phase;
  vec3 C=vec3(0.,0.,-z);
  float axis=dot(C,rd);
  float d2=dot(C,C)-axis*axis;
  float hit=1.-d2;
  float depth=axis-sqrt(max(0.,hit));
  float sunAngle=.746+1.422*sin(a*.999999-.51);
  vec3 sun=normalize(vec3(sin(sunAngle),.32,cos(sunAngle)));
  if(!earthView)sun=normalize(vec3(-.764,.613,.29));
  vec3 normal=normalize(vec3(.379,1.,.142+.219*sin(a*2.)));
  vec3 globe=c;
  if(axis>0.){
    float dist=sqrt(max(0.,d2));
    if(earthView){
      vec3 edge=normalize(vec3(rd.xy,0.)+vec3(.00001));
      float day=lightness(dot(edge,sun)+.51);
      globe+=vec3(.084,.392,.967)*day*.552*exp(-43.*abs(dist-1.));
      globe+=vec3(.056,.219,.54)*day*.13*exp(-8.*abs(dist-1.));
    }
    if(hit>0.){
      vec3 n=normalize(rd*depth-C);
      float limb=sqrt(hit);
      vec3 face;
      if(earthView){
        float lon=.68+.397*phase;
        face=earth(n,sun,uTime,lon,limb);
      }else{
        vec3 rotated=vec3(dot(n,normalize(vec3(1.,-.379,0.))),dot(n,normal),n.z);
        float shadowTravel=-dot(n,normal)/dot(sun,normal);
        float r=length(n+shadowTravel*sun);
        float shadow=shadowTravel>0.&&r>1.269&&r<2.198?.31:1.;
        face=gas(rotated,dot(sun,n)*shadow);
      }
      globe=mix(globe,face,smoothstep(.0,.009,hit));
    }
    if(!earthView){
      float side=dot(rd,normal);
      float d=dot(C,normal)/side;
      if(d>0.&&(hit<0.||d<depth)){
        vec3 point=rd*d-C;
        float radius=length(point);
        if(radius>1.122&&radius<2.232){
          float shadow=dot(point,sun)<0.?smoothstep(.976,1.017,length(cross(point,sun))):1.;
          float rings=smoothstep(1.122,1.371,radius)*(1.-smoothstep(2.197,2.232,radius));
          rings*=.616+.217*sin(radius*32.)+.074*sin(327.*radius)+.061*sin(951.*radius);
          rings*=.14+.86*smoothstep(.02,.033,abs(radius-1.839));
          vec3 ring=mix(vec3(.353,.322,.297),vec3(1.,.841,.653),smoothstep(1.312,1.544,radius));
          globe=mix(globe,ring*(.03+shadow*.849),lightness(rings*1.427));
        }
      }
    }
  }
  vec3 flare=normalize(vec3(sin(.53+.27*sin(a)),.348,-cos(.53+.27*sin(a))));
  float dist=length(rd-flare);
  globe+=vec3(1.,.709,.369)*(.0071/(.006+dist*dist)+2.*exp(-128.*dist))*smoothstep(.53,1.,sunAngle);
  c=mix(c,globe,fade);
  return c*(.086+.914*smoothstep(-.007,.111,ray.y));
}

void main(){
  // In a ground-floor reflection the eye is virtual. Reject a
  // suspended body when the reflected ray strikes the gallery slab.
  if(uOpening.w>0.&&cameraPosition.y<uOpening.y&&vPoint.y>uOpening.y){
    float t=(uOpening.y-cameraPosition.y)/(vPoint.y-cameraPosition.y);
    vec2 q=mix(cameraPosition.xz,vPoint.xz,t)-uOpening.xz;
    if(dot(q,q)>uOpening.w*uOpening.w)discard;
  }
  vec3 n=normalize(vDirection);
  vec3 c=vPlanet<0.?show(n):model(n,vPlanet);
  c=max(c,vec3(0.));
  vec3 v=(c*(1.93*c+.13))/(c*(1.91*c+.68)+.19);
  gl_FragColor=vec4(pow(max(v,vec3(0.)),vec3(.4545)),1.);
}
