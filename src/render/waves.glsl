// World-space, analytic wave packets. These are optical slopes (minus
// the height gradient), not colour decals. They bend both the reflected
// sky and the ray through the water into the stream bed.
uniform vec4 uDownwash[10];
vec2 rainImpact(vec2 p,float t){
  vec2 cell=floor(p);
  float h=hash12(cell);
  vec2 center=.24*(fract(vec2(13.71,27.19)*h)-.5);
  vec2 dx=fract(p)-.5-center;
  float r=length(dx),age=fract(h*19.52+t);
  float ring=r-.39*age;
  float pulse=(1.-smoothstep(.017,.105,abs(ring)))*(1.-smoothstep(.44,1.,age));
  return dx*(sin(77.*ring)*pulse/max(.031,r));
}
vec3 disturbance(vec3 at,float d,float rain){
  vec2 normal=vec2(0.);
  float froth=0.;
  if(d<14.){
    vec2 point=at.xz;
    if(rain>.01){
      vec2 drop=rainImpact(point*1.984,uTime*1.953);
      drop+=rainImpact(point*2.899+.367,uTime*2.317);
      normal+=drop*(.12*rain*(1.-smoothstep(5.,14.,d)));
    }
    // Pressure samples linger in world coordinates after the pilot has
    // passed. A hovering rotor drives waves outwards. A high pass has
    // no effect and a flight over one terrace cannot agitate another.
    for(int i=0;i<10;i++){
      vec4 samplePoint=uDownwash[i];
      float h=samplePoint.y-at.y;
      vec2 v=point-samplePoint.xz;
      float rr=dot(v,v);
      if(h<.01||h>4.86||rr>16.)continue;
      float strength=(1.-smoothstep(.34,4.86,h));
      float age=uTime-samplePoint.w;
      float r=sqrt(rr),front=.253+h*.107+1.576*age;
      float delta=r-front;
      float amp=strength*(1.-smoothstep(.83,1.807,age))*smoothstep(.0,.091,age);
      float envelope=(1.-smoothstep(.032,.456,abs(delta)))*amp/(.8+r);
      normal+=v/max(.059,r)*(cos(21.4*delta)*envelope*.146);
      froth=max(froth,envelope);
    }
  }
  return vec3(normal,froth);
}
// Fresnel for an air-water boundary. Avoid an almost mirror-like edge
// when a rough surface is integrated over many screen pixels.
float waterFresnel(vec3 view,vec3 n,float roughness){
  float b=1.-sat(-dot(view,n));
  return .02037+(.97963-.51*roughness)*b*b*b*b*b;
}
vec2 throughWater(vec3 rd,vec3 n,float depth){
  vec3 transmitted=refract(rd,n,.75019);
  return transmitted.xz*(depth/max(.35,-transmitted.y));
}
// Refracted light focuses into shifting ridges. Conserve average light
// by also darkening the intervening floor. Attenuate as they sub-pixel.
float sunNet(vec2 bed,vec2 lens,float d){
  vec2 p=bed*vec2(3.669,4.126)+lens*2.747;
  vec2 q=p+.671*sin(p.yx*1.137+uTime*vec2(-1.82,.946));
  float u=sin(q.x+q.y*.58+uTime*1.38);
  float v=sin(q.y-.72*q.x-1.78*uTime);
  float w=sin(q.x*.663+q.y*1.238+1.676*uTime);
  float ray=1.-smoothstep(.01,.286,abs(u+v+w*.573));
  float small=1.-smoothstep(13.,48.,d);
  return small*(ray*.72+ray*ray*.41-.091);
}
vec3 waterSun(vec3 refl,float light,float d,float slope){
  float focus=1.-smoothstep(22.,536.,d);
  float spec=max(0.,dot(refl,uSun));
  return uLight*light*((1.31+6.98*focus)*pow(spec,(232.+1926.*focus)/(1.+slope*2.9))
    +(.102+.213*slope)*pow(spec,64.));
}
