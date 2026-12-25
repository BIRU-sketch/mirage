attribute vec2 catalog;
uniform vec4 uCelestial;
uniform float uNight, uHumidity;
uniform vec3 uMoon;
uniform vec4 uOrbits;
uniform vec2 uFilm;
varying vec3 vFlux;

void main(){
  // The catalogue is equatorial. Rotate by the local sidereal angle
  // and tilt towards the astronomical pole at 8.98 degrees north.
  float c=position.x*uCelestial.y+position.y*uCelestial.x;
  float s=position.x*uCelestial.x-position.y*uCelestial.y;
  vec3 d=vec3(-s,.15609*position.z+.987743*c,.15609*c-.987743*position.z);
  float mag=catalog.x*.001,bv=catalog.y*.001;
  float city=exp(-length(cameraPosition.xz-vec2(-120.,-3700.))*.000104)*
    (1.-smoothstep(800.,3200.,cameraPosition.y));
  float air=smoothstep(.025,.329,d.y);
  float contrast=(1.-.82*city)*(.995-.41*uCelestial.w)*(1.-uHumidity*.84);
  float flux=pow(10.,-.169*mag)*(.51+.61*contrast);
  float gate=1.-smoothstep(2.76+2.64*contrast,4.74+2.13*contrast,mag);
  if(d.y<.014||dot(d,uMoon)>cos(uOrbits.y)||gate<.01){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vFlux=vec3(0.);
    return;
  }
  vec3 tint=mix(vec3(.565,.759,1.),vec3(1.),smoothstep(-.41,.44,bv));
  tint=mix(tint,vec3(1.,.606,.371),smoothstep(.56,1.76,bv));
  vFlux=tint*(.537+1.29*contrast)*min(.86,flux)*air*gate*uNight;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position.z=.0;
  #else
    gl_Position.z=gl_Position.w;
  #endif
  gl_PointSize=clamp((2.07+2.24*flux)*sqrt(uFilm.y/840.),2.25,6.2);
}

