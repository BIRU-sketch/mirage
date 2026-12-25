uniform sampler2D uAsphalt,uPaving,uSetts,uUnbound;
uniform vec3 uBanks;
varying vec2 vUv;
varying vec3 vWorld,vNormal;
flat varying vec4 vStyle;
float edge(float x,float width){
  float stepSize=min(.4,max(.01,fwidth(x)*.68));
  return 1.-smoothstep(width-stepSize,width+stepSize,abs(x));
}
void main(){
  vec3 r=vWorld-cameraPosition;
  float d=length(r);
  vec3 rd=r/d;
  vec3 gx=dFdx(vWorld),gy=dFdy(vWorld);
  vec3 n=normalize(cross(gx,gy));
  if(n.y<-.24)n=-n;
  float k=vStyle.x,w=vStyle.y,lanes=vStyle.z,flags=vStyle.w;
  float u=vUv.x,v=vUv.y,x=abs(u),border=w-x;
  vec2 tile=vWorld.xz;
  float wet=uWet;
  float noise=texture2D(uFields,tile*.0032).a;
  vec3 asphalt=texture2D(uAsphalt,tile*.115).rgb;
  vec3 paving=texture2D(uPaving,tile*.39).rgb;
  float small=1.-smoothstep(80.,980.,d);
  vec3 base=asphalt*vec3(.7,.759,.813)*(.76+noise*.5);
  float shadow=cloudLight(vWorld)*castLight(vWorld,n);
  vec3 lum=vec3(0.);
  float spec=.04;
  float rough=0.;
  float relief=0.;
  float finish=floor(flags*.0625);
  bool setts=finish==3.;
  bool loose=finish==5.||finish==6.||(finish==0.&&mod(floor(flags/4.),2.)>0.);
  if(k<6.){
    float lane=2.*w/lanes;
    float wheel=abs(fract((u+w)/lane)-.5)*lane;
    float rubber=1.-smoothstep(.07,.32,abs(wheel-.9));
    base*=1.-rubber*.19*small;
    base*=.91+.16*smoothstep(.1,1.,border);
    if(k>=3.){
      float borders=edge(border-.26,.095);
      float div=abs(fract((u+w)/lane+.5)-.5)*lane;
      float dash=edge(div,.075)*step(fract(v/8.),.47)*step(.72,border);
      float both=1.-step(1.5,mod(flags,4.));
      float median=edge(x-.11,.078)*both*step(1.5,lanes);
      float end=vNormal.x;
      float markings=smoothstep(3.4,4.1,end);
      float approach=step(20.,vNormal.y)*step(k,4.);
      float crosswalk=edge(end-1.92,1.12)*edge(mod(u,1.04)-.52,.21)*step(.24,border)*approach;
      float stopLine=edge(end-4.1,.181)*max(step(0.,u),step(1.5,mod(flags,4.)))*approach;
      float paint=max(max(dash,borders)*markings,max(crosswalk,stopLine));
      base=mix(base,vec3(.8,.79,.71),small*paint*(.72+noise*.23));
      base=mix(base,vec3(.93,.61,.21),small*median*markings);
      float glint=edge(border-.55,.08)*edge(mod(v,10.)-5.,.13);
      lum+=vec3(.88,.59,.22)*glint*uLighting;
    }
    // The street inventory carries the finish independently of class and
    // traffic direction. Real setts and aggregate include displacement
    // in alpha. Metre coordinates follow each bend in the road.
    if(setts||loose){
      vec2 street=vec2(u,v);
      vec2 uv=setts?mat2(.89,.46,-.46,.89)*street*.479:tile*.371;
      vec4 bed=setts?texture2D(uSetts,uv):texture2D(uUnbound,uv);
      float tone=dot(bed.rgb,vec3(.29,.58,.13));
      vec4 wear=texture2D(uFields,tile*.056);
      float sediment=smoothstep(.28,.71,wear.a*.76+.24*noise+.07*rubber);
      if(setts){
        // Rough split stone, packed fines in the joints and polishing
        // on the wheel tracks. Keep the terrace crossfall for reflection.
        float joint=1.-smoothstep(.46,.608,bed.a);
        vec3 stone=bed.rgb*vec3(.763,.774,.825);
        stone=mix(stone,vec3(tone)*vec3(.97,.951,.967),.224+.345*sediment);
        vec3 silt=vec3(.482,.398,.317)*(.61+.7*tone);
        base=mix(stone,silt,sediment*(.212+.496*joint));
        base*=.81+.21*noise+.11*wear.r-.155*joint+.063*rubber;
        relief=(bed.a-.62)*.061;
        spec=.126-.073*joint;
        wet*=.827;
      }else{
        // Hairline wheel ruts and variable compaction. Finer soil on
        // a walking route than on a gravel frontage.
        float fines=finish==5.?.79:.25;
        float edgeDust=1.-smoothstep(-.12,.63,border);
        vec3 grit=mix(bed.rgb*vec3(.96,1.11,1.25),vec3(.59,.483,.387)*(.32+tone*1.44),fines);
        float rut=1.-smoothstep(.067,.441,abs(wheel-.846));
        base=mix(grit,vec3(.612,.464,.35)*(.62+.67*tone),sediment*.48);
        base*=.814+.24*wear.g+.204*noise-(.076+.096*wear.a)*rut-.108*edgeDust;
        relief=(bed.a-.66)*mix(.062,.026,fines)-rut*.027;
        spec=.018;
        wet*=.783;
      }
    }else if(finish==2.||finish==4.||k<2.&&finish!=1.){
      // Cast slabs and rectangular paving blocks.
      vec2 unit=finish==4.?vec2(.237,.143):vec2(1.42,2.746);
      vec2 panel=vec2(u,v)/unit;
      if(finish==4.)panel.x+=step(.5,fract(panel.y*.5))*.5;
      float narrow=1.-smoothstep(.22,.83,max(fwidth(panel.x),fwidth(panel.y)));
      vec2 seam=abs(fract(panel+.5)-.5)*unit;
      float joint=edge(min(seam.x,seam.y),finish==4.?.0073:.012)*narrow;
      float grain=hash12(floor(panel));
      base=mix(asphalt*1.47,paving*vec3(.988,1.,1.057),.672)*(.85+.28*noise);
      base*=1.-.31*joint+(grain-.5)*narrow*(finish==4.?.19:.05);
      relief=-.016*joint;
      wet*=.74;
    }
    // Loose shoulders merge with the roadside rather than being
    // painted raised kerbs. A band of larger stones closes the setts.
    bool cheek=n.y<.35&&abs(border)<.037;
    if(k<=2.&&(setts||loose)){
      vec4 grit=texture2D(uUnbound,tile*.293);
      vec3 dust=grit.rgb*vec3(.876,.949,1.103)*(.813+.244*noise);
      float verge=1.-smoothstep(-.183,.246,border+.28*(grit.a-.64));
      if(setts){
        float joint=edge(abs(fract(v/.261+.5)-.5),.057);
        float band=step(-.174,border)*step(border,.122);
        vec3 end=vec3(.362,.353,.33)*(.66+.74*paving.g-.28*joint);
        float whole=smoothstep(.56,.716,grit.a)*.79+.21;
        base=mix(base,end,band*whole);
        relief=mix(relief,-.038*joint,band);
      }
      base=mix(base,dust,verge*(loose?.591:1.));
      base*=.78+.22*smoothstep(-.21,.431,border);
      relief+=.041*verge*(grit.a-.79);
    }else if(border<0.||cheek){
      if(vNormal.x<.05)discard;
      base=paving*vec3(1.04,1.04,1.13)*(.74+noise*.5);
      if(k==4. && w>4.2 && border>-1.61 && vNormal.z>2.3){
        float separator=step(-.427,border);
        float track=step(.46,-border);
        vec3 bike=mix(vec3(.078,.271,.219),vec3(.176,.326,.257),noise);
        base=mix(base,bike*(.52+asphalt.g*1.52),track);
        base=mix(base,vec3(.85,.839,.666),max(edge(border+1.55,.061),edge(border+.52,.054)));
        float arrows=edge(fract(v/24.)*24.-12.+abs(border+1.02),.092)*step(abs(border+1.02),.357);
        base=mix(base,vec3(.872,.883,.777),arrows);
      }
      if(k>=3.||!(setts||loose)){
        float curb=step(-.235,border);
        float stripe=step(.5,fract(v*.61));
        vec3 paint=mix(vec3(.131,.14,.15),vec3(.716,.71,.652),stripe);
        if(k<3.)paint=vec3(.529,.506,.461);
        float gap=edge(abs(fract(v*1.22+.5)-.5),.013);
        float age=smoothstep(.26,.73,paving.g+.37*noise-.161);
        paint=mix(vec3(.398,.367,.343),paint,.61+.36*age);
        vec3 kerb=paint*(.69+.62*paving.r-.36*gap)*(cheek?.78:1.);
        base=mix(base,kerb,curb);
        relief=-gap*.016*curb;
        if(curb<.5&&vNormal.z>1.){
          float seam=max(edge(fract(v/.699)-.5,.011),edge(fract((border+.235)/.531+.5)-.5,.016));
          float fade=1.-smoothstep(47.,136.,d);
          base*=1.-seam*fade*.32;
          relief-=seam*fade*.013;
        }
      }else{
        base*=vec3(.81,.768,.69);
        relief=0.;
      }
      wet*=.39;
    }
    if(!loose&&!setts&&border>=.0&&!cheek){
      // Drain channel at the foot of the kerb. Leave crossings open.
      float gutter=(1.-smoothstep(.057,.354,border))*smoothstep(.84,2.55,vNormal.x);
      base*=1.-.48*gutter;
      float cover=step(abs(border-.186),.159)*step(abs(mod(v,24.)-12.),.347);
      float gap=edge(fract(v*16.)-.5,.196);
      vec3 iron=vec3(.221,.201,.157)*(1.-.844*gap);
      float opening=cover*smoothstep(3.,4.,vNormal.x)*(1.-smoothstep(29.,47.,d));
      if(k>=3.)base=mix(base,iron,opening);
    }
    if(k>=3.){
      float along=(fract(v/38.)-.5)*38.;
      float span=length(vec2(abs(w-x-1.55),along));
      float spot=max(0.,1.-span*.084);
      float beam=exp(-abs(along)*.085-abs(w-x-1.63)*.49);
      vec3 warm=mix(vec3(.47,.221,.078),vec3(.34,.337,.261),step(3.5,k));
      float lit=uLampGrid.z>0.?smoothstep(89.,214.,d):1.;
      lum+=warm*(spot*spot*.73+beam*(.16+wet*.79))*uLighting*(.18+.82*lit);
      lum+=vec3(.16,.111,.062)*uLighting*(.23+asphalt.g*.52);
    }
  }else if(k<8.){
    float metal=edge(x-.72,.08);
    float tie=step(.72,fract(v*1.58));
    base=mix(asphalt*1.18,vec3(.28,.24,.18),tie*.69*small);
    base=mix(base,vec3(.51,.54,.54),metal);
    base=mix(base,vec3(.52,.51,.47),step(border,.21));
    spec+=.32*metal;
  }else if(k==8.){
    vec2 offset=abs(tile-uBanks.xy);
    if(max(offset.x,offset.y)<uBanks.z-1.)discard;
    // Beyond the tessellated channel, integrate current along the way's
    // station coordinate. No asphalt normal, wet aggregate or road glare.
    vec2 along=vec2(u*.133,v*.073-uTime*.061);
    vec3 drift=texture2D(uFields,along).rag;
    n=normalize(vec3((drift.x-.49)*.16,1.,(drift.y-.49)*.17));
    vec3 ray=reflect(rd,n);
    vec3 silt=mix(vec3(.127,.277,.224),vec3(.348,.269,.147),uWet);
    vec3 body=illuminate(silt*(.793+.34*noise+.116*drift.z),vec3(0.,1.,0.),.65,shadow*.643);
    float edgeLight=.062+.666*pow(sat(1.+dot(rd,n)),5.);
    body=mix(body,sky(ray)*(.492+.289*shadow),edgeLight);
    body+=uLight*shadow*.421*pow(max(0.,dot(ray,uSun)),172.);
    gl_FragColor=display(haze(body,rd,d,vWorld.y));
    return;
  }else{
    float center=edge(x,.43)*step(fract(v/50.),.52);
    float outline=edge(border-1.25,.27);
    base=mix(base*1.25,k==9.?vec3(.88):vec3(.91,.57,.09),max(center,outline));
    lum+=vec3(1.,.79,.38)*3.*uLighting*edge(border-1.,.65)*edge(mod(v,35.)-17.,.8);
  }
  // Transform the screen-space gradient of the sampled relief into
  // a surface normal. Clamp its influence as the joints become subpixel.
  vec3 tx=cross(gy,n),ty=cross(n,gx);
  float jac=dot(gx,tx);
  vec3 bumps=tx*dFdx(relief)+ty*dFdy(relief);
  float fade=(1.-smoothstep(12.,46.,d))*(1.-.43*wet);
  n=normalize(max(1.e-6,abs(jac))*n-sign(jac)*bumps*fade);
  float slick=wet*(.34+.66*smoothstep(.28,.75,noise));
  float pool=0.;
  if(uPuddle>0.&&wet>.015&&k<6.){
    vec4 roughness=texture2D(uFields,tile*.0138);
    vec4 grain=texture2D(uFields,tile*.043);
    float dip=.592*roughness.r+.248*grain.a+.16*asphalt.r+.25*(wet-.846);
    pool=smoothstep(.374,.512,dip-relief*5.6);
    slick=wet*(.49+.51*pool);
    n=normalize(n+vec3(grain.r-.48,0.,grain.g-.49)*(.185-.142*pool)*(1.-smoothstep(44.,160.,d)));
  }
  vec3 color=illuminate(base*(1.-.38*slick),n,.91*skyAccess(tile,k>=6.?7.:0.),shadow);
  color+=lampsAt(vWorld,n,rd,d,base*(1.-.21*slick),.091+slick*.69);
  if(slick>.1 && d<200.){
    vec2 drops=texture2D(uFields,tile*.101+vec2(.018,.03)*uTime*uRain).ba-.5;
    n=normalize(n+vec3(drops.x,0.,drops.y)*(.04+.055*uRain));
  }
  vec3 ref=reflect(rd,n);
  float fresnel=pow(sat(1.-abs(rd.y)),4.);
  float gleam=max(0.,dot(uSun,ref));
  vec3 reflection=sky(ref)*(.33+.67*shadow);
  float strength=slick*(.13+.54*fresnel);
  if(wet>.025&&uPuddle>0.&&k<6.){
    strength=slick*(.043+.088*pool+fresnel*(.239+.446*pool));
    reflection=shine(vWorld,n,rd,d,pool,strength,reflection);
  }else if(slick>.23)reflection=traceDistrict(vWorld,ref,n,d*2.45,reflection);
  color=mix(color,reflection,strength);
  color+=uLight*(spec+slick*1.3)*pow(gleam,26.+202.*slick)*shadow;
  gl_FragColor=display(haze(color+lum,rd,d,vWorld.y));
}
