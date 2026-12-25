#ifdef ROOM_FLUX
  #define INTERIOR_FIELD 1
  uniform sampler2D uSilver;
  uniform float uGlassId;
  uniform vec4 uWindow,uFrontage;
#endif
uniform float uFacadePitch;
#ifdef INTERIOR_FIELD
  uniform sampler2D uHallArt;
  uniform highp sampler3D uAccessField;
  uniform vec4 uRoomGrid;
  uniform vec4 uRoomSource[8];
  uniform float uHall;
  uniform sampler2D uMirrorImage;
  uniform mat4 uMirrorView;
  uniform vec4 uMirrorPlane;
#endif
// Shared city furniture and landmark surfaces. RGB occupies an exactly
// representable 24-bit integer in the vertex style, in sRGB.
varying vec3 vWorld,vNormal;
varying vec2 vUv;
flat varying vec4 vStyle;
uniform sampler2D uLetters,uPaving,uGrass;
uniform float uHour;
uniform float uBoarding[10];
vec3 tint(float packedRGB) {
  return mod(floor(packedRGB/vec3(65536.,256.,1.)),256.)/255.;
}
float rule(float f,float w) {
  float px=max(.001,(fwidth(f)*uFacadePitch)*.6);
  return (1.-smoothstep(w-px,w+px,abs(fract(f+.5)-.5)))*(1.-smoothstep(.27,.88,px));
}
float trim(float x,float w){
  float width=clamp((fwidth(x)*uFacadePitch)*.5,.0005,.15);
  return 1.-smoothstep(w-width,w+width,abs(x));
}
vec3 outside(vec3 incident,vec3 n,float section){
  vec3 r=reflect(incident,n);
  float upper=max(abs(r.y),.075);
  vec2 uv=weatherUV(vWorld.xz+1570.*r.xz/upper);
  vec4 cloud=texture2D(uFields,uv);
  float fill=smoothstep(.83,1.13,cloud.r+.76*uCloud);
  vec3 skyColor=mix(sky(r),uHorizon*(.86+.36*cloud.g),fill);
  vec2 target=vWorld.xz+r.xz*max(66.,vWorld.y-102.)/upper;
  vec3 roofs=texture2D(uOrtho,target*.000020345+.5).rgb;
  float phi=atan(r.x,r.z),eye=max(0.,min(1.,section*.005));
  vec2 offset=vec2(phi*11.+104.,r.y*12.+200.);
  float silhouette=(.03+.33*hash12(vec2(floor(offset.x),0.)))*(.94-eye);
  float distant=hash12(floor(offset*vec2(11.,12.)));
  vec3 city=mix(vec3(.13,.18,.2),roofs*roofs,.72)*mix(.11,.96,uDay)*(.42+distant*.59);
  city+=uLighting*step(.86,distant)*vec3(.077,.038,.011);
  return mix(city,skyColor,smoothstep(silhouette-.012,silhouette+.016,r.y));
}
vec3 pitchMark(vec2 uv){
  vec2 p=abs(uv);
  float grassCut=.027*clamp(sin(uv.x*.462)*5.,-1.,1.)+.012*sin(uv.y*.481);
  vec3 lawn=texture2D(uGrass,uv*.115).rgb;
  float wear=min(1.,length(vec2(max(p.x-3.9,0.),p.y-52.5))*.35);
  float blades=texture2D(uFields,uv*.016+.2).a;
  vec3 turf=vec3(.216,.369+grassCut,.165)*(.88+blades*.25)+.135*lawn;
  turf=mix(vec3(.399,.39,.227),turf,.37+.63*wear);
  float line=max(trim(length(p)-9.15,.075),trim(p.y,.075));
  line=max(line,trim(max(p.x-34.,p.y-52.5),.11));
  line=max(line,trim(max(p.x-20.16,36.-p.y),.087)*step(p.y,52.5));
  line=max(line,trim(max(p.x-9.16,47.-p.y),.089)*step(p.y,52.5));
  float spot=length(p-vec2(0.,41.5));
  line=max(line,trim(spot-9.15,.065)*(1.-smoothstep(35.9,36.,p.y)));
  line=max(line,max(trim(spot,.151),trim(length(p),.151)));
  line=max(line,trim(length(p-vec2(34.,52.5))-1.,.064)*step(p.x,34.)*step(p.y,52.5));
  return mix(turf,vec3(.957,.944,.871),line);
}
vec3 trackMark(vec2 uv){
  vec2 p=abs(uv);
  float r=length(vec2(p.x,max(0.,p.y-42.195)));
  float k=(r-36.5)/1.22;
  float mark=rule(k,.033)*smoothstep(-.077,-.047,k)*(1.-smoothstep(8.05,8.12,k));
  float fade=texture2D(uFields,uv*.032).a;
  vec3 infield=mix(vec3(.213,.369,.148),vec3(.362,.433,.183),fade);
  vec3 track=mix(vec3(.542,.201,.143),vec3(.751,.309,.234),fade);
  track*=.964+.035*cos(3.14159*k);
  track=mix(track,vec3(.93,.896,.805),mark);
  track=mix(track,vec3(.745,.637,.508),smoothstep(9.69,10.,k));
  return mix(infield,track,smoothstep(-.227,-.026,k));
}
void main(){
  vec3 delta=vWorld-cameraPosition;
  float d=length(delta);
  vec3 rd=delta/max(.001,d),n=normalize(vNormal);
  float washMode=floor(vStyle.x*.0625);
  float k=vStyle.x-washMode*16.,opt=vStyle.z,fr=vStyle.w;
  vec3 base=tint(vStyle.y);
  vec3 emissive=vec3(0.);
  float pool=0.;
  float ao=1.,polish=0.,mirror=0.,rough=1.;
  vec2 uv=vUv;
  vec2 planar=abs(n.y)>.72?vWorld.xz:vec2(dot(n.xz,vec2(1.))-1.+dot(vWorld.xz,vec2(.87,-.71)),vWorld.y);
  vec4 grain=texture2D(uFields,planar*.046);
  if(k==0.){
    float fleck=texture2D(uFields,planar*.47).b;
    float wash=texture2D(uFields,planar*vec2(.061,.006)).a;
    base*=.72+grain.a*.23+fleck*.16+wash*.16;
    if(opt>0.){
      vec2 block=uv/vec2(2.87*opt,opt);
      block.x+=floor(block.y)*.5;
      base*=.955+.1*hash12(floor(block))-.15*max(rule(block.y,.018),rule(block.x,.006));
    }
    if(opt<0.){
      vec2 board=(opt< -1.5?uv.yx:uv)*vec2(.6,.91);
      if(fr<0.){
        board=vWorld.xz*vec2(.31,.55);
        float seam=rule(board.y*7.1,.016);
        float end=rule(board.x+.37*floor(board.y*7.1),.002);
        base*=1.-.31*max(seam,end);
      }
      float fibre=texture2D(uPaving,board+vec2(fr*.761,fr)).a;
      float oil=clamp(.512+(fibre-.512)*1.92,.17,.76);
      base*=.05+1.84*oil;
      polish=.136+oil*.16;
      rough=.62;
    }
    mirror=.08*uWet;
  }else if(k==1.){
    polish=opt;
    rough=.28;
    base*=.91+.18*grain.a;
    mirror=opt*.21;
    if(fr==-10.){
      float sweep=.5+.5*sin(6.28*uv.x*.157+18.5*n.y);
      mirror=.374;
      base*=.76+.29*sweep;
    }
  }else if(k==2.||k==9.){
    float height=k==9.?4.05:opt;
    vec2 panel=uv/vec2(fr==1.?1.31:fr==2.?1.86:1.52,height);
    vec2 cell=floor(panel);
    vec2 st=fract(panel);
    float column=hash12(vec2(cell.x,47.2));
    float story=hash12(vec2(24.,cell.y));
    float room=hash12(floor(panel/vec2(2.,1.)));
    float pane=hash12(cell);
    vec2 width=(fwidth(panel)*uFacadePitch);
    float edgeX=stripAA(panel.x,.028,width.x),edgeY=stripAA(panel.y,.024,width.y);
    float edge=edgeX+edgeY-edgeX*edgeY;
    float spandrel=stripAA(panel.y-.092,.082,width.y);
    float bay=fr==1.?stripAA(panel.x*.25,.021,width.x*.25):fr==2.?stripAA(panel.y,.084,width.y):0.;
    vec3 rib=fr==1.?vec3(.53,.57,.585):fr==2.?vec3(.21,.23,.24):vec3(.44,.42,.39);
    vec3 tintGlass=base*mix(.66,1.12,pane*.57+story*.32+column*.16);
    vec3 glass=mix(tintGlass,base*.46,spandrel*.7);
    base=mix(glass,rib*.67,edge);
    base=mix(base,rib,bay);
    float skin=1.-max(edge,bay);
    mirror=mix(.095,fr==3.?.72:.55,skin)*(1.-.48*spandrel);
    rough=.16+pane*.1;
    polish=.64*skin+.23;
    // Blinds are lit in banks of offices, with a mixture of active floors,
    // unoccupied suites and a brighter transom at each ceiling.
    float lit=step(.53,room*.64+story*.36);
    float blind=step(st.y,.58*step(.63,pane));
    vec3 tubes=mix(vec3(1.,.665,.32),vec3(.77,.86,1.),step(.53,story));
    emissive+=tubes*lit*(.16+.62*pane+rule(panel.y-.82,.027))*skin*(1.-spandrel)*(1.-.8*blind)*uLighting;
    float through=glassRange(d)*skin*(1.-spandrel)*(1.-.836*blind);
    if(through>.01&&abs(n.y)<.23){
      float span=fr==1.?1.31:fr==2.?1.86:1.52;
      vec3 roomRGB=behindGlass(rd,n,panel*vec2(.5,1.),vec2(span*2.,height),fr+opt,0.,story,max(width.y,width.x*.5));
      base*=1.-through*.45;
      emissive=emissive*(1.-through*.96)+through*roomRGB*(.036+uDay*.378+1.41*lit*uLighting)*tubes;
      mirror*=1.-through*lit*uLighting*.51;
    }
    if(fr==5.){
      // Low-transmission, smoked glass. Interior light is subdued by day.
      base*=vec3(.87,.92,.91);
      mirror*=.75;emissive*=mix(.68,.235,uDay);
    }else if(fr==4.){
      // Two interleaved grids form the hexagonal Nib sun screens.
      vec2 p=uv/3.38,size=vec2(1.,1.732051);
      vec2 q=abs(mod(p,size)-.5*size),r=abs(mod(p+.5*size,size)-.5*size);
      q=dot(q,q)<dot(r,r)?q:r;
      float edge=max(q.x,dot(q,vec2(.5,.8660254)));
      float aa=clamp((fwidth(p.y)*uFacadePitch)+(fwidth(p.x)*uFacadePitch),.002,.59);
      float honey=1.-smoothstep(.026,.026+aa*.51,max(0.,.5-edge)+aa*.196);
      base=mix(base*.87,vec3(.681,.443,.244),honey);
      mirror*=.63;emissive=emissive*.33+uLighting*honey*vec3(.822,.261,.031);
    }else if(k==9.){
      vec2 p=uv/vec2(11.2,height*opt);
      float a=p.x+p.y,b=p.x-p.y;
      float band=max(rule(a,.044),rule(b,.044));
      float thread=max(rule(a-.068,.012),rule(b+.068,.012));
      base=mix(base,fr==2.?vec3(.863,.815,.698):vec3(.77,.532,.279),band);
      mirror*=1.-band*.7;
      emissive+=uLighting*vec3(1.5,.74,.25)*thread;
    }
    // Very slight individual differences in panel tilt break up highlights.
    float near=1.-smoothstep(350.,1150.,d);
    n=normalize(n+near*skin*.018*vec3(pane-.5,column-.375*story-.27,room-.5));
  }else if(k==3.){
    emissive=base*base*opt*(uLighting+fr+.15*(1.-uDay));
  }else if(k==4.){
    vec3 blades=texture2D(uGrass,planar*.25).rgb;
    vec3 mat=texture2D(uGrass,vec2(planar.x-planar.y,planar.x+planar.y)*.053).rgb;
    float noise=texture2D(uFields,planar*.017).a;
    float age=smoothstep(.22,.84,noise+.36*(mat.g-.51));
    vec3 seeds=mix(blades,mat,.41)*vec3(1.67,1.72,2.0);
    if(opt==1.){
      float flower=smoothstep(.36,.84,texture2D(uFields,planar*.196).a+blades.r*.29);
      base=mix(vec3(.224,.303,.104),base,flower*.76);
    }
    base*=seeds*mix(vec3(.76,.88,.89),vec3(1.19,1.025,1.04),age)*(.86+.242*grain.a);
    ao=.87;
  }else if(k==5.){
    if(opt==1.)base=pitchMark(uv);
    if(opt==2.)base=mix(base,vec3(.81,.76,.68),rule(uv.x/1.22,.034));
    if(opt==3.){
      vec2 ceil=uv*vec2(1.76,1.25);
      base*=mix(1.,.32,max(rule(ceil.y,.096),rule(ceil.x,.047)));
    }
    if(opt==4.)base=mix(base,base*.66,max(rule(uv.x*.245,.012),rule(uv.y*1.3,.051)));
    if(opt==5.){
      float seat=uv.x/.48;
      float gap=rule(seat,.064);
      float crease=rule(uv.y*2.24,.08);
      base*=.92+.22*hash12(vec2(floor(seat),floor(vWorld.y*1.7)));
      base*=1.-.74*gap-.21*crease;
      base+=.17*(1.-gap)*rule(uv.y*2.24-.51,.13);
    }
    if(opt==6.)base=trackMark(uv);
    #ifdef INTERIOR_FIELD
    if(opt>=64.){
      // Four by four contemporary finishes. On public floors, this uses
      // the same per-room sampler as artwork in civic buildings.
      float sw=opt-64.;
      vec2 p=fr==0.?uv:uv/abs(fr);
      vec2 unit=fr==0.?clamp(p,0.,1.):abs(mod(p+1.,2.)-1.);
      vec2 cell=vec2(mod(sw,4.),floor(sw*.25));
      vec2 st=.25*(cell+.018+.964*unit);
      vec3 pigment=textureGrad(uHallArt,st,dFdx(p)*.241,dFdy(p)*.241).rgb;
      if(sw==8.||sw==9.)pigment=mix(vec3(1.),pigment,.79);
      base*=pigment;
      if(sw>=4.&&sw<=7.){polish=sw==6.?.337:.191;rough=sw==6.?.39:.663;}
      if(sw==10.)emissive=base*base*vec3(.904,.941,1.)*(.048+1.186*uDay);
      if(sw>=12.)emissive=base*base*.113;
    }else
    #endif
    if(opt>=16.){
      // Indoor draws share this program, reusing the lawn sampler.
      // Faces use either normalised UVs or a repeat interval in metres.
      float index=opt-16.;
      vec2 cell=vec2(mod(index,4.),floor(index*.25));
      vec2 p=fr==0.?uv:uv/abs(fr);
      vec2 local=fr==0.?clamp(p,0.,1.):abs(mod(p+1.,2.)-1.);
      vec2 pitch=vec2(.25,.125);
      vec2 coord=(cell+.017+.966*local)*pitch;
      vec3 ink=textureGrad(uGrass,coord,dFdx(p)*pitch*.96,dFdy(p)*pitch*.96).rgb;
      base*=ink;
      if(index==4.)base=base.ggg*.232+base*.819;
      if(index==5.)base=mix(vec3(.571,.55,.522),base,.49);
      if(index==14.)base=.058+mix(vec3(dot(base,vec3(.333))),base,.296)*.743;
      if(index==6.&&fr>1.92)base=mix(vec3(.66,.51,.357),base,.39);
      if(index==9.)emissive=base*base*vec3(1.,.96,.862)*(.19+1.41*uDay);
      if(index==6.||index==4.||index>=13.&&index<16.){polish=.27;rough=.51;}
      if(index>=16.){polish=.075;rough=.88;emissive=base*base*.111;}
    }
    #ifdef ROOM_FLUX
    // Only the active landmark's private finish sheet is resident.
    // Negative repeat is a daylight panel, positive repeats in metres.
    if(opt<=-32.){
      bool display=opt<=-64.;
      float slot=(display?-64.:-32.)-opt;
      vec2 p=!display&&fr>0.?uv/fr:uv;
      vec2 unit=!display&&fr>0.?1.-abs(mod(p+1.,2.)-1.):clamp(p,0.,1.);
      vec2 block=vec2(mod(slot,4.),floor(slot*.25));
      vec2 st=.25*(block+.015+.97*unit);
      vec3 pigment=textureGrad(uHallArt,st,dFdx(p)*.2425,dFdy(p)*.2425).rgb;
      if(!display&&slot<2.)pigment=.712*pigment+.314*pigment.ggg+vec3(.012,.036,.05);
      if(!display&&slot==3.)pigment=.493*pigment+vec3(.438,.407,.357);
      if(!display&&slot==5.)pigment=.786*pigment+vec3(.247,.287,.282);
      if(!display&&slot==6.)pigment=.646*pigment+vec3(.364,.35,.328);
      base*=pigment;
      if(display)emissive=base*base*fr;
      else if(fr<0.){
        emissive=base*base*vec3(.943,.981,1.)*(.055+1.593*uDay);
      }
    }
    #endif
    #ifdef ROOM_FLUX
    if(opt==-25.){
      vec2 phase=vec2(uv.x*.18,uv.y-uTime*1.17);
      float water=texture2D(uFields,phase*vec2(.455,.298)).a;
      float ripple=texture2D(uFields,phase*vec2(.847,.103)).r;
      base*=.69+water*.434+ripple*.216;
      emissive=base*base*(.141+.29*ripple);
    }
    if(opt==-26.){
      float wave=texture2D(uFields,uv*vec2(.272,.643)+vec2(0.,uTime*.051)).a;
      base=base*(.761+.514*wave)+.137*vec3(.389,.529,.671);
      polish=.257;
    }
    if(opt==-29.){
      // Two panoramic relief registers occupy the first half of the
      // hall sheet. Use patina luminance as a small-scale height field
      // so that silver highlights travel as the pilot rounds the stairs.
      vec2 st=vec2(.003+.994*clamp(uv.x,0.,1.),.25*fr+.005+.239*clamp(uv.y,0.,1.));
      vec2 dx=dFdx(uv)*vec2(.994,.239),dy=dFdy(uv)*vec2(.994,.239);
      vec3 panel=textureGrad(uHallArt,st,dx,dy).rgb;
      vec2 px=1./vec2(textureSize(uHallArt,0));
      float l=textureGrad(uHallArt,st-vec2(px.x,0.),dx,dy).g;
      float r=textureGrad(uHallArt,st+vec2(px.x,0.),dx,dy).g;
      float t=textureGrad(uHallArt,st-vec2(0.,px.y),dx,dy).g;
      float b=textureGrad(uHallArt,st+vec2(0.,px.y),dx,dy).g;
      n=normalize(n+vec3(n.z,0.,-n.x)*(l-r)*.798+vec3(0.,(b-t)*.763,0.));
      base=panel*vec3(.926,1.053,1.091);
      vec3 lamp=normalize(vec3(-.398,.767,.482));
      float glint=pow(max(0.,dot(reflect(rd,n),lamp)),16.);
      emissive=base*base*(.394+.478*sat(dot(n,lamp)))+vec3(.61,.874,1.)*glint*.218;
      polish=.286;rough=.463;
    }
    if(opt==-28.){
      // Overlapping lights on folded stage velvet. The local metres
      // stay fixed on the cloth, the sheen depends on viewing angle.
      float height=smoothstep(.0,8.8,uv.y);
      float beam=(fract(uv.x/1.753+.5)-.5)*2.;
      float fall=exp(-beam*beam*(1.21+4.31*height*height));
      float angle=max(0.,dot(n,normalize(vec3(-.146,.274,-.941))));
      float velvet=pow(1.-clamp(abs(dot(n,rd)),0.,1.),2.);
      vec3 wash=mix(vec3(.384,.441,.822),vec3(.694,.803,1.),height);
      emissive=wash*(.014+height*height*(.12+.42*fall))*(.104+.781*angle+.172*velvet);
      base*=.563+.347*angle+.198*velvet;
    }
    if(opt==-27.){
      vec3 image=texture2D(uOrtho,uv).rgb;
      float nd=dot(n,normalize(vec3(.645,.469,.331)));
      float hillside=.841+.433*nd;
      base=(image*.971+vec3(.039,.057,.022))*hillside;
      emissive=base*base*.419;
    }
    #endif
    if(opt==8.){
      // The back of a bookcase lies behind each row. Individual
      // paper, cloth and foil spines vary within a 35 cm opening.
      vec2 st=uv*vec2(22.63,2.89017);
      vec2 cell=floor(st)+vec2(43.7,83.1)*fr;
      float id=hash12(cell);
      float height=.56+.402*hash12(cell.yx+6.);
      vec3 cover=mix(vec3(.157,.157,.166),vec3(.663,.196,.099),smoothstep(.25,.34,id));
      cover=mix(cover,vec3(.134,.334,.372),smoothstep(.486,.522,id));
      cover=mix(cover,vec3(.81,.606,.266),smoothstep(.694,.74,id));
      cover=mix(cover,vec3(.926,.891,.761),smoothstep(.784,.81,id));
      float t=fract(st.y);
      float title=(1.-smoothstep(.014,.06,abs(t-height*.693)))*(1.-rule(st.x,.128));
      cover=mix(cover,vec3(.937,.83,.591),title*.73);
      cover*=1.-.45*rule(st.x,.069);
      float head=1.-smoothstep(height-.06,height,t);
      cover=mix(vec3(.096,.078,.067),cover,head*(.7+.37*t));
      base=mix(cover,vec3(.273,.194,.137),smoothstep(.6,2.4,fwidth(st.x))*.43);
    }
    #ifdef ROOM_FLUX
      base*=opt==0.?(.952+.096*grain.a):(.81+.38*grain.a);
    #else
      base*=.81+.38*grain.a;
    #endif
    polish=.1;
  }else if(k==6.){
    bool asphalt=opt<0.;
    vec2 paving=planar/abs(opt);
    vec3 stone=texture2D(uPaving,paving*.33).rgb;
    base*=.46+.87*stone+.13*grain.a;
    float joint=max(rule(paving.x,.009),rule(paving.y,.009));
    if(asphalt){
      vec4 fine=texture2D(uFields,paving*.171);
      float track=(1.-smoothstep(.192,.828,abs(fract((planar.y+.434)*.0572)-.5)*6.));
      float repair=smoothstep(.568,.589,fine.r*.266+grain.b*.543+.191*stone.x);
      base*=vec3(.885,.959,1.032)*(.781+.379*fine.g+.216*(grain.a-.4)-.069*track-.121*repair);
      joint=0.;
    }
    base*=1.-joint*.216;
    mirror=uWet*.25;
    polish=.09+uWet*.5;
    rough=.76;
    if(washMode<8.&&uWet>.02&&uPuddle>0.&&n.y>.82){
      vec4 h=texture2D(uFields,planar*.01471);
      pool=smoothstep(.414,.576,.721*h.a+.173*grain.g+.106*stone.b+.214*(uWet-.941));
      pool*=1.-.36*joint;
      vec2 drops=texture2D(uFields,planar*.193+uTime*vec2(.011,.021)*uRain).ba-.5;
      vec2 bumps=(grain.rg-.49)*mix(.166,.034,pool)+drops*(.063+.106*uRain-.047*pool);
      n=normalize(n+vec3(bumps.x,0.,bumps.y)*(1.-smoothstep(42.,176.,d)));
      float angle=pow(sat(1.+dot(rd,n)),4.);
      mirror=uWet*(.031+.107*pool+angle*(.273+.431*pool));
      polish=.071+uWet*(.119+.631*pool);
      rough=.741-.62*pool;
      base*=1.-uWet*(.071+.241*pool);
    }
  }else if(k==15.){
    // These batches have no lettering. Reuse the same texture slot
    // and the compiled program for the double gates and perimeter walls.
    if(opt<20.){
      vec2 st=vec2(uv.x,1.-uv.y);
      vec2 origin,size;
      if(opt<4.){
        st.x+=fr;
        origin=vec2(.5,opt*.25);
        size=vec2(.5,.25);
      }else{
        origin=vec2(mod(opt-4.,3.)/6.,floor((opt-4.)/3.)/3.);
        size=vec2(1./6.,1./3.);
      }
      vec2 sampleAt=vec2(opt<4.?fract(st.x):sat(st.x),sat(st.y));
      vec2 margin=vec2(.00157,.0039);
      vec2 tc=origin+margin+sampleAt*(size-2.*margin);
      vec3 sheet=textureGrad(uLetters,tc,dFdx(st)*size*uFacadePitch,dFdy(st)*size*uFacadePitch).rgb;
      float wear=.84+.27*grain.a;
      base=sheet*mix(vec3(1.),base,.53)*wear;
      if(opt==0.||opt>=4.){
        polish=.16+.13*grain.a;
        rough=.42;
        mirror=.035+.084*uWet;
      }
      ao=.48+.52*smoothstep(-.029,.522,uv.y);
    }else{
      float fold=sin(uv.x*24.+2.*uv.y+fr*13.)*.128+sin(uv.x*13.-uv.y*1.4)*.114;
      if(opt==20.||opt==22.){
        float hem=1.-smoothstep(.021,.049,abs(uv.y-.14));
        vec2 band=abs(vec2(fract(uv.x*6.)-.5,uv.y-.24));
        float diamond=1.-smoothstep(.01,.028,abs(band.x*.21+band.y-.081));
        base=mix(base,vec3(.882,.577,.166),max(hem,diamond));
      }
      base*=.95+fold+.131*grain.a;
    }
  }else if(k==7.){
    vec2 origin=vec2(mod(opt,8.),floor(opt*.125));
    vec2 t=(origin+clamp(uv,0.,1.)*.98+.01)*vec2(.125,1./52.);
    vec4 art=texture2D(uLetters,t);
    base=art.rgb;
    if(opt>=136.&&opt<140.){
      vec3 metalPlate=opt<138.?vec3(.625,.57,.471):vec3(.725,.731,.696);
      base=mix(vec3(.206,.204,.192),metalPlate,smoothstep(.149,.785,art.g));
      base*=.841+.288*grain.a;
      polish=.22;
    }
    emissive=base*base*fr*(.14+1.9*uLighting);
    ao=1.18;
  }else if(k==10.){
    float elapsed=mod(uTime+fr*23.,46.);
    float phase=elapsed<18.?2.:elapsed<21.?1.:0.;
    float activeLamp=1.-step(.25,abs(phase-opt));
    emissive=base*base*activeLamp*(4.8+uLighting);
    base*=.22+.22*activeLamp;
  }else if(k==11.){
    vec2 p=uv*2.-1.;
    float r=length(p);
    float angle=atan(p.x,-p.y);
    float dial=step(.81,r)*rule(angle*1.909859,.047);
    float mm=uHour*6.283185;
    float hh=mm/12.;
    float minutes=trim(sin(angle-mm)*r,.029)*step(0.,cos(angle-mm))*step(r,.752);
    float hours=trim(sin(angle-hh)*r,.052)*step(0.,cos(angle-hh))*step(r,.542);
    float ink=max(max(dial,step(r,.083)),max(minutes,hours));
    base=mix(base,vec3(.079,.063,.042),ink);
    emissive=uLighting*base*vec3(.88,.73,.52);
  }else if(k==14.){
    float state=uBoarding[int(opt)];
    base=state>1.5?vec3(.08,1.,.57):state>.5?vec3(1.,.443,.04):vec3(.07,.21,.25);
    emissive=base*(state>.5&&state<1.5?1.55+sin(uTime*7.):1.416);
  }else if(k==12.){
    // Pierced brass sun wheels in the Adwa colonnade. Keep the shadow of
    // the recess when the filigree falls below a pixel.
    vec2 p=uv*2.-1.;
    float r=length(p),a=atan(p.y,p.x);
    float disk=1.-smoothstep(.689,.73,r);
    float tooth=1.-smoothstep(.02,.058,abs(r-.755-.084*cos(12.*a)));
    float rim=max(trim(r-.538,.041),trim(r-.213,.022));
    float beam=rule(a*1.90986,.113);
    float spokes=rule(a*3.81972,.12);
    float stars=max(max(tooth,rim),mix(beam,spokes,step(.53,r))*disk);
    float deep=mix(.33*(1.-step(.72,r)),disk*(1.-stars),1.-smoothstep(.03,.18,(fwidth(r)*uFacadePitch)));
    base*=1.-.84*deep+.27*stars;
    polish=.31+.48*stars;rough=.41;
    emissive=base*base*(.79+stars*.81)*uLighting;
  }else if(k==13.){
    vec2 p=uv*vec2(14.,.84);
    vec4 a=texture2D(uFields,p+vec2(.0,-uTime*.33));
    vec4 b=texture2D(uFields,p*vec2(.325,.19)-vec2(.0,uTime*.144));
    float water=a.b*.41+.95*b.a;
    float white=(1.-smoothstep(.0,.17,1.-uv.y))*a.a+smoothstep(.81,1.26,water)*.57;
    base=mix(base*.63,vec3(.83,.918,.934),white);
    emissive=uLighting*mix(vec3(.036,.144,1.82),vec3(.01,1.42,2.41),white)*water*water;
    polish=.42;rough=.242;mirror=.18;
  }else if(k==8.){
    if(opt!=3.&&n.y>.701){
      vec3 liquid=builtWater(vWorld,rd,d,uv,base,opt);
      gl_FragColor=display(haze(liquid,rd,d,vWorld.y));
      return;
    }
    // Water turns over the sill. Gravity stretches the falling film
    // into jets. A turbulent white band is confined to the plunge line.
    vec2 sheet=vec2(uv.x*.241,(uv.y+uTime*2.47)*.107);
    vec3 drops=texture2D(uFields,sheet).rgb;
    vec3 threads=texture2D(uFields,sheet*vec2(3.739,.482)+vec2(0.,uTime*.053)).rag;
    float bubbly=1.-smoothstep(-.769,-.415,uv.y+(threads.x-.5)*.233);
    base*=.693+.386*drops.r;
    base=mix(base,vec3(.808,.91,.886),sat(.333*threads.b+bubbly*(.61+.27*threads.g)));
    n=normalize(n+vec3(drops.r-.5,threads.b-.5,drops.g-.5)*.415);
    rough=.213;mirror=.143;polish=.33;
  }
  if(uLighting>.001&&n.y>.48&&k!=8.&&abs(vWorld.x+56.)<204.&&abs(vWorld.z+4929.)<164.){
    vec2 p=vWorld.xz-vec2(60.,-4929.);
    float d1=length(p+vec2(399.,0.));
    float edge=abs(d1-245.);
    float outer=abs(length(p)-128.);
    float pools=exp(-.128*edge)*(1.-smoothstep(61.,83.,abs(p.y)))*(.68+.31*cos(.442*p.y));
    float rim=exp(-.116*outer)*(.64+.36*cos(.35*p.y));
    float bowl=(1.-smoothstep(8.,43.,abs(d1-219.)))*(1.-smoothstep(42.,74.,abs(p.y)));
    float cone=exp(-.049*abs(length(p)-29.));
    emissive+=base*uLighting*(vec3(1.,.65,.26)*(.31*pools+.26*rim+.15*bowl)+cone*vec3(.13,.17,.29));
  }
  #ifdef INTERIOR_FIELD
    // Look up exposure on the occupied side of each wall, away from
    // the material itself. Soft window light and lamp light are separate
    // so the same room can follow a storm or a completely dark night.
    vec3 size=vec3(textureSize(uAccessField,0));
    vec3 cell=(vWorld-uRoomGrid.xyz)/uRoomGrid.w;
    float openAir=texture(uAccessField,(cell+n*1.59)/size).r;
    vec4 nearSample=texture(uAccessField,(cell+n*.91)/size);
    float nearAir=nearSample.r;
    float ambient=.271+.772*smoothstep(.16,.816,openAir*.735+nearAir*.265);
    vec3 ref=reflect(rd,n);
    vec3 diffuse=vec3(.144,.116,.086)+vec3(.122,.141,.168)*uDay;
    diffuse*=.86+.15*n.y;
    diffuse+=uHall*vec3(.17,.147,.127)*(.79+.66*uDay);
    vec3 shineRoom=vec3(0.);
    #ifdef ROOM_FLUX
      float up=nearSample.a*2.-1.;
      vec3 lamp=nearSample.g*vec3(.957,.783,.608)*(.384+.33*uLighting);
      vec3 sun=nearSample.b*vec3(.721,.828,1.)*(.051+.565*uDay);
      float irradiance=.419+.417*up*n.y;
      diffuse+=(lamp+sun)*irradiance;
      shineRoom=polish*(lamp+sun)*(.173+.73*max(0.,up*ref.y));
    #else
    for(int j=0;j<8;j++){
      vec4 src=uRoomSource[j];
      if(src.w==0.)break;
      vec3 to=src.xyz-vWorld;
      float r2=dot(to,to);
      vec3 L=to*inversesqrt(max(.001,r2));
      bool window=src.w<0.;
      vec3 hue=window?vec3(1.,1.012,1.089)*(.047+1.432*uDay):vec3(1.,.738,.422)*(.89+.479*uLighting);
      vec3 energy=hue*(abs(src.w)/(1.+r2*(window?.238:.348)));
      float hit=max(0.,dot(L,n));
      diffuse+=energy*(.17+.847*hit);
      float cone=max(0.,dot(ref,L));
      float spot=pow(cone,mix(97.,12.,rough));
      shineRoom+=energy*hit*spot*polish;
    }
    #endif
    #ifdef ROOM_FLUX
      if(uHall>1.5){
        float film=.61+.34*cos((uTime-42.)*.04759989);
        vec3 spill=mix(vec3(.058,.063,.114),vec3(.117,.211,.414),film);
        diffuse*=spill*(.744+.375*n.y);
        shineRoom*=.412;
      }
    #endif
    vec3 lit=base*base*ambient*diffuse+.42*shineRoom*ambient;
    if(uMirrorPlane.y<0.&&vWorld.y<uMirrorPlane.x+.037)discard;
    bool textile=k==5.&&((opt<=18.&&opt!=-32.&&opt!=-33.)||(opt>=64.&&opt<68.));
    if(!textile&&uMirrorPlane.y>0.&&n.y>.971&&abs(vWorld.y-uMirrorPlane.x)<.032){
      vec4 q=uMirrorView*vec4(vWorld,1.);
      vec2 st=q.xy/max(.001,q.w)*.5+.5;
      if(all(lessThan(abs(st-.5),vec2(.496)))){
        vec2 pitch=uMirrorPlane.zw*vec2(1.09,1.32);
        vec4 frame=texture2D(uMirrorImage,st)*.36;
        frame+=.16*texture2D(uMirrorImage,st+pitch);
        frame+=.16*texture2D(uMirrorImage,st-pitch);
        frame+=.16*texture2D(uMirrorImage,st+vec2(pitch.x,-pitch.y));
        frame+=.16*texture2D(uMirrorImage,st+vec2(-pitch.x,pitch.y));
        vec3 reflection=unmapDisplay(frame.rgb/max(.14,frame.a))*frame.a;
        reflection+=(1.-frame.a)*(.061+.748*uDay)*vec3(.542,.674,.79);
        float fresnel=.421+.735*pow(sat(1.+rd.y),2.);
        float fade=1.-smoothstep(.433,.496,max(abs(st.x-.5),abs(st.y-.5)));
        lit=mix(lit,reflection,fade*fresnel*ambient*uMirrorPlane.y*(.896+.172*grain.a));
      }
    }
    #ifdef ROOM_FLUX
    if(k==5.&&opt==-24.){
      if(uGlassId==fr){
        vec3 image=unmapDisplay(texture2D(uSilver,1.-uv).rgb);
        lit=.077*lit+image*vec3(.897,.928,.92);
      }else{
        lit=mix(lit,vec3(.396,.424,.465)*(.31+.65*uDay),.592+.328*uv.y);
      }
    }
    if(k==5.&&opt==-23.){
      vec2 p=clamp(uv,0.,1.);
      if(fr>=0.)p.x=(p.x+fr)/3.;
      vec3 jewel=texture2D(uHallArt,p).rgb;
      lit=jewel*jewel*(.72+uDay*1.41)*(.84+.34*grain.a);
      lit+=pow(1.-abs(dot(n,rd)),4.)*.091*vec3(.811,.892,1.);
    }else if(uFrontage.w<0.&&uSun.y>.051&&n.y>.65){
      // Find the first of eight vertical planes hit by a ray toward
      // the sun. Four are the axis-aligned square, four a second square
      // turned by 45 degrees. The same arch mask fits every aperture.
      vec2 p=vWorld.xz-uWindow.xz;
      mat2 diagonal=mat2(.70710678,-.70710678,.70710678,.70710678);
      vec4 origin=vec4(p,diagonal*p);
      vec4 ray=vec4(uSun.xz,diagonal*uSun.xz);
      vec4 times=(uWindow.w-origin*sign(ray))/max(vec4(.0001),abs(ray));
      float t0=min(times.x,times.y),t1=min(times.z,times.w);
      float t=min(t0,t1);
      float height=vWorld.y-uWindow.y+t*uSun.y-uFrontage.y;
      if(t>0.&&t< -uFrontage.w&&height>0.&&height<5.161){
        vec4 hit=origin+t*ray;
        float x=abs(t0<t1?(times.x<times.y?hit.y:hit.x):(times.z<times.w?hit.w:hit.z));
        bool centre=x<uFrontage.x*.5;
        x-=centre?0.:uFrontage.x;
        float r=uFrontage.z*.5;
        float a=height-4.1525;
        float edge=r-length(vec2(x,max(a,0.)));
        if(edge>0.&&(!centre||t1<t0)){
          vec2 unit=vec2(.5+x/uFrontage.z,a>0.?1.-a/r:1.-fract(height/1.384167));
          vec2 st=.25*(vec2(centre?1.:0.,2.)+.015+.97*unit);
          vec3 stained=textureLod(uHallArt,st,clamp(.64+log2(.58*t+.92),1.,4.3)).rgb;
          float seam=smoothstep(.011,.076,abs(x))*smoothstep(.008,.053,min(unit.y,1.-unit.y));
          float sun=smoothstep(.057,.373,uSun.y)*(1.-.862*uCloud);
          float fade=1.-smoothstep(-uFrontage.w*.71,-uFrontage.w,t);
          lit+=mix(base*base,base,.48)*stained*stained*2.85*sun*seam*fade*smoothstep(0.,.104,edge);
        }
      }
    }else if(uFrontage.w>0.&&n.y>.71){
      // Project the real sun vector back to the leaded glazing. In the
      // afternoon the bands move across the foyer and its furnishings.
      vec2 front=vec2(-uFrontage.y,uFrontage.x);
      float facing=dot(uSun.xz,front);
      float d=dot(uWindow.xz-vWorld.xz,front);
      if(facing>.08&&d>0.&&d<uFrontage.w){
        vec3 stamp=vWorld+uSun*(d/facing)-uWindow.xyz;
        vec2 q=vec2(.5-dot(stamp.xz,uFrontage.xy)/uFrontage.z,.5-stamp.y/uWindow.w);
        if(all(lessThan(abs(q-.5),vec2(.499)))){
          vec3 stained=textureLod(uHallArt,q,clamp(1.346+log2(.773*d+.679),1.45,5.8)).rgb;
          float seam=smoothstep(.017,.046,abs(fract(q.x*3.+.5)-.5));
          float sky=facing*smoothstep(.025,.213,uSun.y)*(1.-.829*uCloud);
          float fade=1.-smoothstep(uFrontage.w*.72,uFrontage.w,d);
          lit+=base*base*stained*stained*sky*2.43*seam*fade;
        }
      }
    }
    #endif
    gl_FragColor=display(haze(lit+emissive,rd,d,vWorld.y));
    return;
  #else
  float visibility=cloudLight(vWorld)*castLight(vWorld,n);
  // Flagged surfaces are sheltered. Daylight and artificial light blend
  // on a warm bounce from the timber, plaster and soft furnishings.
  float indoor=step(7.5,washMode);
  float wet=sat(n.y+.3)*uWet*(1.-indoor);
  if(indoor>.5){
    washMode-=8.;
    mirror*=.027;
    pool=0.;
    visibility*=.46;
    emissive+=base*base*vec3(.96,.818,.67)*(.291+.156*n.y+.086*uLighting+.074*uDay);
  }
  float access=skyAccess(vWorld.xz+n.xz*3.38,vWorld.y-landAt(vWorld.xz));
  vec3 color=illuminate(base*(1.-.17*wet),n,ao*access,visibility);
  color+=lampsAt(vWorld,n,rd,length(vWorld-cameraPosition),base,.032+wet*.27)*ao;
  if(mirror>.004){
    float fresnel=pow(sat(1.+dot(n,rd)),4.);
    vec3 env=outside(rd,n,uv.y);
    if(k==6.&&n.y>.82&&uPuddle>0.){
      env=shine(vWorld,n,rd,d,pool,mirror,sky(reflect(rd,n))*(.33+.67*visibility));
      fresnel=0.;
    }else if(mirror>.21)env=traceDistrict(vWorld,reflect(rd,n),n,d,env);
    vec3 hue=k==2.||k==9.?mix(vec3(.38,.47,.55)+.46*tint(vStyle.y),vec3(1.),fresnel):mix(vec3(.64)+base*.38,vec3(1.),fresnel);
    color=mix(color,env*hue,sat(mirror*(1.+fresnel*.62)));
  }
  float spec=pow(max(0.,dot(n,normalize(uSun-rd))),mix(580.,24.,rough));
  if(washMode>0.&&uLighting>.0){
    vec3 rig=normalize(vec3(-.56,-.64,.46));
    float fall=.17+.63*max(0.,dot(n,rig))+.35*max(0.,dot(n,vec3(.69,-.62,-.376)));
    vec3 flood=washMode==2.?vec3(.59,.514,.402):vec3(1.46,.901,.455);
    float glint=polish*pow(max(0.,dot(n,normalize(rig-rd))),51.);
    if(washMode==3.){
      float aim=.55+.45*max(n.y,0.);
      float localized=1.-.28*smoothstep(0.,38.,abs(uv.y));
      emissive+=uLighting*vec3(.74,.838,.96)*(base*base*aim*localized);
    }else emissive+=uLighting*flood*(base*base*fall+.69*glint);
  }
  color+=spec*polish*visibility*uLight*mix(vec3(2.1),base*3.5,float(k==1.));
  gl_FragColor=display(haze(color+emissive,rd,d,vWorld.y));
  #endif
}
