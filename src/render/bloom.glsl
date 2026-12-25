varying vec2 vScreen;
uniform sampler2D uResolved;
uniform vec2 uPixel;
uniform float uNight;
uniform float uCinema;
uniform vec3 uSolar;
uniform float uAspect;

vec3 bright(vec2 p){
  vec3 col=texture2D(uResolved,p).rgb;
  float l=max(dot(col,vec3(.28,.57,.15)),max(col.x,max(col.y,col.z))*.81);
  return col*col*smoothstep(.694-.32*uNight,1.05-.12*uNight,l);
}
void main(){
  vec2 uv=vScreen;
  vec2 h=uPixel*1.1;
  vec3 bloom=(bright(uv+h)+bright(uv-h)+bright(uv+vec2(h.x,-h.y))+bright(uv+vec2(-h.x,h.y)))*.25;
  // Modest veiling glare. Reject the sun when occluded by the city and
  // suppress it behind cloud by sampling the sky around the disk.
  if(uSolar.z>.001){
    vec2 delta=(uv-uSolar.xy)*vec2(uAspect,1.);
    float radius=dot(delta,delta);
    vec4 sun=texture2D(uResolved,uSolar.xy);
    float clear=smoothstep(.771,.88,sun.a)*smoothstep(.904,1.,sun.g)*uSolar.z;
    float flare=exp(-radius*13.)*.186+exp(-radius*180.)*.364;
    flare+=uCinema*.208*exp(-abs(delta.y)*342.-abs(delta.x)*4.7);
    bloom+=vec3(1.,.628,.275)*flare*clear;
  }
  gl_FragColor=vec4(bloom,0.);
}
