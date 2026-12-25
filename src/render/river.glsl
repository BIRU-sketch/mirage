varying vec4 vFlow;
uniform sampler2D uRiprap;
#ifdef GRAVEL
uniform sampler2D uGravel;
#endif
uniform vec3 uBanks;

// Two parcels of water move through the current. Reset the offsets
// alternately so the flow field can turn at a bend without stretching.
vec3 current(vec2 p,vec2 flow){
  float a=fract(uTime*.343);
  float b=fract(a+.5);
  vec2 dx=dFdx(p),dy=dFdy(p);
  vec3 x=textureGrad(uFields,p-flow*a,dx,dy).rag;
  vec3 y=textureGrad(uFields,p-flow*b+vec2(.372,.641),dx,dy).rag;
  return mix(x,y,abs(a*2.-1.));
}

vec3 bend(vec3 at,vec3 rd,float d,float edge,float cloud,sampler2D bed){
  vec2 p=at.xz;
  vec2 flow=vFlow.xy*inversesqrt(.0001+dot(vFlow.xy,vFlow.xy));
  float wall=smoothstep(.54,.93,length(vFlow.xy));
  float shallow=smoothstep(-1.84,.01,edge);
  float high=smoothstep(.086,.89,uWet);
  // Follow the mapped centre line and slow down where current shears
  // against the bank. The two-phase current resets without stretching
  // corners or pulling a seam through a long bend.
  vec2 drift=flow*((.681+.684*high+.17*wall)*(1.-.486*shallow));
  vec3 ripples=current(p*.126,drift*.367);
  vec3 chop=current(p*.337+vec2(.153,.039),drift*.982);
  vec3 skin=current(p*.721,drift*2.101);
  float close=1.-smoothstep(18.,108.,d);
  float frothy=smoothstep(.483,.754,ripples.y*.53+chop.x*.47);
  vec2 dh=(ripples.xy-.49)*vec2(.214,.293)+(chop.yz-.49)*.142+(skin.xz-.5)*.189*close;
  vec2 across=vec2(flow.y,-flow.x);
  float speed=dot(drift,flow);
  // The long field stays fixed in world space. Only the short, advected
  // disturbances align with the current, to avoid popping at confluences.
  dh+=across*(chop.z-.468)*(.092+high*.146)+flow*(ripples.x-.492)*.132;
  dh*=mix(.27,1.,close)*(.921+high*.379);
  dh-=swellAt(p,uTime,.432+.192*high).xy;
  vec3 splash=disturbance(at,d,uRain);
  dh+=splash.xy;
  vec3 n=normalize(vec3(dh.x,1.,dh.y));
  vec3 r=reflect(rd,n);
  float depth=max(.044,(.186*wall-edge*(.417+.133*wall))*(.89+.203*ripples.x)+.143*high);
  vec2 gravel=p+throughWater(rd,n,min(2.6,depth));
  #ifdef GRAVEL
    vec3 floorStone=texture2D(uGravel,gravel*.421).rgb;
  #else
    vec3 floorStone=texture2D(bed,gravel*.252).rgb;
  #endif
  vec3 tint=mix(vec3(.127,.277,.224),vec3(.348,.269,.147),high);
  tint*=.796+.297*cloud+.14*ripples.y;
  vec3 upward=vec3(0.,1.,0.);
  float light=cloudLight(at)*castLight(at,upward);
  float access=mix(.65,.29,shallow);
  vec3 lit=illuminate(tint,upward,access,light*.643);
  vec3 floorLight=illuminate(floorStone*vec3(.936,.904,.813),upward,access,light*.774);
  floorLight*=1.+light*sunNet(gravel,dh,d)*.695;
  vec3 falloff=vec3(2.461,1.524,1.39)+high*2.109;
  lit=mix(lit,floorLight,exp(-depth*falloff));
  vec3 env=traceDistrict(at,r,n,d,sky(r)*(.453+.312*light));
  float fresnel=waterFresnel(rd,n,.43+.34*high);
  lit=mix(lit,env*(.73+.274*light),fresnel+.043);
  lit+=waterSun(r,light,d,.32+.26*high);
  lit+=lampsAt(at,n,rd,d,tint,.711);
  // Narrow runnels of aerated foam with gaps. The flecks advect
  // independently of the bottom and brighten against a shadowed wall.
  float edgeFoam=(1.-smoothstep(.022,.439,-edge+.236*(chop.x-.532)));
  float white=smoothstep(.548,.802,skin.y*.68+chop.z*.32+.109*frothy);
  float foam=(.64*edgeFoam+.223*shallow*frothy+.082*high)*(.063+white);
  foam+=.367*white*frothy*(.323+speed*.319)+white*splash.z*.417;
  return mix(lit,uAmbient*.57+uLight*light*.62,sat(foam))*(1.-.27*shallow);
}
vec3 riprap(vec3 at,vec3 rock,vec3 soil,float edge,float grain,float built){
  vec2 p=at.xz;
  vec3 facets=texture2D(uFields,p*.148).rag;
  vec3 d=abs(vec3(vFlow.x,.002,vFlow.y));
  vec2 span=d.xz*d.xz;
  float axis=span.x/max(.0001,span.x+span.y);
  float area=edge*.335;
  vec2 uv=vec2(mix(p.y,p.x,step(.5,axis))*.279,at.y*.303+area*.087);
  vec3 retaining=texture2D(uRiprap,uv).rgb*vec3(.732,.785,.849);
  // The grid is galvanized wire wrapping a cage of quarried stones.
  vec2 grid=uv*vec2(24.4,20.);
  grid.x+=abs(fract(grid.y)-.5)*.51;
  vec2 lines=min(fwidth(grid),vec2(2.));
  float fence=max(stripAA(grid.x,.022,lines.x),stripAA(grid.y,.018,lines.y));
  float seam=stripAA(at.y*.95,.018,fwidth(at.y*.95));
  retaining=mix(retaining,vec3(.163,.177,.186),fence*.861+seam*.359);
  vec3 gravel=soil*vec3(.893,.839,.777);
  #ifdef GRAVEL
    gravel=texture2D(uGravel,p*.415+vec2(.019,.056)*at.y).rgb;
  #endif
  vec3 mud=mix(gravel*.96,rock*.63,smoothstep(.496,.84,facets.r));
  vec3 bank=mix(mud,retaining,built);
  return bank*(.55+.34*smoothstep(.07,1.41,edge)+.233*grain);
}
