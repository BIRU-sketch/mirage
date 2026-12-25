// Surface of built basins. The pool lining is a submerged plane, separate
// from the wave field. A lane marking is seen through the water, never on
// the surface. Fountain collisions stir the interface and aerate it.
vec4 landingRing(vec2 p,float radius,float end,float height,float group,float spin,float width){
  float d=length(p);
  float angle=atan(p.y,p.x+.0001);
  float phase=(angle-spin)*3.+group*2.094;
  float life=sqrt(height*.81577);
  float epoch=uTime-life*.78;
  float power=clamp(.763+.21*sin(epoch*1.34+phase)+.117*cos(epoch*.93+phase*.28),.25,1.)*(1.-uRain*.66);
  float strike=length(mix(vec2(radius,0.),end*vec2(cos(spin),sin(spin)),power));
  float sep=d-strike;
  float distance=abs(sep);
  float spray=1.-smoothstep(.015,width*.718,distance);
  float spacing=height>11.?2.86:4.16;
  spray*=.52+.48*sin(spacing*d+phase*4.+epoch*3.616);
  float roll=sin(12.74*distance-7.181*uTime+sin(angle*3.));
  vec2 slope=(p/max(.071,d))*roll*sign(sep)*(1.-smoothstep(.2,width+3.11,distance));
  return vec4(slope*.11,spray,exp(-distance*.713));
}

vec3 builtWater(vec3 at,vec3 rd,float d,vec2 uv,vec3 hue,float type){
  vec2 p=at.xz;
  bool show=type==1.||type==2.;
  bool swim=type==4.;
  float rain=swim?0.:uRain;
  float close=1.-smoothstep(16.,119.,d);
  vec4 breeze=texture2D(uFields,mat2(.098,.066,-.069,.157)*p-vec2(.047,.026)*uTime);
  vec4 ripples=texture2D(uFields,mat2(-.289,.144,.183,.293)*p+vec2(.039,-.069)*uTime);
  vec4 grain=texture2D(uFields,mat2(.662,.44,.655,-.488)*p-vec2(.113,.095)*uTime);
  vec3 impulse=disturbance(at,d,rain);
  vec4 impact=vec4(0.);
  if(type==1.){
    vec2 center=p-vec2(-188.,-4929.);
    if(abs(center.y)<27.){
      impact=landingRing(center,17.,5.,15.3,0.,-.36,2.43);
      impact+=landingRing(center,6.,12.,10.2,1.,.27,2.03);
      impact+=landingRing(center,1.,4.,25.,2.,0.,2.32);
    }else{
      center=vec2(center.x-5.,abs(center.y)-43.);
      impact=landingRing(center,10.,4.,8.,1.,.2,1.712);
      impact+=landingRing(center,1.,2.,13.5,2.,0.,1.82);
    }
  }else if(type==2.){
    vec2 center=p-vec2(60.,-4929.);
    impact=landingRing(center,9.,17.75,10.,0.,.25,2.52);
    impact+=landingRing(center,22.,10.,5.,1.,-.1,1.62);
    impact+=landingRing(center,17.,18.,19.,2.,0.,2.111);
  }else if(type==5.){
    // The receiving basin under an overfall. v is distance from its lip.
    float r=abs(uv.y-.374);
    impact=vec4(0.,sin(17.*r-8.69*uTime)*exp(-r*.991)*.141,1.-smoothstep(.013,.672,r),exp(-r*1.96));
  }
  vec2 chop=(breeze.ag-.493)*.177+(ripples.rb-.49)*.135+(grain.ga-.49)*.126*close;
  float small=swim?.62:show?1.14:.774;
  vec2 slope=(chop*(1.+.682*rain)-swellAt(p,uTime,.534).xy)*small;
  slope+=impulse.xy+impact.xy+min(1.,impact.z)*(grain.rg-.5)*.446;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflected=reflect(rd,n);
  float sun=cloudLight(at)*castLight(at,vec3(0.,1.,0.));
  float depth=swim?2.042:type==1.?1.679:type==2.?.718:type==5.?.216:.478;
  vec2 shift=throughWater(rd,n,depth);
  vec2 bed=p+shift;
  vec3 tile=mix(vec3(.469,.649,.671),hue,.464);
  if(swim){
    // Pool coordinates are in metres along/across the ten marked lanes.
    bed=uv+mat2(.965926,.258819,-.258819,.965926)*shift;
    bed=clamp(bed,vec2(0.),vec2(50.,25.));
    float x=abs(bed.x-25.);
    float y=abs(mod(bed.y,2.5)-1.25);
    float stripe=max((1.-smoothstep(.101,.137,y))*(1.-smoothstep(22.92,23.,x)),
      (1.-smoothstep(.081,.143,abs(x-22.96)))*(1.-smoothstep(.461,.526,y)));
    tile=mix(vec3(.731,.866,.888),vec3(.035,.179,.235),stripe);
  }
  vec2 grout=bed*(swim?4.:3.96);
  float joint=max(stripAA(grout.x,.014,fwidth(grout.x)),stripAA(grout.y,.014,fwidth(grout.y)));
  tile*=.964+.062*hash12(floor(grout))*close-.172*joint;
  float caustic=sunNet(bed,slope,d);
  float diffuse=swim?.86:.784;
  vec3 up=vec3(0.,1.,0.);
  vec3 floorLight=illuminate(tile,up,diffuse,sun*.816)*(1.+caustic*(.31+.86*sun));
  vec3 volume=illuminate(mix(hue,vec3(.063,.261,.275),.432),up,diffuse,sun*.661);
  vec3 extinct=swim?vec3(1.337,.431,.327):vec3(2.889,1.648,1.289);
  vec3 submerged=mix(volume,floorLight,exp(-depth*extinct));
  vec3 env=traceDistrict(at,reflected,n,d,sky(reflected)*(.453+.379*sun));
  vec3 light=mix(submerged,env,.023+waterFresnel(rd,n,.19+.316*rain));
  light+=waterSun(reflected,sun,d,.213+.423*rain);
  light+=lampsAt(at,n,rd,d,hue,.824);
  float suds=.49*grain.r+.32*ripples.g+.19*breeze.a;
  float air=sat(impact.z*(.019+.327*smoothstep(.419,.717,suds))+impulse.z*.338*smoothstep(.457,.81,suds));
  light=mix(light,uAmbient*.63+uLight*sun*.538,air);
  if(show){
    vec3 bulbs=.506+.443*cos(uTime*.58+p.y*.105+vec3(.7,2.,4.5));
    light+=bulbs*uLighting*(.021+.623*air+.131*impact.w)*ripples.a;
  }
  return light;
}
