// Sky-view table. Units for the integration are kilometres. One axis
// resolves the sunward azimuth and one resolves the apparent horizon.
// This pass runs when the sun elevation, weather or observer height changes.
varying vec2 vScreen;
uniform sampler2D uColumns;
uniform float uObserver,uTurbidity;
uniform vec3 uSun;
const float R=6371.;
const vec3 rayleigh=vec3(.005802,.013558,.03310);
const vec3 ozone=vec3(.000650,.001881,.000085);

vec3 transmittance(float h,float up,float mie){
  vec2 uv=vec2(.5+.5*sign(up)*sqrt(abs(up)),sqrt(max(0.,h)*.01));
  const vec2 grid=vec2(256.,112.);
  vec4 data=textureLod(uColumns,(.5+uv*(grid-1.))/grid,0.);
  vec3 column=data.rgb*data.rgb*vec3(768.,288.,1152.)/max(data.a*data.a,.001);
  return data.a*exp(-column.x*rayleigh-column.y*mie-column.z*ozone);
}
void main(){
  float r=R+uObserver;
  float up=vScreen.y*vScreen.y;
  float azimuth=1.-2.*vScreen.x*vScreen.x;
  float mu=clamp(up*uSun.y+azimuth*sqrt(max(0.,(1.-up*up)*(1.-uSun.y*uSun.y))),-1.,1.);
  float p=r*up;
  float tMax=sqrt(p*p+(100.-uObserver)*(2.*R+100.+uObserver))-p;
  float rayPhase=.0596831*(1.+mu*mu);
  const float g=.78;
  float hg=max(.025,1.+g*g-2.*g*mu);
  float miePhase=.07957747*(1.-g*g)/(hg*sqrt(hg));
  float aerosol=.00444*uTurbidity;
  vec3 radiance=vec3(0.),through=vec3(1.);
  // Shorten steps near the observer where the density changes quickly.
  const int count=20;
  float prev=0.;
  for(int i=1;i<=count;i++){
    float f=float(i)/float(count);
    float end=tMax*f*f;
    float dt=end-prev;
    float t=(end+prev)*.5;
    prev=end;
    float radial=sqrt(r*r+t*(2.*p+t));
    float h=max(0.,radial-R);
    float solar=(r*uSun.y+t*mu)/radial;
    vec3 beam=transmittance(h,solar,aerosol);
    vec3 air=rayleigh*exp(-h*.125);
    float haze=aerosol*exp(-h*.833333);
    vec3 absorption=ozone*max(0.,1.-abs(h-25.)*.066667);
    vec3 extinction=air+haze+absorption;
    vec3 slice=exp(-extinction*dt);
    vec3 source=air*rayPhase+haze*(.899*miePhase);
    // Diffuse fill approximates secondary scattering from the lit sky.
    vec3 secondary=(air+haze*.87)*vec3(.0064,.0116,.0215)*smoothstep(-.13,.31,solar);
    radiance+=through*(beam*source+secondary)*(1.-slice)/max(vec3(.00000001),extinction);
    through*=slice;
  }
  vec3 energy=radiance*vec3(12.6,12.4,12.1);
  // Bounded, monotonic encoding for portable, bilinear RGB8 storage.
  gl_FragColor=vec4(sqrt(energy/(energy+1.)),1.);
}

