// Cheap secondary view for reflections. Encode radiance in RGB and
// logarithmic distance in alpha. Untouched pixels are the open sky.
varying vec3 vWorld,vNormal;
varying vec2 vUv;
flat varying vec4 vStyle;
#ifdef RESERVOIR
uniform float uBankHeight;
#endif
void main(){
  #ifdef RESERVOIR
    if(vWorld.y<uBankHeight-.02)discard;
  #endif
  vec3 r=vWorld-cameraPosition;
  float d=length(r);
  vec3 dir=r/d;
  vec3 n=normalize(vNormal);
  float kind=vStyle.x;
  vec3 base=vec3(.378,.411,.436),radiance=vec3(0.);
  float glass=0.;
  #ifdef REFLECT_ROADS
    n=vec3(0.,1.,0.);
    float edge=vStyle.y-abs(vUv.x);
    float spacing=abs(fract(vUv.y*.032)-.5);
    float k=1.-smoothstep(0.,.29,spacing);
    float line=1.-smoothstep(.0,.48,abs(edge-.38));
    base=kind==8.?vec3(.18,.24,.19):vec3(.27,.287,.327)+.09*line;
    float beam=smoothstep(.3,.95,kind)*(.45+.55*k);
    radiance=vec3(.455,.27,.116)*uLighting*beam*(.37+.33*line);
  #elif defined(REFLECT_SITE)
    kind=mod(kind,16.);
    base=mod(floor(vStyle.y/vec3(65536.,256.,1.)),256.)/255.;
    if(kind==3.)radiance=base*base*vStyle.z*(uLighting+vStyle.w);
    if(kind==2.||kind==9.)glass=1.;
    if(kind==7.)base=vec3(.6,.65,.74);
  #else
    float seed=vStyle.z;
    float k=fract(seed*.3179);
    if(n.y>.58){
      float roof=vStyle.y;
      base=mix(vec3(.325,.352,.386),vec3(.716,.708,.673),k);
      if(roof==2.)base*=vec3(1.,.523,.41);
      if(roof==3.)base*=vec3(.43,.77,1.);
    }else{
      base=mix(vec3(.41,.367,.322),vec3(.707,.66,.575),k);
      if(kind>=8.&&kind<=10.){
        glass=.89;
        base=vec3(.199,.261,.323);
        if(kind==9.)base*=vec3(1.4,1.,.78);
      }else if(vStyle.w>5.)glass=.38;
    }
    base*=.82+.34*k;
  #endif
  vec3 col=illuminate(base,n,.81,1.);
  if(glass>.01&&abs(n.y)<.8){
    vec2 pos=vUv*vec2(.272,.27);
    vec2 floorID=floor(pos);
    float row=hash12(vec2(floorID.y,31.));
    float desk=hash12(floorID);
    vec2 pixel=fwidth(pos);
    float bay=(1.-stripAA(pos.x,.057,pixel.x))*(1.-stripAA(pos.y,.09,pixel.y));
    float occ=step(.59,.63*desk+.37*row);
    vec3 pane=mix(col,uHorizon*.275,.38)*(.56+.28*desk);
    pane+=mix(vec3(.915,.544,.197),vec3(.55,.692,.742),step(.796,row))*uLighting*occ*.81;
    col=mix(col,pane,glass*bay);
  }
  col=haze(col+radiance,dir,d,vWorld.y);
  #ifdef RESERVOIR
    // Here alpha is coverage. The glass probe uses its own depth encoding.
    gl_FragColor=vec4(sqrt(max(vec3(0.),col))*.759,1.);
  #else
    gl_FragColor=vec4(sqrt(max(vec3(0.),col))*.759,log2(1.+d)*.08);
  #endif
}

