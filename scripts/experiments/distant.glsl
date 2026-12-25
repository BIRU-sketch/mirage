uniform sampler2D uHomes,uLow,uShops,uOffices,uRoofs;
varying vec3 vWorld,vNormal;
varying vec2 vUv;
flat varying vec4 vStyle;

// The distant tiles keep the same material sheets and metre-scale UVs
// as the polygonal buildings. Individual room lighting converges to a
// per-building tint as the window pitch reaches a single pixel.
vec3 imageAt(sampler2D page,vec2 p,float id){
  vec2 offset=vec2(mod(id,2.),floor(id*.5))*.5;
  return textureGrad(page,offset+fract(p)*.489+.005,dFdx(p)*.49,dFdy(p)*.49).rgb;
}
vec3 rowAt(sampler2D page,vec2 p,float id){
  vec2 st=vec2(p.x,(id+.012+sat(p.y)*.976)*.25);
  return textureGrad(page,st,dFdx(p)*vec2(1.,.25),dFdy(p)*vec2(1.,.25)).rgb;
}
void main(){
  vec3 v=vWorld-cameraPosition;
  float dist=length(v);
  vec3 rd=v/dist,n=normalize(vNormal);
  float kind=vStyle.x,roof=vStyle.y,seed=vStyle.z,H=vStyle.w;
  vec2 dice=fract(vec2(.3179,.8127)*seed);
  float k=dice.x,j=dice.y;
  float shade=cloudLight(vWorld.xz)*castLight(vWorld,n);
  vec3 base;
  vec3 glow=vec3(0.);
  float glass=0.,amount=0.;
  if(n.y>.58){
    float tile=roof<.5?(H>14.&&j>.73?3.:0.):roof==2.?2.:1.;
    vec3 sheet=imageAt(uRoofs,vWorld.xz*.066+seed,tile);
    vec3 tint=mix(vec3(.36,.35,.34),vec3(.69,.68,.64),k);
    if(roof==2.)tint*=vec3(.967,.48,.28);
    if(roof==3.)sheet*=vec3(.47,.81,.88);
    if(roof==4.)sheet*=vec3(1.,.74,.53);
    base=mix(tint,sheet*(.71+.403*k),.683)*(1.-.19*uWet);
  }else{
    float level=vUv.y*max(1.,floor(H/3.45+.46))/max(.01,H);
    vec2 bay=vec2(vUv.x/3.1,level);
    float pixel=length(fwidth(bay));
    if(kind<4.){
      base=rowAt(uLow,vec2(vUv.x/12.,1.-min(1.,vUv.y/min(H,3.6))),kind);
      base*=mix(vec3(.74,.69,.59),vec3(1.,1.06,1.18),j);
      if(level>1.)base=imageAt(uHomes,vec2(bay.x,-level)*.25,2.);
    }else if((level<1.&&(kind>=7.||mod(seed,4.)<1.))||kind==12.){
      base=rowAt(uShops,vec2(vUv.x/15.,1.-level),kind==12.?mod(seed,2.):kind>=7.?2.:3.);
      glow=(base*base+vec3(.025))*uNight*vec3(1.,.68,.4)*1.3;
    }else if((kind>=8.&&kind<11.)||(kind==6.&&mod(seed,3.)==2.)){
      float variant=kind==8.?(j>.54?0.:3.):kind==9.?(k>.55?1.:2.):kind==6.?2.:mod(seed,4.);
      vec3 sheet=imageAt(uOffices,vec2(vUv.x/(3.1+.67*k),-level)*.25,variant);
      glass=smoothstep(.0,.115,sheet.b-sheet.r+.059)*(1.-smoothstep(.36,.61,sheet.r));
      amount=glass*(.143+.15*j);
      base=sheet*mix(vec3(.93,.86,.79),vec3(.94,1.,1.067),k);
    }else if(kind<8.){
      base=imageAt(uHomes,(vec2(bay.x,-level)+floor(dice*4.))*.25,kind-4.);
      glass=smoothstep(.01,.15,base.b-base.r+.05)*(1.-smoothstep(.36,.62,base.r));
      amount=glass*.19;
    }else{
      base=kind==11.?vec3(.59,.56,.51):vec3(.77,.69,.51);
    }
    if(uNight>.005){
      vec2 b=floor(bay);
      float tube=hash12(b+seed),office=hash12(floor(vec2(bay.x*.364,level))+seed*.94);
      float open=hash12(vec2(b.y,seed*.435));
      float lit=mix(step(.621,tube*.31+office*.38+open*.31),.21,smoothstep(.85,2.43,pixel));
      vec3 lum=mix(vec3(1.13,.55,.197),vec3(.74,.883,1.04),step(.74,tube*.54+open*.46));
      glow+=lum*uNight*lit*glass*(.24+.33*tube);
    }
    base*=.79+.33*k;
  }
  vec3 color=illuminate(base,n,.97,shade);
  if(amount>.01){
    float rim=sat(1.+dot(n,rd));
    vec3 ref=reflect(rd,n);
    vec3 env=mix(vec3(.078,.095,.11)*(.22+.78*uDay),mix(uHorizon,uZenith,sat(ref.y*2.42)),smoothstep(.0,.19,ref.y));
    float sun=max(0.,dot(n,normalize(uSun-rd)));
    color=mix(color,env*vec3(.61,.71,.867),amount*(1.+sq(sq(rim))));
    color+=uLight*glass*pow(sun,174.)*shade;
  }
  gl_FragColor=display(haze(color+glow,rd,dist,vWorld.y));
}
