attribute vec4 channel;
  uniform float uTime,uWet;
  uniform sampler2D uRelief;
  uniform vec3 uBanks;
  varying vec3 vWorld,vNormal;
  varying vec4 vFlow;
  float h(ivec2 p){
    return texelFetch(uRelief,p,0).r;
  }
  vec3 slope(ivec2 a){
    return normalize(vec3(h(a-ivec2(1,0))-h(a+ivec2(1,0)),64.,h(a-ivec2(0,1))-h(a+ivec2(0,1))));
  }
  void main(){
    vWorld=position;
    vec2 delta=abs(position.xz-uBanks.xy);
    float fade=smoothstep(0.,50.,uBanks.z-max(delta.x,delta.y))*(1.-smoothstep(205.,308.,length(position-cameraPosition)));
    vWorld.y+=channel.w*fade;
    float wet=1.-smoothstep(-1.62,.02,channel.z);
    if(wet>.001){
      vec2 x=position.xz;
      vWorld.y+=fade*wet*(.028+.012*uWet)*sin(.654*x.x+.267*x.y-2.633*uTime);
    }
    vFlow=vec4(channel.xyz,fade);
    vec2 uv=position.xz/32.+768.;
    vec2 q=fract(uv);
    ivec2 i=ivec2(floor(uv));
    vNormal=slope(i)*(1.-max(q.x,q.y))+slope(i+ivec2(1))*min(q.x,q.y)
      +slope(i+(q.x>q.y?ivec2(1,0):ivec2(0,1)))*abs(q.x-q.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  }
