import * as T from 'three'
import type {Climate} from './climate.ts'
import atmosphere from './atmosphere.glsl?raw'

const vertex=`
  attribute vec4 specimen;
  uniform float uTime;
  varying vec3 vWorld;
  varying vec4 vLeaf;
  varying vec2 vUv;
  void main(){
    float kind=mod(specimen.w,4.);
    float h=floor(specimen.w*.25)*.1;
    vec2 uv0=vec2(mod(kind,2.),step(1.5,kind))*.5;
    float seed=fract(dot(specimen.xz,vec2(.6845,.2745)));
    float level=position.y;
    float side=seed*6.2831853+position.z*1.5707963;
    float u=position.x*.5;
    float radius=(.868+seed*.343)*h;
    vec2 tangent=vec2(cos(side),sin(side));
    float wind=sin(uTime*1.85+specimen.z*.705+specimen.x*.178)
              +sin(uTime*3.+specimen.z*.301+seed*5.7)*.237;
    float amount=kind==0.?.041:kind==1.?.017:kind==2.?.044:.011;
    vec2 axis=vec2(-tangent.y,tangent.x);
    vec2 stir=vec2(.837,.57)*amount*wind*level*level;
    vec2 offset=(tangent*u+axis*(level*level*(seed-.5)*.157)+stir)*radius;
    vWorld=specimen.xyz+vec3(offset.x,level*h*(.938+position.z*.062),offset.y);
    vec2 uv=vec2((seed<.5?u:-u)+.5,1.-level);
    vUv=uv0+vec2(.004,.006)+vec2(.492,.483)*uv;
    vLeaf=vec4(tangent.xy*u,level,seed);
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  }`
const sample=`
  uniform sampler2D uSpecimen;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec4 vLeaf;
  vec3 plant(){
    vec4 t=texture2D(uSpecimen,vUv);
    // The source carries traces of the light matte between fine reeds.
    // Remove its neutral component before filtering the lit colour.
    float pale=min(min(t.r,t.g),t.b);
    float opacity=t.a*(1.-smoothstep(.448,.768,pale));
    if(opacity<.525)discard;
    float white=clamp(pale-.056,0.,.66)*.916;
    return (t.rgb-white)*vec3(.86,.899,.773)/(1.-white);
  }`
const frag=atmosphere+sample+`
  void main(){
    vec3 leaf=plant();
    vec3 delta=vWorld-cameraPosition;
    float d=length(delta);
    if(d>137.+vLeaf.w*64.)discard;
    vec3 rd=delta/d;
    float shade=smoothstep(.016,.754,vLeaf.z);
    vec3 n=normalize(vec3(vLeaf.x,.18+vLeaf.z*.692,vLeaf.y)-rd*.24);
    float sky=cloudLight(vWorld)*castLight(vWorld,n);
    vec3 albedo=leaf*vec3(.74,.791,.645)*(.526+.37*shade+.233*vLeaf.w)*(1.-uWet*.187);
    vec3 lit=illuminate(albedo,n,.62+shade*.306,sky);
    lit+=albedo*sky*uLight*(.035+.171*sq(sat(dot(rd,uSun))))*shade;
    gl_FragColor=display(haze(lit,rd,d,vWorld.y));
  }`

export function undergrowth(climate:Climate,texture:T.Texture){
  const mat=new T.ShaderMaterial({
    uniforms:{...climate.uniforms,uSpecimen:{value:texture}},
    vertexShader:vertex,fragmentShader:frag,side:T.DoubleSide
  })
  mat.userData.shadowFragment=sample+'void main(){plant();gl_FragColor=vec4(0.);}'
  const mesh=new T.Mesh(new T.InstancedBufferGeometry(),mat)
  mesh.name='Riverbank plants'
  mesh.castShadow=true
  mesh.renderOrder=3
  mesh.visible=false
  mesh.frustumCulled=false
  return mesh
}
export function clumps(data:Float32Array){
  const g=new T.InstancedBufferGeometry()
  const verts:number[]=[],tris:number[]=[]
  // Two segmented, wind-driven cards per clump.
  for(let i=0;i<2;i++){
    const a=6*i
    for(const y of [0,.54,1])verts.push(-1,y,i,1,y,i)
    for(const j of [a,a+2])tris.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('specimen',new T.InstancedBufferAttribute(data,4))
  g.setIndex(tris)
  g.instanceCount=data.length/4
  return g
}
