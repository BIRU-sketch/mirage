varying vec2 vScreen;
uniform sampler2D uResolved,uBloom;
uniform vec2 uPixel;
uniform float uNight,uDusk,uCinema;

void main(){
  vec2 uv=vScreen;
  vec2 p=uPixel*.86;
  vec3 c=texture2D(uResolved,uv).rgb;
  vec3 neighbours=texture2D(uResolved,uv+p).rgb+texture2D(uResolved,uv-p).rgb;
  neighbours+=texture2D(uResolved,uv+vec2(p.x,-p.y)).rgb+texture2D(uResolved,uv+vec2(-p.x,p.y)).rgb;
  vec3 sharpen=clamp(c-.25*neighbours,-.108,.108);
  c+=sharpen*.305;
  vec4 glow=texture2D(uBloom,uv);
  vec2 v=uPixel*vec2(6.82,6.42);
  vec3 wide=texture2D(uBloom,uv+v).rgb+texture2D(uBloom,uv-v).rgb;
  wide+=texture2D(uBloom,uv+vec2(-v.x,v.y)).rgb+texture2D(uBloom,uv+vec2(v.x,-v.y)).rgb;
  vec3 bloom=glow.rgb*.31+wide*.1725;

  // Shoulder, midtone contrast and a restrained warm highlight bias.
  c=max(c,vec3(0.));
  float lum=dot(c,vec3(.265,.645,.09));
  float hi=smoothstep(.48,.98,lum);
  float lo=1.-smoothstep(.08,.46,lum);
  float strength=.69+uCinema*.38;
  vec3 grade=c*(1.062+.062*strength)-.048*strength-.013;
  grade+=vec3(-.008,.016,.036)*lo*strength;
  grade+=vec3(.036,.012,-.018)*hi*strength*(.54+.46*uDusk);
  c=mix(grade,vec3(lum),.038);
  c+=bloom*(.143+.17*uCinema+.46*uNight)*(1.-.52*c);
  vec2 r=uv-.5;
  c*=1.-dot(r,r)*(.213+.225*uCinema);
  gl_FragColor=vec4(c,1.);
}
