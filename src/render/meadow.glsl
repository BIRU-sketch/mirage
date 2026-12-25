uniform sampler2D uMeadow;
  varying vec2 vUv;
  varying vec3 vWorld,vLeaf;
  void main(){
    vec4 t=texture2D(uMeadow,vUv);
    float feet=1.-smoothstep(.059,.16,vLeaf.x);
    float side=abs(fract(vUv.x*2.)-.5)*2.;
    // Avoid a ruler-straight edge when these blades meet sloping soil.
    feet+=smoothstep(.53,.925,side)*(1.-smoothstep(.09,.46,vLeaf.x));
    if(t.a<.471+.1*fract(29.88*vLeaf.y)+feet*(.475+.17*fract(vUv.x*124.)))discard;
    vec3 ray=vWorld-cameraPosition;
    float d=length(ray);
    ray/=d;
    vec3 up=vec3(0.,1.,0.);
    float shade=cloudLight(vWorld)*castLight(vWorld,up);
    vec3 leaf=t.rgb*mix(vec3(.764,.66,.504),vec3(.76,.791,.72),vLeaf.z);
    float toTip=smoothstep(.042,.542,vLeaf.x);
    leaf=mix(leaf,mix(vec3(.406,.358,.234),vec3(.257,.331,.192),smoothstep(.53,.95,vLeaf.z)),.335);
    leaf*=.533+.389*toTip+.177*vLeaf.y;
    leaf*=1.-.16*uWet;
    vec3 lit=illuminate(leaf,up,.51+.277*toTip,shade*.785);
    lit+=leaf*uLight*shade*sq(sat(dot(uSun,ray)))*toTip*.189;
    gl_FragColor=display(haze(lit,ray,d,vWorld.y));
  }
