attribute vec4 tree;
uniform vec4 uCanopyEye,uGroveEye;
uniform float uPlanting,uTime;
varying vec2 vUv;
varying vec3 vWorld;
flat varying vec3 vYaw;
flat varying vec3 vReach;
flat varying vec2 vClip;

bool localTree(vec3 origin,float height){
  vec3 v=origin+vec3(0.,height*.49,0.)-uCanopyEye.xyz;
  float limit=clamp(5.1*height,28.,74.)*uCanopyEye.w;
  return dot(v,v)<limit*limit;
}

void main(){
  float type=mod(floor(tree.w),4.);
  float size=floor(tree.w*.25)*.5;
  // The fractional part of w is the tree's stable rank after shuffling.
  // Thin each stand root by root to avoid an edge at each 512 m boundary.
  float distanceToRoot=length(vec3(tree.xz,0.)-uGroveEye.xyz);
  float share=1.-smoothstep(.19,1.,distanceToRoot/uGroveEye.w);
  #ifdef TREE_SHADOW_LIMIT
    // Shorten the same ranked list in the light pass. Each fading
    // caster therefore also has a corresponding crown in the scene.
    share*=1.-smoothstep(.54*TREE_SHADOW_LIMIT,TREE_SHADOW_LIMIT,distanceToRoot);
  #endif
  if(fract(tree.w)>=share*share*uPlanting||localTree(tree.xyz,size)){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec2 seed=fract(mat2(.3045,.5061,.01417,-.671)*tree.xz);
  float turn=seed.y*6.2831853;
  float cs=cos(turn),sn=sin(turn);
  vYaw=vec3(cs,sn,seed.x);
  mat2 yaw=mat2(cs,sn,-sn,cs);
  // Same growth axis and yaw as the near branch model. Choose one of
  // eight azimuths and four inclinations for the eye or the light.
  vec3 centre=tree.xyz+vec3(0.,.5,0.)*size;
  vec3 sight=normalize(cameraPosition-centre);
  vec2 local=sight.xz*yaw;
  float level=step(.258819,sight.y)+step(.707107,sight.y)+step(.965926,sight.y);
  float sector=level>2.5?0.:floor(.5+atan(local.x,local.y)*1.27323954);
  float a=sector*.78539816;
  vec2 across=vec2(cos(a),-sin(a));
  vec2 forward=vec2(-across.y,across.x);
  float tilt=level*.52359878;
  vUv=(vec2(mod(sector,8.),type*4.+level)+vec2(uv.x,1.-uv.y))*vec2(.125,.0625);
  float width=type==0.||type==3.?.759:1.154;
  vec2 q=vec2(position.x*width,(uv.y-.5)*(level>2.5?width:1.32));
  vec2 axis=(across*q.x-forward*q.y*sin(tilt))*(.86+seed.x*.3);
  float wind=sin(seed.x*6.283+uTime*1.44)*uv.y*uv.y;
  vec2 horizontal=yaw*axis+vec2(.010,-.004)*wind+(seed-.52)*.098*uv.y*uv.y;
  vWorld=centre+vec3(horizontal.x,cos(tilt)*q.y,horizontal.y)*size;
  // Orthographic captures store distance along the viewing axis, in
  // units of tree height. Send its clip delta so the fragment can put
  // depth on the visible branch instead of the centre plane.
  vec2 normal=yaw*forward*cos(tilt);
  vReach=vec3(normal.x,sin(tilt),normal.y)*size;
  vClip=(projectionMatrix*viewMatrix*vec4(vReach,0.)).zw;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
