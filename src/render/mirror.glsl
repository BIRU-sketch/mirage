varying vec3 vWorld;
uniform float uBankHeight;
#ifdef BANK_TREE
  varying vec2 vUv;
  uniform sampler2D uTree;
#else
  varying vec3 vNormal;
  uniform sampler2D uCover;
#endif

// Below the shoreline the virtual camera sees through the lake bed.
// The target has no background. An empty pixel gets reflected sky.
void main(){
  if(vWorld.y<uBankHeight-.021)discard;
  vec3 offset=vWorld-cameraPosition;
  float d=length(offset);
  vec3 col;
  #ifdef BANK_TREE
    vec4 t=texture2D(uTree,vUv);
    if(t.a<.436)discard;
    vec3 tone=t.rgb/t.a*(1.-.13*uWet);
    col=tone*tone*(uAmbient*.61+uLight*.459*cloudLight(vWorld));
  #else
    vec3 photo=textureLod(uOrtho,vWorld.xz/49152.+.5,0.).rgb;
    vec4 land=textureLod(uCover,vWorld.xz/40960.+.5,0.);
    vec3 paint=mix(vec3(.336,.302,.198),vec3(.177,.243,.126),smoothstep(.02,.356,land.r));
    vec3 sampleLand=mix(paint,photo*.853,smoothstep(300.,2150.,d));
    sampleLand=mix(sampleLand,vec3(.133,.189,.128),land.a*.63);
    col=illuminate(sampleLand,normalize(vNormal),.677,cloudLight(vWorld)*.86);
  #endif
  col=haze(col,offset/max(d,.0001),d,vWorld.y);
  gl_FragColor=vec4(sqrt(max(vec3(0.),col))*.759,1.);
}
