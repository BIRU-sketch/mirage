// The expensive march produced only one of four pixels in each quad.
// Reproject valid samples. At newly exposed borders use the neighbouring
// fresh rays to avoid dragging streaks out of the edge of the image.
uniform sampler2D uPatch;
uniform float uResponse;
varying vec2 vScreen;
void main(){
  vec3 rd=normalize(vRay);
  float start,end;
  if(!intersectLayer(rd,start,end)){gl_FragColor=vec4(0.);return;}
  vec4 prior;
  float history=reproject(rd,start,end,prior);
  bool fresh=scheduled(gl_FragCoord.xy);
  if(history>.59&&!fresh&&uResponse<.005){
    gl_FragColor=prior;
    return;
  }
  vec2 uv=vScreen-lattice()*.5/vec2(textureSize(uPatch,0));
  vec4 current=textureLod(uPatch,uv,0.);
  float settle=fresh?history*.851:step(.59,history);
  float blend=uResponse*(.634-.33*smoothstep(350.,2750.,start));
  gl_FragColor=mix(current,prior,settle*(1.-blend));
}
