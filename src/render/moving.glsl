uniform sampler2D uLetters;
#ifdef MERKATO
uniform sampler2D uGoods;
varying vec3 vLocal;
#endif
#ifdef WALK_CYCLE
uniform sampler2D uFaces,uCloth,uNeighbors,uGroom,uTailors;
varying vec3 vRest;
varying vec2 vFront;
uniform vec4 uRegistration[18],uHead[18],uVisitorLamps[8];
vec3 swatch(sampler2D sheet,vec2 uv,float id){
  vec2 area=vec2(mod(id,3.),floor(id/3.));
  return texture2D(sheet,(area+clamp(uv,.012,.988))/3.).rgb;
}
vec3 skintone(float id){
  vec3 tones[18]=vec3[18](
    vec3(.665,.457,.340),vec3(.642,.434,.339),vec3(.614,.413,.314),
    vec3(.722,.497,.379),vec3(.672,.448,.347),vec3(.686,.476,.363),
    vec3(.673,.443,.328),vec3(.644,.436,.341),vec3(.645,.435,.324),
    vec3(.523,.349,.282),vec3(.714,.504,.410),vec3(.482,.336,.283),
    vec3(.784,.556,.450),vec3(.592,.408,.332),vec3(.550,.377,.322),
    vec3(.630,.429,.336),vec3(.506,.351,.303),vec3(.744,.517,.394));
  return tones[int(clamp(id,0.,17.))];
}
#endif
varying vec3 vWorld,vNormal;
varying vec2 vUv;
varying float vActivity;
flat varying vec4 vStyle;
void main(){
  vec3 v=vWorld-cameraPosition;
  float d=length(v);
  vec3 rd=v/d,n=normalize(vNormal);
  float k=vStyle.x;
  #ifdef WALK_CYCLE
    bool guest=k>=64.;
    if(guest)k-=64.;
  #endif
  vec3 base=mod(floor(vStyle.y/vec3(65536.,256.,1.)),256.)/255.;
  float shade=castLight(vWorld,n)*cloudLight(vWorld);
  float glass=0.,polish=.07;
  vec3 emit=vec3(0.);
  #ifdef MERKATO
    if(k==20.||k==21.){
      vec2 q=vUv;
      if(vStyle.w==1.)q=fract(vec2(vLocal.x+.462*vLocal.z,vLocal.y)*1.61);
      if(vStyle.w==2.)q=fract(vLocal.xz*.818);
      vec2 corner=vec2(mod(vStyle.z,3.),floor(vStyle.z/3.));
      base*=texture2D(uGoods,(corner+.014+.972*clamp(q,0.,1.))/3.).rgb;
      if(k==21.)base*=.89+.094*cos(vLocal.x*35.39);
      polish=.016;
    }else if(k==22.){
      float y=vLocal.y*17.;
      float x=vLocal.x*10.;
      float edge=abs(fract(y+abs(fract(x)-.5))-.5);
      base=mix(base,vStyle.z>.5?vec3(.173,.146,.114):vec3(.581,.158,.115),
        .86*(1.-smoothstep(.059,.187,edge)));
      base*=.95+.093*cos(531.*vLocal.y)*(1.-smoothstep(1.,8.,d));
    }
  #endif
  if(k==2.){
    glass=.58;
    polish=.5;
    if(vStyle.w>0.){
      float panel=fract(vUv.x/1.46);
      if(panel<.044){base=vec3(.12);glass=.02;}
      emit=uLighting*base*vec3(1.36,.93,.47)*.74;
    }
  }else if(k==1.||k==10.||k==16.){
    #ifndef WALK_CYCLE
      polish=.57;
      glass=.11;
    #endif
  }else if(k==3.){
    emit=base*base*vStyle.z*(vStyle.w+uLighting);
  }else if(k==7.){
    vec2 start=vec2(mod(vStyle.z,8.),floor(vStyle.z*.125));
    base=texture2D(uLetters,(start+vUv*.98+.01)*vec2(.125,1./52.)).rgb;
    emit=base*base*uLighting;
  }
  #ifdef WALK_CYCLE
  if(vStyle.w==8.&&(k==10.||k==11.)){
    // Wet nylon shows the ribs through transmitted sky on the inside.
    float grain=texture2D(uFields,vRest.xz*1.07).g;
    float border=(vStyle.z==2.)?.63:1.;
    base*=border*(.927+.157*grain);
    if(n.y<0.)base*=1.141;
    polish=.163;
    glass=.047;
  }
  if(k==12.||k==13.){
    vec3 skin=skintone(vStyle.y)*.946;
    if(d<12.){
      vec2 grain=vRest.xy+vec2(.163,.923)*vRest.z;
      vec3 pores=texture2D(uFields,grain*3.706).agb;
      skin*=vec3(.944)+pores*vec3(.115,.122,.114);
    }
    polish=.034;
    if(k==13.){
      int id=int(clamp(vStyle.y,0.,17.));
      vec4 reg=uRegistration[id];
      vec2 diff=vUv-vec2(.5,.42);
      // Fold the upper lid over the pupils during the blink. Work in
      // canonical head coordinates before applying the per-face transform.
      vec2 eyes=vec2((abs(diff.x)-.11136)/.064,diff.y/.041);
      float lid=(1.-smoothstep(.69,1.28,length(eyes)))*vFront.y;
      diff.y-=lid*(.01+.024*(1.-smoothstep(-.009,.011,diff.y)));
      float mouth=.078*3.41;
      vec2 uv=reg.xy+diff*reg.zw;
      uv.y+=max(0.,diff.y-mouth)*(uHead[id].x-reg.w);
      vec3 face=vStyle.y>=9.?swatch(uNeighbors,uv,vStyle.y-9.):swatch(uFaces,uv,vStyle.y);
      float margin=1.+.57*smoothstep(.475,.819,vUv.y);
      float edges=1.-smoothstep(.151,.228,abs(diff.x)*margin);
      edges*=smoothstep(.052,.176,vUv.y)*(1.-smoothstep(.81,.88,vUv.y));
      edges*=smoothstep(.26,.613,vFront.x);
      float cheek=1.-smoothstep(.03,.113,abs(diff.x));
      float edgeShade=(1.-smoothstep(.079,.263,abs(diff.x)))*.136;
      float jaw=smoothstep(.532,.787,vUv.y);
      skin*=.963+edgeShade-.081*jaw;
      skin*=1.-smoothstep(.78,.896,vUv.y)*.263;
      if(id==1||id==11||id==16)skin*=1.-jaw*.489*smoothstep(.328,.741,vFront.x);
      skin=mix(skin,face*(.91+.061*cheek),edges);
      // The exposed eyeballs pick up small highlights above the irises.
      float glint=1.-smoothstep(.007,.014+fwidth(diff.x),length(vec2(abs(diff.x)-.109,diff.y+.008)));
      skin+=vec3(.183,.178,.15)*glint*edges*(1.-lid);
      polish+=glint*.27;
    }
    base=skin*(1.-vStyle.z);
    if(k==12.){
      base*=mix(.86,1.,smoothstep(-.61,.1,n.y));
      float neck=smoothstep(1.361,1.475,vRest.y)*(1.-smoothstep(1.514,1.57,vRest.y));
      base*=1.-neck*.195;
    }
  }else if(k==15.){
    float id=vStyle.y,kind=vStyle.z;
    float gray=float(id==2.||id==8.||id==15.||id==11.);
    vec2 fibre=vec2(vUv.x*(kind==2.?1.:2.),vUv.y);
    if(kind==3.)fibre=vRest.yz*4.67;
    vec2 corner=vec2(mod(kind,2.),floor(kind*.5));
    vec3 thread=textureGrad(uGroom,(corner+.02+.96*fract(fibre))*.5,dFdx(fibre)*.48,dFdy(fibre)*.48).rgb;
    float ref=luminance(thread);
    base=mix(thread*vec3(1.34,1.361,1.431),vec3(.165+2.06*ref),gray);
    polish=.027+.184*ref;
  }else if(k==18.){
    vec2 cell=vec2(mod(vStyle.z,4.),floor(vStyle.z*.25));
    base=texture2D(uTailors,(cell+.025+.95*vUv)*vec2(.25,.125)).rgb;
    polish=.014;
  }else if(k==14.){
    float panel=vStyle.z;
    float setID=floor(vFront.y+.5);
    // The two swatches travel in the existing per-instance attribute.
    // A skirt can change independently of the top and the face.
    bool lower=panel==11.||panel==7.||panel==5.;
    float index=(lower?floor(setID/64.):mod(setID,64.))-1.;
    if(index>=0.){
      vec2 uv=vUv;
      bool sleeve=panel>=9.&&panel!=11.;
      bool plain=index==0.||index==1.||index==10.||index==22.||index==26.||index==28.;
      if(!lower&&(vFront.x<.026||sleeve)){
        // Continue the weave across the back without repeating a zipper,
        // button placket or collar. Sleeves use the outside seam.
        if(!plain){
          float margin=(index==23.||index==17.||index==24.||index==21.)?.04:.093;
          uv.x=margin+(index==24.?.109:.243)*uv.x;
        }
        uv.y=.214+.765*uv.y;
      }
      vec2 corner=vec2(mod(index,4.),floor(index*.25));
      vec3 weave=texture2D(uTailors,(corner+.019+.962*clamp(uv,0.,1.))*vec2(.25,.125)).rgb;
      if(index==0.||index==2.||index==3.||index==28.)base=weave*(.349+1.112*base);
      else if(index==31.)base=weave*(.508+.996*base);
      else if(index>=8.&&index<=11.)base=weave*(.676+.37*base);
      else base=weave*(.847+.327*base);
    }else{
      if(vStyle.w<.12&&panel<5.)panel=7.;
      vec3 dye=swatch(uCloth,vUv,panel==11.?6.:panel>=9.?7.:panel);
      if(panel==11.)base*=.5+.95*dye;
      else if(panel>=9.){
        if(panel==9.5)base=dye*(.34+.93*base);
        else if(panel==9.125)base=dye*(.395+.516*base);
        else base*=.42+.96*dye;
      }
      else if(panel==5.||panel==2.)base=dye;
      else if(panel==1.)base=dye*(.52+.64*base);
      else if(panel==4.)base=dye.g-dye.b>.092?dye:dye*(.56+1.16*base);
      else base*=(.41+1.16*dye);
    }
    if(panel<5.&&vRest.y>1.36){
      float edge=length(vRest.xz*vec2(.99,.903));
      base*=mix(.652,1.,smoothstep(.067,.109,edge));
    }
    if((panel==5.||panel==7.)&&vRest.y<.45){
      float thread=abs(fract((vRest.y-.314)*29.)-.5);
      float edge=1.-smoothstep(.144,.226,thread);
      base=mix(base,vec3(.839,.622,.263),edge*(1.-smoothstep(.397,.431,vRest.y)));
    }
    polish=.014;
  }
  #endif
  #ifdef MOTOR
    trimMaterial(vStyle,vUv,base,emit,glass,polish);
  #endif
  vec3 color=illuminate(base,n,.91,shade);
  color+=lampsAt(vWorld,n,rd,d,base,polish*.79);
  #ifdef MERKATO
    color*=mix(.51,1.,smoothstep(-1.24,1.38,vLocal.z)+.22*smoothstep(2.19,2.84,vLocal.y));
    color*=.58+.42*smoothstep(0.,.61,vLocal.y);
    color+=base*base*uDay*vec3(.125,.078,.038)*smoothstep(-.84,1.08,vLocal.z);
  #endif
  #ifdef WALK_CYCLE
    if(k==12.||k==13.)color+=base*base*.102*uDay;
    if(guest){
      vec3 bounce=vec3(.367,.308,.255)+uDay*vec3(.149,.162,.197);
      bounce*=.901+.328*n.y;
      for(int i=0;i<8;i++){
        vec4 lamp=uVisitorLamps[i];
        if(lamp.w==0.)break;
        vec3 delta=lamp.xyz-vWorld;
        float d2=dot(delta,delta);
        float facing=max(0.,dot(n,delta)*inversesqrt(.004+d2));
        bounce+=vec3(1.,.853,.639)*(.18+.94*facing)*abs(lamp.w)/(1.+.427*d2);
      }
      color=mix(color,base*base*bounce,.85);
      if(uVisitorLamps[0].w==-11.&&distance(vWorld,uVisitorLamps[0].xyz)<17.){
        float show=.58+.315*cos((uTime-42.)*.04759989);
        color=base*base*mix(vec3(.058,.046,.063),vec3(.193,.264,.441),show)*(.627+.369*n.y);
      }
    }
  #endif
  #ifdef MOTOR
  color=finishCoat(color,vWorld,n,rd,d,glass,polish,shade);
  #else
  if(glass>.01){
    vec3 r=reflect(rd,n);
    float fresnel=pow(sat(1.+dot(rd,n)),3.);
    vec3 reflected=mix(vec3(.092,.11,.11)*uDay,sky(r),smoothstep(.01,.24,r.y));
    color=mix(color,reflected*vec3(.71,.88,.94),glass*(.5+fresnel*.78));
  }
  vec3 h=normalize(uSun-rd);
  color+=uLight*pow(max(0.,dot(n,h)),93.)*shade*polish*2.;
  #endif
  gl_FragColor=display(haze(color+emit,rd,d,vWorld.y));
  // The offscreen scene is opaque. Spare alpha carries moving-object
  // rejection for the temporal filter without a separate velocity pass.
  gl_FragColor.a=1.-vActivity;
}
