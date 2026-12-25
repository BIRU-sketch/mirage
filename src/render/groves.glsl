uniform sampler2D uTree;
varying vec2 vUv;
uniform sampler2D uLeafVectors;
flat varying vec3 vReach;
flat varying vec2 vClip;
#ifndef TREE_DEPTH
varying vec3 vWorld;
flat varying vec3 vYaw;
#endif

void main(){
  vec4 t=texture2D(uTree,vUv);
  if(t.a<.436)discard;
  vec4 form=texture2D(uLeafVectors,vUv);
  float offset=(255.*form.a-128.)/190.;
  #if defined(BRANCH_DEPTH) && !defined(TREE_DEPTH)
    vec2 change=vClip*(offset*gl_FragCoord.w);
    #ifndef USE_REVERSED_DEPTH_BUFFER
      change.x=.5*(change.x+change.y);
    #endif
    gl_FragDepth=clamp((gl_FragCoord.z+change.x)/(1.+change.y),0.,1.);
  #endif
  #ifdef TREE_DEPTH
    gl_FragColor=vec4(0.);
  #else
    vec3 point=vWorld+vReach*offset;
    vec3 dir=point-cameraPosition;
    float d=length(dir);
    vec3 ray=dir/max(.01,d);
    // These normals are expressed in the same local frame as a twig in
    // the branch model. Retain their length as a measure of coherence.
    vec3 n=2.*form.rgb-1.;
    n.xz=mat2(vYaw.x,vYaw.y,-vYaw.y,vYaw.x)*n.xz;
    n=mix(vec3(.0,.45,.0),n,smoothstep(.08,.26,dot(n,n)));
    vec3 base=(t.rgb/t.a)*mix(vec3(.89,.926,.954),vec3(1.11,1.082,.98),vYaw.z);
    base*=(1.-.13*uWet)*.968;
    float access=skyAccess(point.xz,5.);
    float shade=cloudLight(point);
    if(uShadowInfo.x>0.){
      vec3 p=(uSunMatrix*vec4(point+uSun*(uShadowInfo.z*.95),1.)).xyz;
      shade*=mix(1.,texture(uShadow,p),shadowCoverage(p));
    }
    float through=sq(max(0.,dot(ray,uSun)));
    float direct=.22+.68*max(.0,dot(n,uSun))+.34*through;
    vec3 c=base*base*(uAmbient*(.73+.17*n.y)*access+uLight*direct*shade);
    gl_FragColor=display(haze(c,ray,d,point.y));
  #endif
}
