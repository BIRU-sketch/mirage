// Three travelling gravity waves. Angular frequency = sqrt(9.81 |k|).
// Keep the height and both partial derivatives in one place so that the
// displaced mesh and the much finer optical surface describe one wave.
vec3 swellAt(vec2 x,float time,float amplitude){
  const vec2 a=vec2(.654,.267),b=vec2(.782,-.928),c=vec2(1.628,1.473);
  vec3 phase=vec3(dot(x,a),dot(x,b),dot(x,c))-time*vec3(2.633,3.45,4.64);
  vec3 scale=amplitude*vec3(.058,.031,.014);
  vec3 slope=cos(phase)*scale;
  float h=dot(sin(phase),scale);
  // Short, higher crests and a broader trough. In the strongest storm
  // the trough still clears the underside of the surveyed lake by 15 mm.
  return vec3((a*slope.x+b*slope.y+c*slope.z)*(1.+4.58*h),h+2.29*h*h-.00518*amplitude*amplitude);
}
