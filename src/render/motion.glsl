attribute vec4 placement;
attribute vec4 tangent;
attribute vec4 inks;
varying vec3 vWorld;
mat3 basis(){
  vec3 a=normalize(vec3(tangent.x,tangent.z,tangent.y));
  vec3 c=normalize(vec3(-a.z,0.,a.x));
  return mat3(a,cross(c,a),c);
}
