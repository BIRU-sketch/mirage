attribute vec4 style;
attribute float flowByte;
uniform float uFlow;
varying vec2 vUv;
varying vec3 vNormal;
varying float vActivity;
flat varying vec4 vStyle;
#ifdef MOTOR
  varying vec3 vShell,vLook;
  flat varying vec2 vDriver;
#endif
#if defined(LIFT_CRUISE) || defined(MERKATO)
  uniform float uTime;
#endif
#ifdef MERKATO
  uniform float uHour;
  varying vec3 vLocal;
#endif
#ifdef WALK_CYCLE
attribute vec4 leftLeg,rightLeg;
attribute float bank;
varying vec3 vRest;
uniform vec4 uHead[18];
varying vec2 vFront;
mat2 spin(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void turn(inout vec3 p,inout vec3 n,float angle,vec2 joint){
  mat2 r=spin(angle);
  p.xy=r*(p.xy-joint)+joint;
  n.xy=r*n.xy;
}
void walk(inout vec3 p,inout vec3 n){
  vRest=p;
  vFront=vec2(style.y,0.);
  float tag=style.x;
  float bone=style.w;
  float figure=mod(inks.z,32.);
  bool shelter=mod(inks.z,64.)>=32.;
  float id=floor(figure);
  float t=tangent.w;
  float moving=step(.5,inks.w);
  bool running=inks.w>1.5;
  float swing=rightLeg.w;
  float rise=leftLeg.w;
  float form=fract(inks.z)-.43;
  vActivity=.135+.709*moving;
  if(tag==12.||tag==13.||tag==15.)vStyle.y=id;
  if(tag==13.||tag==14.)vStyle.w=style.y;
  if(tag==18.&&style.z<0.)vStyle.z=inks.y;
  if(tag==14.){
    vStyle.y=style.z==7.||style.z==11.?inks.y:inks.x;
    vFront.y=floor(inks.z/64.);
  }
  // Collapse optional glasses and dress collars inside the rig. All
  // tiers and passes use this same silhouette.
  if(tag==16.&&mod(id,3.)!=1.)p=vec3(0.,1.611,0.);
  if(tag==17.&&mod(floor(inks.z/64.),64.)!=0.)p=vec3(0.,1.33,0.);
  // Use the same shoulder and elbow transform for the raised palm and
  // umbrella. A rigid stem and canopy pivot independently at the grip.
  float arm=-.058+.023*swing;
  float elbow=1.596+.064*sin(.63*t+id);
  if(bone==8.){
    vec2 grip=vec2(-.049,1.125)+spin(elbow)*vec2(.129,-.339);
    grip=vec2(-.008,1.362)+spin(arm)*(grip-vec2(-.008,1.362));
    mat2 tilt=spin(.054*sin(id*14.61)+.023*sin(t*.51));
    p.xy=tilt*p.xy+grip;
    n.xy=tilt*n.xy;
    float heft=fract(inks.z)-.43;
    p.z+=.211*(1.+heft*.229);
    p.x+=.022*max(0.,grip.y-.89)+.005*cos(t*1.35);
    p.y+=rise+.004*sin(t*1.92);
    p.z+=.018*sin(t-.05);
    mat2 shoulder=spin(.126*swing);
    p.xz=shoulder*p.xz;
    n.xz=shoulder*n.xz;
    return;
  }
  if(bone>5.5&&bone!=9.){
    if(bone>6.5){
      turn(p,n,-t/(.297*4.81),vec2(1.181,.297));
    }
    return;
  }
  // Body mass changes the silhouette, never the length of the stride.
  float waist=smoothstep(.39,.94,p.y)*(1.-smoothstep(1.14,1.54,p.y));
  p.x*=1.+form*.383*waist;
  p.z*=1.+form*(.26*waist+.093*(1.-smoothstep(1.28,1.52,p.y)));

  float side=sign(bone);
  float k=abs(bone);
  if(bone==4.){
    vec4 shape=uHead[int(clamp(id,0.,17.))];
    p.z*=shape.y;
    n.z/=shape.y;
    if(tag==13.){
      float phase=1.-smoothstep(.026,.117,abs(mod(t*.18+figure*2.19,4.716)-1.38));
      vFront.y=phase;
    }
    float glance=.196*sin(1.236*t+figure)+.057*sin(.38*t);
    if(moving>.5){
      glance*=.24;
      if(!running){
        float watch=smoothstep(.08,.812,sin(t*.108+id*1.13));
        glance+=2.24*(inks.w-1.)*watch;
      }
    }
    mat2 r=spin(glance);
    float nod=.039*sin(t*.47+id*2.14)-.019;
    turn(p,n,nod,vec2(position.y<1.376?.116:.009,position.y<1.376?1.07:1.506));
    vec2 base=vec2(position.y<1.376?.116:.009,0.);
    p.xz=r*(p.xz-base)+base;
    n.xz=r*n.xz;
  }else if(k>.5&&k<2.8){
    // Rotations are relative to the rest bones. Start at the ankle
    // before pivoting the lower leg and finally the whole limb.
    vec3 leg=bone>0.?leftLeg.xyz:rightLeg.xyz;
    if(k>2.13)turn(p,n,leg.z,vec2(-.008,.095));
    if(k>1.02)turn(p,n,leg.y*min(1.,k-1.),vec2(.014,.455));
    turn(p,n,leg.x,vec2(0.,.886));
  }else if(k>=2.8&&bone!=9.){
    float rest=t+figure+side*3.2;
    float gesture=(1.-moving)*smoothstep(.38,.94,sin(rest*.81))*(.516+.126*cos(rest*3.4));
    float angle=running?-.287-side*swing*.586:-.071-side*swing*.248-.174*gesture;
    angle+=.079*(1.-moving)*sin(rest*.473+side);
    bool grip=shelter&&side>0.;
    bool caseGrip=bank>4.5&&side<0.;
    if(caseGrip)angle=-.352+.019*swing;
    if(grip){
      angle=arm;
      if(k>4.5&&p.y<.786){
        float flex=max(0.,.786-p.y);
        p.z-=.731*flex;
        p.y+=.413*flex;
      }
    }
    if(k>3.0){
      float bend=caseGrip?.078:grip?elbow:running?.927-.131*swing*side:.117+.109*swing*side+gesture;
      turn(p,n,bend*min(1.,(k-3.)/.86),vec2(-.049,1.125));
    }
    turn(p,n,angle,vec2(-.008,1.362));
  }else if(tag==14.&&(style.z==7.||style.z==5.)&&p.y<.889){
    // A loose skirt follows the leading knee with a smaller backswing.
    float hem=(1.-smoothstep(.307,.903,p.y))*moving;
    float lead=smoothstep(-.087,.087,p.z);
    float sideSwing=mix(rightLeg.x,leftLeg.x,lead);
    p.x+=hem*(.356*sideSwing+.043*sin(2.*t+p.z*4.));
    p.x+=hem*abs(swing)*p.x*.53;
    p.y+=hem*.031*swing*swing;
  }
  float upper=smoothstep(.67,1.45,p.y);
  float lean=running?.134:.022*moving;
  p.x+=lean*max(0.,p.y-.89)+.005*upper*cos(t*1.35);
  p.y+=rise+.004*upper*sin(t*1.92);
  float load=(1.-moving)*(.024*sin(t*.46+id*.7)+.026*(form>.09?1.:-1.));
  p.z+=(.018*moving*sin(t-.05)+load)*smoothstep(.36,1.,p.y);
  // Counter-rotation of the shoulder girdle, attenuated at the neck.
  float shoulder=k>=2.8&&bone!=4.?1.:smoothstep(.89,1.23,p.y)*(1.-.86*smoothstep(1.4,1.51,p.y));
  mat2 r=spin(shoulder*swing*(running?.198:.126));
  p.xz=r*p.xz;
  n.xz=r*n.xz;
}
#endif

void main(){
  mat3 axes=basis();
  #ifdef WALK_CYCLE
    vec3 forwards=normalize(vec3(tangent.x,0.,tangent.y));
    axes=mat3(forwards,vec3(0.,1.,0.),vec3(-forwards.z,0.,forwards.x));
  #endif
  vec3 p=position,n=normal;
  vUv=uv;
  vStyle=style;
  vActivity=.81;
  if(style.x==10.)vStyle.y=inks.x;
  if(style.x==11.)vStyle.y=inks.y;
  if(style.x==12.)vStyle.y=inks.z;
  if(style.x==3. && style.w<0.){
    vStyle.w=-style.w+tangent.w*.87;
    vStyle.z+=tangent.w*4.;
  }
  if(inks.w<0.&&style.x==3.)vStyle.z=0.;
  #ifdef MERKATO
    vActivity=0.;
    float h=inks.w;
    float close=smoothstep(5.2,5.68,abs(uHour-12.68)-h*.86);
    if(style.x==20. || style.x==21.){
      if(style.z<0.){
        vStyle.z=tangent.w;
        vStyle.y=inks.x;
      }
      if(style.x==21.){
        p.y=2.36-(2.36-p.y)*(.053+.947*close);
        vUv.y*=.1+.9*close;
      }else if(style.z<0.){
        p.y+=.023*sin(1.7*uTime+2.*p.x+h*7.)*smoothstep(.35,1.98,p.z);
      }
    }
    if(style.x==3.)vStyle.z*=1.-close;
    vLocal=p;
    p.y+=smoothstep(1.5,2.6,p.y)*(.48*(h-.373)+p.x*.025*(.72-h));
  #endif
  #ifdef WALK_CYCLE
    walk(p,n);
    // Upright spine even as feet adapt to the grade and crossfall.
    float conform=style.w>=8.?0.:style.w>5.5?1.:1.-smoothstep(.167,.853,p.y);
    // Indoor visitors occupy level floors so a reserved cross-slope
    // code can select their room lighting without another attribute.
    if(bank>3.)vStyle.x+=64.;
    else p.y+=dot(p.xz,vec2(tangent.z,bank))*conform;
  #endif
  #ifdef LIFT_CRUISE
    vActivity=smoothstep(.15,.41,inks.z)*.87;
    if(style.x==16.){
      vActivity=1.;
      float theta=sign(style.z*style.w)*inks.w;
      mat2 r=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
      p.xz=r*(p.xz-style.zw)+style.zw;
      n.xz=r*n.xz;
      vStyle.x=1.;
    }else if(style.x==17.){
      vActivity=1.;
      float theta=2.*inks.w;
      mat2 r=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
      p.yz=r*(p.yz-vec2(1.769,0.))+vec2(1.769,0.);
      n.yz=r*n.yz;
      vStyle.x=1.;
    }else if(style.x==18.){
      float phase=fract(.934*uTime+style.w);
      vStyle.x=3.;vStyle.w=.52;
      vStyle.z*=.16+step(phase,.078)+step(abs(phase-.192),.032);
    }
    float tilt=tangent.w;
    mat2 roll=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
    p.yz=roll*(p.yz-vec2(1.34,0.))+vec2(1.34,0.);
    n.yz=roll*n.yz;
  #endif
  #ifdef MOTOR
    if(style.x==10.&&style.w==3.)vStyle.z=inks.y;
    float serial=floor(inks.z+.5);
    float bank=inks.z-serial;
    float scale=inversesqrt(1.+bank*bank);
    vec3 lateral=(axes[2]+axes[1]*bank)*scale;
    axes=mat3(axes[0],cross(lateral,axes[0]),lateral);
    vDriver=vec2(serial,step(0.,inks.w));
    vShell=p;
    vLook=(cameraPosition-placement.xyz)*axes-p*placement.w;
    if(style.x==20.){
      float angle=abs(inks.w);
      vec2 pivot=vec2(cos(angle),sin(angle));
      vUv=mat2(pivot,vec2(-pivot.y,pivot.x))*uv;
    }
    if(inks.w<0.)vActivity=0.;
  #endif
  if(uFlow>.5&&vActivity>.001)vActivity=1.-flowByte;
  vWorld=placement.xyz+axes*(p*placement.w);
  vNormal=axes*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
