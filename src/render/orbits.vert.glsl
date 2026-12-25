attribute float body;
attribute vec3 axis;
varying vec3 vDirection,vPoint;
flat varying float vPlanet;
void main(){
  vPoint=position;
  vDirection=axis;
  vPlanet=body;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
