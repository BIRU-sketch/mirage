varying vec3 vRay;
varying vec2 vScreen;
uniform sampler2D uCloudLayer,uLunar;
uniform float uAloft;
uniform vec4 uOrbits,uCelestial;
uniform vec3 uMoon;

vec3 moonDisk(vec3 rd,float radius,float pixel){
  // Project the Moon's approximate north pole from the equatorial frame.
  float cq=-uCelestial.x*.398;
  vec3 pole=vec3(-uCelestial.y*.398,.1432+.98774*cq,.15609*cq-.9057);
  vec3 xaxis=normalize(cross(uMoon,pole));
  vec3 yaxis=cross(xaxis,uMoon);
  vec2 p=vec2(dot(rd,xaxis),dot(rd,yaxis))/radius;
  float z=sqrt(max(.000001,1.-dot(p,p)));
  vec3 n=xaxis*p.x+yaxis*p.y-uMoon*z;
  float latitude=asin(clamp(p.y,-1.,1.))+uOrbits.w;
  float longitude=atan(p.x,z)+uOrbits.z;
  vec2 uv=vec2(longitude*.15915494,.5-latitude*.318309886);
  float mip=max(.0,log2(pixel*49./radius));
  float albedo=textureLod(uLunar,uv,mip).r;
  float m=max(.0,dot(n,uSun));
  float diffuse=m*(.23+.83/max(.055,m+z));
  vec3 tint=mix(vec3(1.,.626,.33),vec3(.862,.928,1.),smoothstep(.0,.29,rd.y));
  return tint*albedo*(.036+(2.59+2.17*uNight)*diffuse)*(1.-.68*uHumidity);
}
void main(){
  vec3 rd=normalize(vRay);
  vec3 color=sky(rd);
  float pixel=max(length(dFdx(rd)),length(dFdy(rd)));
  float spot=length(rd-uSun);
  float moon=length(rd-uMoon);
  float edge=max(pixel*.683,.000054);
  float moonlight=uNight*uCelestial.w;
  color+=vec3(.654,.822,1.)*moonlight*(.000731/(moon+.008)+.056*exp(-moon*34.));
  if(moon<uOrbits.y+edge&&rd.y>-.025){
    float mask=1.-smoothstep(uOrbits.y-edge,uOrbits.y+edge,moon);
    color+=moonDisk(rd,uOrbits.y,pixel)*mask;
  }
  float disk=1.-smoothstep(uOrbits.x-edge,uOrbits.x+edge,spot);
  color+=vec3(10.9,7.2,4.5)*disk+vec3(1.,.619,.29)*exp(-spot*24.)*3.6*(1.-uNight);
  vec2 suv=rd.xz/max(rd.y+.05,.02);
  float wisp=texture2D(uFields,suv*.135+uTime*.00039).g;
  color=mix(color,uHorizon,smoothstep(.55,.88,wisp)*.28*uCloud*smoothstep(.04,.21,rd.y));
  color=mix(color,horizon(rd),1.-smoothstep(-.025,.016,rd.y));
  vec3 pixelRGB=display(color).rgb;
  vec4 cloud=texture2D(uCloudLayer,vScreen)*(1.-uAloft);
  gl_FragColor=vec4(pixelRGB*(1.-cloud.a)+cloud.rgb,1.);
}

