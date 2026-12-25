#ifdef MOTOR
uniform sampler2D uRims,uCabin,uVehicleType;
varying vec3 vShell,vLook;
flat varying vec2 vDriver;
vec3 booth(sampler2D sheet,vec2 q,float id){
  vec2 tile=vec2(mod(id,3.),floor(id/3.));
  return texture2D(sheet,(tile+clamp(q,.017,.983))/vec2(3.,2.)).rgb;
}
void trimMaterial(vec4 style,vec2 uv,inout vec3 base,inout vec3 emit,inout float gloss,inout float polish){
  float kind=style.x;
  float serial=vDriver.x;
  float occupied=vDriver.y;
  // Replace the rotating side wall inside the curved tyre shoulder.
  if(kind==20.){
    vec2 q=uv*vec2(.471,-.471)+.5;
    float slot=style.z;
    if(mod(serial,8.)==6.&&slot<=1.)slot=5.;
    base=booth(uRims,q,slot);
    base*=vec3(.849,.854,.87);
    float metal=smoothstep(.22,.67,base.g);
    gloss=.034+.15*metal;
    polish=.08+.58*metal;
  }else if(kind==21.){
    vec2 q=vec2(vShell.z*44.,atan(uv.y,uv.x)*9.23);
    float ridges=sin(6.28*(q.y+.67*abs(fract(q.x)-.5)));
    base*=.91+.093*ridges+.063*sin(q.x*9.88);
    polish=.018;
  }else if(kind==22.){
    float slot=style.z;
    vec3 eye=normalize(vLook);
    float front=float(slot==0.);
    float flank=float(slot==1.||(slot>=3.&&slot<=5.));
    float roof=float(slot==7.);
    float rear=float(slot==6.);
    if(slot==0.&&occupied<.5)slot=2.;
    if(slot==1.&&(occupied<.5||style.w>0.&&mod(serial,4.)!=2.))slot=2.;
    if(slot>=3.&&slot<=5.){
      slot=mod(slot+serial,3.)+3.;
    }
    if(rear>.5||roof>.5)slot=2.;
    vec2 q=uv;
    q.x+=flank>.5?-.194*eye.x:.206*eye.z*style.w;
    q.y+=.169*eye.y;
    if(slot==4.)q.x=1.-q.x;
    if(slot==2.&&front<.5)q=vec2(.054,.138)+q*vec2(.471,.467);
    else if(slot==1.)q=q*vec2(.829,.576)+vec2(.012,.052);
    else if(slot==0.||slot==2.)q=vec2(.035,.048)+q*vec2(.856,.781);
    else q=q*vec2(.938,.886)+vec2(.032,.062);
    if(vShell.y>2.06&&slot>=3.)q.y-=.17*smoothstep(2.06,2.61,vShell.y);
    vec3 inside=booth(uCabin,q,slot);
    float warm=(.35+.44*front+.19*flank)*(.83+.27*mod(serial,2.));
    emit=inside*inside*(uDay*.66+uLighting*.097)*warm;
    vec2 frame=min(uv,1.-uv);
    float opening=smoothstep(.0,.039,min(frame.x,frame.y));
    base=vec3(.093,.117,.131);
    if(rear>.1)base*=1.-.169*smoothstep(.911,.987,fract(uv.y*11.));
    emit*=opening;
    gloss=.083+.142*opening+.103*roof;
    polish=.78;
  }else if(kind==23.){
    vec2 panel=vec2(mod(serial,8.),floor(mod(serial,48.)/8.)+style.z*6.);
    vec2 q=(panel+.017+.966*uv)*vec2(.125,.0390625);
    base=texture2D(uVehicleType,q).rgb;
    polish=.14;
  }else if(kind==24.){
    float route=mod(serial,8.);
    vec2 tile=vec2(mod(route,2.),floor(route*.5));
    vec2 q=(tile+.008+.984*uv)*vec2(.5,.0625)+vec2(0.,.75);
    base=texture2D(uVehicleType,q).rgb;
    float leds=1.-.52*smoothstep(.33,.51,length(fract(uv*vec2(169.,22.))-.5));
    emit=base*base*leds*(.74+uLighting);
    polish=.034;
  }else if(kind==25.){
    vec2 st=vShell.zy*vec2(39.,73.);
    st.x+=.5*mod(floor(st.y),2.);
    float vent=smoothstep(.298,.494,length(fract(st)-.5));
    base*=.36+1.09*vent;
    polish=.013+.096*vent;
  }else if(kind==10.||kind==11.||kind==1.){
    polish=kind==1.?style.z:.59;
    gloss=kind==1.?.045+.17*polish:.089;
    if(style.w==4.){
      vec3 blemish=texture2D(uFields,vShell.xy*.173+vShell.z*.231).rgb;
      float worn=smoothstep(.569,.736,blemish.g)*.153;
      base=mix(base,vec3(.657,.674,.645),worn);
      gloss=.058;polish=.449;
    }else if(style.w==2.){
      base=mix(base,vec3(.91,.909,.864),smoothstep(1.085,1.094,vShell.y));
      float patina=texture2D(uFields,(vShell.xy+vShell.z)*vec2(.167,.083)).a;
      base*=.829+.255*patina;
    }else if(style.w==3.){
      vec3 band=mod(floor(style.z/vec3(65536.,256.,1.)),256.)/255.;
      float border=1.046+.036*sin(vShell.x*.864);
      base=mix(base,band,smoothstep(border-.008,border,vShell.y));
    }
    float dust=1.-smoothstep(.113,.69,vShell.y);
    base=mix(base,vec3(.296,.233,.178),dust*.196);
    float grain=texture2D(uFields,vShell.xy*.264+vShell.z*.112).g;
    base*=.969+.062*grain;
  }else if(kind==3.){
    gloss=.121;
    polish=.62;
  }
}

vec3 finishCoat(vec3 color,vec3 p,vec3 n,vec3 rd,float d,float gloss,float polish,float shadow){
  // Keep the reflected street while curving the horizon over the panels.
  float contact=.516+.484*smoothstep(.037,.733,vShell.y);
  color*=contact;
  if(gloss<.0001)return color;
  vec3 r=reflect(rd,n);
  float facing=max(0.,-dot(rd,n));
  float grazing=pow(1.-facing,4.);
  vec3 floorLight=mix(vec3(.035,.031,.03),vec3(.061,.071,.078),shadow)*uDay;
  vec3 env=mix(floorLight,sky(r),smoothstep(-.073,.321,r.y));
  if(uReflection>.01&&polish>.16&&d<52.)env=traceDistrict(p,r,n,d,env);
  float f=min(.927,gloss+grazing*(.43+.41*polish));
  color=mix(color,env*contact*(.679+.263*shadow),f);
  float sun=max(0.,dot(r,uSun));
  color+=uLight*shadow*polish*(.241*pow(sun,53.)+4.83*pow(sun,683.));
  return color;
}
#endif
