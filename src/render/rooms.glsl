// Window-space box projection. Each cell of the 3x3 atlas depicts a
// single room from one fixed view outside its missing front wall.
// Reproject the camera ray through that wall onto a side or the back.
// This keeps the rear wall anchored while exposing the ceiling on ascent.
uniform sampler2D uRooms;
vec3 behindGlass(vec3 rd,vec3 n,vec2 bay,vec2 size,float seed,float residence,float age,float footprint){
  vec2 p=fract(vec2(-bay.x,bay.y))-.5;
  float endWall=max(.015,-dot(rd,n))*.268;
  vec2 ray=vec2(dot(rd.xz,vec2(n.z,-n.x)),rd.y)/size;
  vec2 sides=(.5-sign(ray)*p)/max(vec2(.0001),abs(ray));
  float distanceIn=min(1./endWall,min(sides.x,sides.y));
  float depth=distanceIn*endWall;
  vec2 projected=(p+ray*distanceIn)/(1.+1.28*depth);
  float cell=hash12(floor(bay)+seed);
  vec2 room=vec2(floor(3.*fract(12.142*cell)),cell>.762?2.:residence);
  // Mirror a few suites. Use an explicit mip to prevent derivatives
  // leaking the unrelated room next door through a dividing wall.
  vec2 coord=projected*vec2(cell<.5?.95:-.95,-.95)+.5;
  float lod=clamp(log2(max(1.,footprint*float(textureSize(uRooms,0).x)*.31)),0.,4.);
  vec3 roomRGB=textureLod(uRooms,(room+coord)/3.,lod).rgb;
  vec3 exposure=mix(vec3(.74,.848,.964),vec3(1.04,.941,.75),fract(cell*21.18));
  float reveal=1.-smoothstep(.454,.501,max(abs(p.x),abs(p.y)));
  float reach=.62+.38*max(.0,-dot(rd,n));
  return roomRGB*roomRGB*exposure*reach*reveal*(.92-.24*age);
}
float glassRange(float dist){
  return (1.-smoothstep(42.,78.+112.*uReflection,dist))*sat(uReflection*4.);
}

