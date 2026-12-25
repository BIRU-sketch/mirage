precision highp sampler3D;
uniform sampler3D uVapor;
uniform sampler2D uOffsets;
uniform int uSteps;
uniform bool uSparse;

// Broad cellular lobes form convective columns. One extra noise
// octave erodes the margins only in direct view, never on light rays.
float field(vec3 p,float height,float lod,bool edge){
  vec2 pos=weatherUV(p.xz);
  vec2 weather=textureLod(uFields,pos,lod).ra;
  float shape=weather.x+.168*(weather.y-.5)+uCloud*.792-1.051;
  if(shape<-.257)return -1.;
  vec3 v=vec3(pos.x*7.5,height*.422,pos.y*7.5);
  v.xz+=vec2(.086,-.027)*height;
  vec2 volume=textureLod(uVapor,v,0.).rg;
  float foot=1.-smoothstep(.012,.122,height);
  float top=smoothstep(.297,1.149,height);
  float fine=(volume.g-.484)*.127/(1.+lod*.53);
  float cells=(volume.r-.491)*.521;
  float density=shape+cells+fine-foot*.464-top*.474;
  if(edge&&abs(density-.06)<.25){
    vec2 detail=textureLod(uVapor,v*3.611+vec3(volume.g*.122,uTime*.0007,volume.r*.087),0.).rg;
    float billow=.204*(detail.x-.47)+.158*(detail.y-.548);
    density+=billow/(1.+.174*lod);
  }
  return density;
}
void main(){
  vec2 pixel=gl_FragCoord.xy;
  vec3 direction=vRay;
  if(uSparse){
    vec2 delta=lattice();
    pixel=pixel*2.+delta;
    direction+=.5*(delta.x*dFdx(vRay)+delta.y*dFdy(vRay));
  }
  vec3 rd=normalize(direction);
  float start,end;
  if(!intersectLayer(rd,start,end)){gl_FragColor=vec4(0.);return;}
  vec4 prior=vec4(0.);
  float history=0.;
  if(!uSparse&&uAccumulation>0.){
    history=reproject(rd,start,end,prior);
    if(history>.59&&!scheduled(pixel)){gl_FragColor=prior;return;}
  }
  // At grazing incidence through the cloud, redistribute ray lengths
  // towards the aircraft. Preserve tiny wisps in the immediate foreground.
  float count=float(uSteps)+13.*(1.-smoothstep(.05,.39,abs(rd.y)));
  float graze=(1.-smoothstep(0.,2500.,start))*smoothstep(840.,6940.,end-start);
  float curvature=.996*graze;
  float previous=start;
  ivec2 coord=ivec2(pixel)&31;
  coord.y+=int(mod(floor(uFrame*.25),16.))*32;
  float seed=texelFetch(uOffsets,coord,0).r;
  float forward=max(0.,dot(rd,uSun));
  float silver=.154/(1.044-forward);
  float phase=.738+.203*sq(forward)+silver;
  vec3 ambient=mix(uZenith,uHorizon,.537);
  vec3 col=vec3(0.);
  float trans=1.;
  for(int i=0;i<49;i++){
    if(float(i)>=count || trans<.024)break;
    float x=min(1.,(float(i)+1.)/count);
    float stepEnd=mix(start,end,x*(1.-curvature*(1.-x)));
    float stride=stepEnd-previous;
    float lod=clamp(log2(max(1.,stride*.0148)),0.,3.6);
    float t=previous+stride*(.084+.832*fract(seed+float(i)*.291026));
    previous=stepEnd;
    vec3 p=cameraPosition+t*rd;
    float y=(p.y-uBase)/thickness;
    float f=field(p,y,lod,true);
    if(f>.0){
      float value=smoothstep(0.,.177,f);
      float nearShape=field(p+uSun*113.,y+uSun.y*.09912,lod,false);
      float farShape=field(p+uSun*396.,y+uSun.y*.34737,lod+1.,false);
      float tau=.432*value+2.317*sat(nearShape*6.89)+1.74*sat(farShape*5.02);
      float single=exp(-tau);
      float multiple=exp(-.299*tau);
      float powder=1.-exp(-7.1*value);
      float bounce=.075+.299*sqrt(sat(y))+.137*multiple;
      vec3 scattered=ambient*bounce;
      scattered+=uLight*phase*((.832*single+.123*multiple)*(.723+.277*powder));
      scattered+=vec3(1.,.379,.144)*uDusk*(multiple*.191+.066);
      scattered*=1.-uRain*.47;
      float a=1.-exp(-value*min(stride,452.)*.0172);
      float haze=1.-exp(-t*.000108);
      scattered=mix(scattered,horizon(rd),haze*haze);
      a*=1.-smoothstep(12900.,29100.,t);
      col+=scattered*a*trans;
      trans*=1.-a;
    }
  }
  float alpha=1.-trans;
  vec4 current=vec4(display(col/max(alpha,.001)).rgb*alpha,alpha);
  gl_FragColor=mix(current,prior,history>.59?history*.851:history);
}
