attribute vec4 plates,detail,dye,joints,weights;
attribute vec3 delta;
uniform mat4 uBind[49];
#ifdef VALE_FLOW
  uniform mat4 uLastBind[49],uIntoLast;
  uniform float uFlowAspect;
  varying vec2 vSkinMotion;
#endif
uniform float uBlink;
uniform vec2 uGaze;
uniform vec4 uExpression;
uniform vec3 uSway;
uniform vec4 uFolds,uHem;
uniform float uTimeVale,uWatchHour;
varying vec4 vPlate,vData,vDye;
#ifdef SKIN
  varying vec3 vLids;
#endif
varying vec3 vNorm,vLocal,vToEye,vWorld;

void main(){
  ivec4 j=ivec4(joints);
  mat4 bone=uBind[j.x]*weights.x;
  if(weights.y>0.)bone+=uBind[j.y]*weights.y;
  if(weights.z>0.)bone+=uBind[j.z]*weights.z;
  if(weights.w>0.)bone+=uBind[j.w]*weights.w;
  bone*=1./max(.001,dot(weights,vec4(1.)));
  vec3 p=position;
  vec3 n=normal;
  vPlate=plates*(1./16384.);
  vData=detail;
  vDye=dye;
  vLocal=position;
  #if defined(SKIN) || defined(LASHES)
    // Lid tracking is a small fraction of the authored blink corrective.
    // Apply it to lash roots too, so the band of lashes follows the lid.
    float upper=smoothstep(-.0018,.0016,p.y-1.790);
    float track=uExpression.z*.122-uGaze.y*mix(.09,.68,upper);
    float closure=mix(clamp(track,-.048,.147),1.,uBlink);
    p+=delta*(closure/256000.);
  #endif
  #ifdef SUIT
    float side=position.x>0.?1.:-1.;
    bool left=position.x>0.;
    // Deform the facing, braid and buttonholes together with their panel.
    // Sweep around the thigh as it lifts, weathercock the tails behind it.
    if(p.y<1.199 && j.x==0 && j.y==1){
      // Both halves of the jacket share a continuous centre seam.
      float halfBack=smoothstep(-.083,.083,p.x);
      float thigh=-mix(uBind[17][1].z,uBind[13][1].z,halfBack);
      float flex=smoothstep(.12,.91,thigh);
      float kick=smoothstep(.05,.76,-thigh);
      float tail=1.-smoothstep(.848,1.18,p.y);
      float vent=smoothstep(-.102,.071,p.z);
      float fan=flex*tail*(.174+.838*vent)*smoothstep(.019,.101,abs(p.x));
      vec2 radial=p.xz*vec2(side,1.54);
      float c=cos(fan),s=sin(fan);
      mat2 sweep=mat2(c,-s,s,c);
      p.xz=(sweep*radial)*vec2(side,.64935);
      n.xz=(sweep*(n.xz*vec2(side,.65)))*vec2(side,1.53846);
      float outer=smoothstep(.09,.176,abs(position.x));
      float spread=tail*(.01*uHem.z+.044*flex+.027*kick);
      float flight=tail*tail*(.009*sin(p.x*39.+uTimeVale*6.7)*uHem.z);
      p.x+=outer*(spread*side+uHem.x*.056*tail);
      if(detail.x==0.){
        float openVent=detail.y*(.006*uHem.z+.012*flex+.005*kick);
        p.x+=side*openVent;
        p.z+=openVent*.43;
      }
      p.z+=flight+(1.-vent)*tail*(-.082*kick+.204*uHem.y);
      p.y+=tail*(.046*flex*vent+.017*kick+.012*uHem.w);
    }
    if(detail.x==0.&&p.z<-.015&&p.y>1.08){
      float pull=clamp(.086-(left?uBind[6][1].z:uBind[10][1].z),-.87,.84);
      p.z+=pull*detail.z*.001;
      n+=pull*delta*(1./25600.);
    }
    if(detail.x==5.||detail.x==6.){
      float bend=detail.x==5.?(left?uFolds.x:uFolds.y):(left?uFolds.z:uFolds.w);
      p+=n*detail.y*bend*.0042;
    }
    if(detail.x==11.&&detail.z>4.5){
      vec3 axis=normalize(vec3(.93,0.,.368));
      vec3 center=vec3(.2895,.917,.035)+.0265*axis;
      float rate=detail.z<5.5?1./12.:detail.z<6.5?1.:60.;
      float a=-6.283185*fract(rate*uWatchHour);
      vec3 r=p-center;
      p=center+r*cos(a)+cross(axis,r)*sin(a)+axis*dot(axis,r)*(1.-cos(a));
    }
  #endif
  #if defined(HAIR) || defined(LOCKS)
    p+=uSway*dye.g;
  #endif
  #ifdef SKIN
    vec3 closed=position+delta*(1./256000.);
    vec3 local=(position-vec3(0.,1.790,.101))*1000.;
    vec3 act=vec3(abs(local.x),local.yz);
    float front=smoothstep(-18.,8.,act.z);
    float side=sign(local.x);
    float mouth=length((act.xy-vec2(24.3,-70.6))*vec2(.052,.065));
    float corner=front*(1.-smoothstep(.0,1.36,mouth));
    float smile=uExpression.x*(1.-.188*side);
    p+=vec3(side*.00192,.00249,-.00126)*(smile*corner);
    float lip=front*(1.-smoothstep(.0,1.28,length((act.xy-vec2(0.,-72.))*vec2(.052,.109))));
    p.y+=lip*(.00048*smile-.00067*uExpression.w*smoothstep(0.,4.,-act.y-72.));
    p.z+=lip*.00053*uExpression.w;
    float cheek=(1.-smoothstep(.0,1.17,length((act.xy-vec2(43.,-26.))*vec2(.038,.053))))*front;
    p+=cheek*vec3(.00052*side,.00168,.00084)*(uExpression.z+.41*smile);
    float brow=(1.-smoothstep(.0,1.33,length((act.xy-vec2(28.,14.))*vec2(.039,.066))))*front;
    brow*=smoothstep(4.,10.,act.y);
    p.y+=brow*.0029*(uExpression.y*(1.+.29*side)-.139*uBlink);
    p.x+=brow*side*.00077*uExpression.y;
    float arc=smoothstep(17.,25.,abs(local.x))*smoothstep(-48.,-40.,-abs(local.x));
    float pose=smoothstep(-13.,-5.,local.y)*(1.-smoothstep(5.,12.,local.y))*smoothstep(-2.,7.,local.z);
    float v=673.-(closed.y-1.790)*8100.+arc*1.7;
    vLids=vec3(vPlate.x,mix(vPlate.y,v/1536.,arc),pose*arc);
  #endif
  vec4 bound=bone*vec4(p,1.);
  #ifdef VALE_FLOW
    vSkinMotion=vec2(.03);
    if(uFlowAspect>0.){
      mat4 old=uLastBind[j.x]*weights.x;
      if(weights.y>0.)old+=uLastBind[j.y]*weights.y;
      if(weights.z>0.)old+=uLastBind[j.z]*weights.z;
      if(weights.w>0.)old+=uLastBind[j.w]*weights.w;
      vec4 before=old*vec4(p,1.);
      vec4 now=uIntoLast*bound;
      if(min(before.w,now.w)>.08)
        vSkinMotion=(before.xy/before.w-now.xy/now.w)*vec2(uFlowAspect*.5,.5);
    }
  #endif
  vec4 eye=modelViewMatrix*bound;
  #ifdef LOCKS
    vec3 axis=mat3(modelViewMatrix)*mat3(bone)*detail.xyz;
    vec3 crossSection=cross(axis,normalize(eye.xyz));
    eye.xyz+=crossSection*(detail.w*.001/max(.069,length(crossSection)));
    vData.xyz=mat3(modelMatrix)*mat3(bone)*detail.xyz;
  #endif
  // Keep sub-millimetre detail at the far edge of the map. Do not subtract
  // the camera in city coordinates in the fragment shader.
  vToEye=-eye.xyz*mat3(viewMatrix);
  vWorld=(modelMatrix*bound).xyz;
  vNorm=mat3(modelMatrix)*mat3(bone)*n;
  gl_Position=projectionMatrix*eye;
}
