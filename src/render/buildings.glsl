uniform float uFacadePitch;
uniform sampler2D uHomes,uLow,uShops,uOffices,uRoofs;
varying vec3 vWorld, vNormal;
varying vec2 vUv;
flat varying vec4 vStyle;

float line(float uv,float width){
  return stripAA(uv,width,(fwidth(uv)*uFacadePitch));
}
vec3 rowTexture(sampler2D sheet,vec2 st,float row){
  vec2 at=vec2(st.x,(row+.012+sat(st.y)*.976)*.25);
  return textureGrad(sheet,at,dFdx(st)*uFacadePitch*vec2(1.,.25),dFdy(st)*uFacadePitch*vec2(1.,.25)).rgb;
}
vec3 facade(sampler2D atlas,vec2 st,float k){
  vec2 origin=vec2(mod(k,2.),floor(k*.5))*.5;
  vec2 uv=origin+fract(st)*.489+.005;
  return textureGrad(atlas,uv,dFdx(st)*uFacadePitch*.49,dFdy(st)*uFacadePitch*.49).rgb;
}
vec3 reflection(vec3 rd,vec3 n,float seed){
  vec3 ref=reflect(rd,n);
  vec2 uv=weatherUV(vWorld.xz+ref.xz*1100./max(abs(ref.y),.1));
  float puff=texture2D(uFields,uv).r;
  vec3 cloud=mix(sky(ref),uHorizon,smoothstep(.51,.98,puff)*uCloud);
  vec2 aim=ref.xz*(400./max(.1,abs(ref.y)));
  vec3 street=texture2D(uOrtho,(vWorld.xz+aim)*.000020345+.5).rgb;
  float az=atan(ref.z,ref.x);
  float wall=mix(.025,.24,hash12(vec2(floor(az*19.),.43)))-min(.216,vUv.y*.00179);
  float windows=hash12(vec2(floor(az*154.),floor(ref.y*92.)));
  vec3 silhouette=mix(vec3(.10,.15,.22),street*street,.58)*(.18+.82*uDay)*(.67+windows*.45);
  silhouette+=vec3(.091,.049,.019)*step(.86,windows)*uLighting;
  return mix(silhouette,cloud,smoothstep(wall-.018,wall+.018,ref.y));
}
void main(){
  vec3 v=vWorld-cameraPosition;
  float dist=length(v);
  vec3 rd=v/dist,n=normalize(vNormal);
  float kind=vStyle.x,roof=vStyle.y,seed=vStyle.z,H=vStyle.w;
  float house=floor(seed/256.);
  if(kind<4.)seed=mod(seed,256.);
  float k=fract(seed*.3179);
  float j=fract(seed*.8127);
  float shadow=cloudLight(vWorld)*castLight(vWorld,n);
  vec3 base=vec3(.6);
  vec3 emissive=vec3(0.);
  float ao=1.;
  float reflectivity=0.;
  float window=0.;
  float spec=0.;
  #ifndef BLOCK_INSTANCES
  if(kind==14.||kind==15.){
    float dirt=texture2D(uFields,vWorld.xz*.026+vWorld.y*.018).a;
    float strip=texture2D(uFields,vec2(vUv.x*.04,vUv.y*.003)).a;
    float age=.714+.29*dirt+.18*strip;
    base=mix(vec3(.43,.401,.36),vec3(.736,.728,.659),j)*age;
    if(kind==15.){
      float seam=line(vUv.y*6.24,.126);
      base=mix(vec3(.082,.111,.115),vec3(.094,.239,.248),step(.623,j))*age;
      if(n.y<.4)base*=1.-.44*seam;
      spec=.176;
    }else if(roof==3.){
      float vent=1.-max(line(vUv.x*.87,.058),line(vUv.y*1.52,.052));
      float grille=line(vUv.y*8.1,.178);
      base=mix(base,vec3(.154,.201,.204)*age*(1.+.86*grille),vent);
      spec=.081;
    }else if(roof==4.){
      float edges=max(line(vUv.x*.925,.014),line(vUv.y*.556,.009));
      float hash=hash12(floor(vUv*vec2(.925,.556))+seed);
      float cell=max(line(vUv.x*5.55,.027),line(vUv.y*5.56,.022));
      base=vec3(.061,.116,.185)*(.81+hash*.49)+.096*cell;
      base=mix(base,vec3(.673,.637,.575),edges);
      reflectivity=.081+.051*k;spec=.352;
    }else if(roof==5.||roof==6.){
      base=vec3(.427,.452,.446)*age;
      if(n.y<.5&&roof==5.)base*=.29+.71*line(vUv.y*7.6,.16);
      spec=.119;
    }else if(roof==1.){
      base*=1.-.106*line(vUv.y*3.025,.036);
    }
    ao=.53+.47*smoothstep(-.03,.64,vUv.y+n.y);
  }else
  #endif
  if(n.y>.58){
    vec2 p=vWorld.xz;
    float grain=texture2D(uFields,p*.006+seed).a;
    float scan=texture2D(uFields,p*.04).b;
    if(roof<.5){
      base=mix(vec3(.36,.35,.34),vec3(.69,.68,.64),k);
      base*=.74+.31*grain+.18*scan;
      float grid=max(line(p.x*.155,.005),line(p.y*.155,.005));
      base*=1.-.13*grid;
      spec=.035;
    }else{
      base=mix(vec3(.34,.355,.37),vec3(.74,.745,.72),k);
      if(roof==2.)base=mix(vec3(.35,.175,.113),vec3(.647,.324,.185),k);
      if(roof==3.)base=mix(vec3(.17,.31,.33),vec3(.31,.59,.67),j);
      if(roof==4.)base=mix(vec3(.29,.195,.15),vec3(.64,.48,.39),k);
      if(roof==5.)base=mix(vec3(.38,.42,.46),vec3(.77,.8,.81),k);
      vec2 uv=p+seed;
      float tin=uv.x*4. + uv.y*1.06;
      #ifndef BLOCK_INSTANCES
      if(n.y<.9998){uv=vUv+.12*seed;tin=uv.x*4.42;}
      #endif
      base*=.7+.4*grain+.18*scan+.1*sin(tin*6.283)*(1.-smoothstep(.16,.5,(fwidth(tin)*uFacadePitch)));
      base*=1.-.15*max(line(uv.x*.78,.014),line(uv.y*.32,.006));
      spec=.16;
    }
    if(kind<14.){
      vec2 st=p*.066+seed;
      #ifndef BLOCK_INSTANCES
      if(roof>.5&&n.y<.9998)st=vUv*.118+.19*k;
      #endif
      float tile=roof<.5?0.:roof==2.?2.:1.;
      #ifdef BLOCK_INSTANCES
      // Only distant cells need the photographic panel pattern. Nearby
      // service equipment follows the roof outline in three dimensions.
      if(roof<.5&&H>14.&&j>.73)tile=3.;
      #endif
      vec3 patina=facade(uRoofs,st,tile);
      if(tile==1.&&roof>2.)patina*=roof==3.?vec3(.47,.81,.88):roof==4.?vec3(1.,.74,.53):vec3(.91,1.,1.11);
      if(tile==0.)patina*=vec3(.87,.965,1.026);
      base=mix(base,patina*(.71+.403*k),tile==3.?.79:.666);
    }
    reflectivity=uWet*.105;
    base*=1.-uWet*.18;
  }else{
    float floors=max(1.,floor(H/3.45+.46));
    float baseLevel=max(0.,-roof);
    float level=vUv.y*floors/max(H,.01)+baseLevel;
    vec2 bay=vec2(vUv.x/3.1,level);
    vec2 suite=bay;
    float unit=3.1;
    vec2 pixel=(fwidth(bay)*uFacadePitch);
    float random=hash12(floor(bay)+seed);
    float tenant=hash12(floor(vec2(bay.x*.364,level))+seed*.94);
    float lightsOut=hash12(vec2(floor(level),seed*.435));
    float occupation=step(.621,random*.31+tenant*.38+lightsOut*.31);
    float lit=mix(occupation,.21,smoothstep(.76,2.35,max(pixel.x,pixel.y)));
    float light=lit*uLighting;
    vec3 lum=mix(vec3(1.13,.55,.197),vec3(.74,.883,1.04),step(.74,random*.54+lightsOut*.46));
    ao=baseLevel>0.?.76+.24*smoothstep(.0,1.48,vUv.y):.32+.68*smoothstep(-.25,min(10.,.6*H),vUv.y);
    if(kind<4.){
      // Both detail levels pack the fitted frontage into a single
      // 12 m reference span. Preserve true derivatives through the seam.
      bool upper=house>=8.;
      float height=upper?.25:.125;
      vec2 tile=vec2(upper?.5:0.,upper?(house-8.)*.25:house*.125);
      float total=upper?min(H,6.94):min(H,2.76);
      vec2 st=vec2(vUv.x/12.,1.-vUv.y/total);
      vec2 size=vec2(.496,height-.0038);
      vec2 at=tile+.0019+size*vec2(fract(st.x),sat(st.y));
      base=textureGrad(uLow,at,dFdx(st)*size*uFacadePitch,dFdy(st)*size*uFacadePitch).rgb;
      base*=mix(vec3(.85,.81,.73),vec3(1.,1.06,1.17),j);
      if(vUv.y>total&&H>7.3)base=facade(uHomes,vec2(bay.x,-level)*.25,2.);
      float plinth=1.-smoothstep(-.013,.028,vUv.y);
      base=mix(base,vec3(.37,.34,.3)*(1.-.27*line(vUv.y*3.7,.024)),plinth);
      float bracket=abs(fract(st.x)-.5);
      float glazing=1.-smoothstep(.118,.149,abs(bracket-.292));
      if(upper&&house!=10.)glazing=max(glazing,(1.-smoothstep(.06,.112,bracket))*step(1.,level));
      float cut=step(.255,fract(level))*(1.-step(.942,fract(level)));
      float shine=smoothstep(-.012,.119,base.b-base.r+.041);
      float grey=1.-smoothstep(.39,.69,base.r);
      window=(1.-plinth)*grey*shine*glazing*cut*float(house!=1.);
      reflectivity=.079*window;
      spec=.31*window;
      emissive=window*light*lum*.73;
      #ifndef BLOCK_INSTANCES
      if(roof>.5&&vUv.y>H){
        float joint=line(vUv.x*4.4,.054);
        float dark=.72+.28*smoothstep(.0,.36,vUv.y-H);
        vec3 board=mix(vec3(.37,.359,.33),vec3(.665,.631,.546),k);
        base=board*dark*(.89+.15*j-.23*joint);
        emissive=vec3(0.);reflectivity=0.;spec=.083;
      }
      #endif
    }else if((level<1. && kind<14. && (kind>=7. || mod(seed,4.)<1.))||kind==12.){
      base=rowTexture(uShops,vec2(vUv.x/15.,1.-level),kind==12.?mod(seed,2.):kind>=7.?2.:3.);
      emissive=(base*base+vec3(.025))*uLighting*vec3(1.,.68,.4)*1.3;
      ao=.82;
    }else if((kind>=8.&&kind<11.&&mod(seed,5.)!=0.)||(kind==6.&&mod(seed,3.)==2.)){
      float variant=kind==8.?(j>.54?0.:3.):kind==9.?(k>.55?1.:2.):kind==6.?2.:mod(seed,4.);
      vec2 frame=vec2(vUv.x/(3.1+.67*k),-level)*.25;
      suite.x=4.*frame.x;unit=3.1+.67*k;
      vec3 sheet=facade(uOffices,frame,variant);
      float glassMask=smoothstep(.0,.115,sheet.b-sheet.r+.059)*(1.-smoothstep(.36,.61,sheet.r));
      float curtains=smoothstep(.025,.22,sheet.g);
      base=sheet*mix(vec3(.93,.86,.79),vec3(.94,1.,1.067),k);
      window=glassMask;
      reflectivity=glassMask*(.143+.15*j);
      spec=glassMask*.56;
      emissive=glassMask*lum*light*(.237+.361*random)*(.326+.674*curtains);
      float sill=1.-smoothstep(.0,.125,fract(-level));
      emissive+=glassMask*light*sill*lum*.31;
    }else if(kind<8.){
      base=facade(uHomes,(vec2(bay.x,-level)+vec2(floor(k*4.),floor(j*4.)))*.25,kind-4.);
      window=smoothstep(.01,.15,base.b-base.r+.05)*(1.-smoothstep(.36,.62,base.r));
      reflectivity=.19*window;
      emissive=window*light*lum*(.3+random*.46);
    }else if(kind<11.){
      float width=1.23+.51*k;
      vec2 panel=vec2(vUv.x/width,level),fw=pixel*vec2(3.1/width,1.);
      suite.x=panel.x/3.;unit=3.*width;
      float fx=stripAA(panel.x,.024,fw.x),fy=stripAA(panel.y,.017,fw.y);
      float frame=fx+fy-fx*fy;
      float belt=stripAA(level-.089,.096,fw.y);
      float row=stripAA(level*.166667,.035,fw.y*.166667);
      float fin=stripAA(panel.x*.25,.039,fw.x*.25);
      float casing=kind==8.?fin:kind==9.?max(belt*.67,row):max(row*.72,fin*.6);
      float pane=hash12(floor(panel)+seed);
      float upper=1.-smoothstep(0.,1.65,baseLevel+floors-level);
      vec3 tint=kind==9.?vec3(.319,.267,.212):kind==8.?vec3(.185,.31,.403):vec3(.147,.258,.274);
      vec3 edge=mix(vec3(.31,.337,.351),vec3(.74,.706,.63),j);
      float rim=stripAA(level-.81,.027,fw.y);
      float blinds=step(.74,random)*(1.-stripAA(level-.42,.204,fw.y));
      base=tint*(.625+.31*tenant+.26*lightsOut+.26*pane);
      base=mix(base,vec3(.59,.536,.44),.43*blinds);
      base=mix(base,edge*.51,belt*.67);
      base=mix(base,edge*.75,frame);
      base=mix(base,edge,casing);
      window=(1.-frame)*(1.-casing)*(1.-belt*.79);
      reflectivity=(.33+.199*k)*window*(1.-belt*.6);
      emissive=window*lum*light*(.22+.39*random+.27*rim)*(1.-belt)*(1.-.6*blinds);
      emissive+=uLighting*upper*rim*vec3(.967,.517,.24)*(.4+.57*k);
      spec=window*.65;
      float warp=(1.-smoothstep(.5,1.6,max(fw.x,fw.y)))*.019;
      n=normalize(n+warp*vec3(pane-.5,pane*.6+tenant*.4-.5,random-.5));
    }else{
      base=kind==11.?vec3(.59,.56,.51):kind==13.?vec3(.77,.69,.51):vec3(.54,.53,.5);
    }
    #ifndef BLOCK_INSTANCES
    float volume=window*glassRange(dist);
    if(volume>.016&&kind>=4.&&kind<11.){
      vec3 room=behindGlass(rd,n,suite,vec2(unit,H/floors),seed,kind<8.?1.:0.,j,max(pixel.x,pixel.y));
      float bright=.044+.247*uDay+light*1.363;
      base*=1.-volume*.56;
      emissive=emissive*(1.-.885*volume)+room*volume*bright;
    }
    #endif
    float wash=texture2D(uFields,vUv*vec2(.052,.004)+vec2(k,j)).a;
    float stain=texture2D(uFields,vUv*vec2(.004,.015)+j).b;
    base*=(.804+.318*k)*(.72+.34*wash+.216*stain);
    base*=.889+.111*smoothstep(-.14,min(3.8,.44*H),vUv.y);
  }
  float level=abs(n.y)>.52?H:vUv.y;
  float access=skyAccess(vWorld.xz+n.xz*4.68,max(0.,level));
  vec3 color=illuminate(base,n,ao*access,shadow);
  #ifndef BLOCK_INSTANCES
    color+=lampsAt(vWorld,n,rd,dist,base,spec*.3)*ao;
  #endif
  if(reflectivity>.005){
    float fresnel=pow(sat(1.+dot(n,rd)),4.);
    vec3 environment=reflection(rd,n,seed);
    if(reflectivity>.11)environment=traceDistrict(vWorld,reflect(rd,n),n,dist*1.22,environment);
    color=mix(color,environment*(.56+.44*access)*mix(vec3(.59,.73,.82),vec3(1.),fresnel),
           sat(reflectivity+min(.34,reflectivity)*fresnel));
  }
  vec3 halfVec=normalize(uSun-rd);
  float glint=pow(max(dot(n,halfVec),0.),mix(36.,220.,window));
  color+=uLight*glint*spec*shadow*2.25+emissive;
  gl_FragColor=display(haze(color,rd,dist,vWorld.y));
}
