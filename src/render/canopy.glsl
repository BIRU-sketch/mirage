uniform sampler2D uSprays;
uniform sampler2D uCortex;
varying vec3 vWorld,vN;
varying vec2 vUv;
varying vec3 vTint;
flat varying vec2 vAtlas;

vec2 atlasBase(float index){
  return .5*vec2(mod(index,2.),floor(index*.5));
}
vec3 leaves(){
  float id=vAtlas.y-1.;
  vec2 st=atlasBase(id)+.5*(.005+.99*vUv);
  vec4 texel=texture2D(uSprays,st);
  // Suppress residual pale backing on the smallest gaps between leaflets.
  float pale=min(texel.r,min(texel.g,texel.b));
  #if defined(TREE_DEPTH) || defined(TREE_DIRECT)
    if(texel.a<.664||pale>.725)discard;
  #endif
  vec3 albedo=texel.rgb;
  if(id==0.)albedo*=vec3(.839,.916,.821);
  if(id==2.)albedo*=vec3(.89,.879,.937);
  albedo*=1.-.53*smoothstep(.475,.717,pale);
  return albedo;
}

#ifdef TREE_DEPTH
void main(){
  if(vAtlas.y>.5)leaves();
  gl_FragColor=vec4(0.);
}
#else
vec3 bark(inout vec3 n,vec3 ray,float d){
  // Keep unwrapped derivatives at the vertical seam of the bark atlas.
  vec2 base=atlasBase(vAtlas.x);
  vec2 p=base+.009+.482*fract(vUv);
  vec2 dx=.482*dFdx(vUv),dy=.482*dFdy(vUv);
  vec3 c=textureGrad(uCortex,p,dx,dy).rgb;
  if(d<10.){
    float tap=.00123;
    vec3 du=textureGrad(uCortex,p+vec2(tap,0.),dx,dy).rgb-c;
    vec3 dv=textureGrad(uCortex,p+vec2(0.,tap),dx,dy).rgb-c;
    vec3 right=cross(n,vec3(.067,1.,.059));
    n=normalize(n-(right*du.g+cross(right,n)*dv.g)*1.47);
  }
  return c;
}

void main(){
  vec3 view=vWorld-cameraPosition;
  float d=length(view);
  vec3 ray=view/max(d,.001);
  vec3 n=normalize(vN);
  bool leaf=vAtlas.y>.5;
  vec3 base=leaf?leaves():bark(n,ray,d);
  base*=vTint.x*mix(vec3(1.,.992,1.04),vec3(1.051,1.,.874),vTint.y);
  float openness=skyAccess(vWorld.xz,vTint.z);
  float sunlight=castLight(vWorld,leaf?uSun:n)*cloudLight(vWorld);
  float diffuse=max(0.,dot(n,uSun));
  float through=sq(max(0.,dot(ray,uSun)));
  vec3 light;
  if(leaf){
    float backlit=.136+.309*through;
    vec3 front=uLight*(.12+.766*diffuse);
    vec3 transmitted=uLight*backlit*vec3(1.136,1.078,.715);
    light=uAmbient*(.62+.184*n.y)*openness+(front+transmitted)*(.16+.84*sunlight);
    base*=.777-.09*uWet;
  }else{
    light=uAmbient*(.82+.186*n.y)*openness+uLight*diffuse*sunlight;
    base*=.784-.197*uWet;
  }
  vec3 c=base*base*light;
  if(uLighting>.01&&d<38.)c+=lampsAt(vWorld,n,ray,d,base,.05);
  gl_FragColor=display(haze(c,ray,d,vWorld.y));
}
#endif
