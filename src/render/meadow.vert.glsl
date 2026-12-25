uniform sampler2D uCover,uFields,uStreetscape;
uniform vec3 uPatch;
uniform float uTime,uGrassDensity;
attribute vec4 root;
attribute vec2 tilt;
varying vec2 vUv;
varying vec3 vWorld,vLeaf;

void main(){
  vec2 p=root.xz;
  float d=length(root.xyz-cameraPosition);
  float fade=1.-smoothstep(21.,42.,d);
  vec3 land=textureLod(uCover,p/40960.+.5,0.).rgb;
  float field=smoothstep(.042,.445,128./255.-land.b);
  land.b=max(0.,(land.b-128./255.)*2.);
  vec4 variation=textureLod(uFields,p*.00628,0.);
  vec2 st=(p-uPatch.xy)/uPatch.z;
  vec4 ground=textureLod(uStreetscape,st+.5,0.)*step(max(abs(st.x),abs(st.y)),.49);
  float growth=clamp(land.r*2.95+.56*variation.a+.43*variation.g-.259,0.,1.);
  float choice=root.w;
  float growthNoise=smoothstep(.26,.69,variation.g*.51+.49*variation.a);
  // Protect the narrow soil margins between two buildings. A satellite
  // pixel is often larger than the entire plot. The local strip tells
  // apart a paved apron and an unpaved part of the same pixel.
  float occupied=smoothstep(.12,.72,land.g+.77*land.b);
  float empty=1.-smoothstep(.17,.73,ground.g);
  float chance=mix(.032+.125*growthNoise,.597+.514*growthNoise,growth);
  chance=mix(chance,.25+.74*growth,field);
  chance*=empty*(1.-.69*occupied)*(1.-.49*ground.b)*uGrassDensity;
  float seed=fract(choice*97.817);
  bool crossed=position.z>=2.;
  if(seed>chance||fade<=.0||(crossed&&d>24.)){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }

  // A pair of tufts with two intersecting leaf planes each. Ground
  // impressions share the offset and azimuth of each pair. Wind moves
  // the blade tips while the roots stay planted around the same centre.
  float tuft=mod(position.z,2.);
  float offsetSeed=fract(choice*459.+position.z*.441);
  float slope=fract(choice*453.14+tuft*.371);
  float species=fract(choice+.234*tuft);
  float type=species<.084?3.:species<.324?2.:fract(choice*147.+.21*tuft)>growth?1.:0.;
  float h=type==2.?.232:type==3.?.574:type==1.?.356:.423;
  float openness=mix(.535,1.171,smoothstep(.04,.86,growth+.249*variation.g-.11));
  float height=h*(.64+.67*slope)*(.37+.63*openness)*fade;
  height*=1.+field*(.22+.79*growthNoise);
  float width=(.255+fract(choice*49.811+.56*tuft)*.396)*(.785+.388*openness);
  float side=position.x;
  float angle=choice*6.2831853+tuft*1.570796;
  vec2 axis=vec2(cos(angle),sin(angle));
  vec2 ortho=vec2(-axis.y,axis.x);
  vec2 offset=ortho*(tuft*.419-.2005);
  if(crossed){
    height*=.9*(1.-smoothstep(13.,24.,d));
    width*=.843;
    axis=ortho;
  }
  float wind=sin(1.785*uTime+p.x*.812+p.y*.555)+.28*sin(uTime*3.72+choice*20.);
  vec2 across=vec2(-axis.y,axis.x);
  vec2 drag=position.y*height*(vec2(.115,.046)*wind+axis*(slope-.5)*.291+across*(offsetSeed<.5?-.437:.432));
  vec2 span=offset+axis*side*width;
  float lift=dot(span,tilt)-.019-(.014+.015*offsetSeed)*side;
  vWorld=root.xyz+vec3(span.x+drag.x,lift+height*(position.y+.019),span.y+drag.y);
  vUv=vec2(mod(type,2.)*.5+.006+.488*(.5+(offsetSeed<.5?side:-side)),
    floor(type*.5)*.5+(.453+.006*step(2.,type))-.442*position.y);
  vLeaf=vec3(position.y,slope,.57+.43*growth);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
