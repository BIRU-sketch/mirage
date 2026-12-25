uniform sampler2D uStone;
varying vec3 vWorld,vNormal,vSurface;
void main(){
  vec3 v=vWorld-cameraPosition;
  float d=length(v);
  vec3 n=normalize(vNormal);
  float k=vSurface.x;
  vec2 uv=vec2(vWorld.x-.52*vWorld.y,vWorld.z+.67*vWorld.y)*.289;
  vec3 grain=texture2D(uStone,uv).rgb;
  float occlusion=smoothstep(.052,.69,vSurface.y);
  vec3 base=mix(vec3(.207,.211,.197),vec3(.345,.298,.246),k);
  base*=.573+grain*.967;
  base*=1.-.19*uWet-.227*(1.-occlusion);
  float shadow=cloudLight(vWorld)*castLight(vWorld,n);
  vec3 lit=illuminate(base,n,.31+occlusion*.59,shadow);
  float reflection=max(.0,dot(uSun,reflect(v/d,n)));
  lit+=uLight*shadow*(.037+.31*uWet)*pow(reflection,53.);
  gl_FragColor=display(haze(lit,v/d,d,vWorld.y));
}
