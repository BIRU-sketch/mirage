import * as T from 'three'
import {LightGrid,maxLights,width,spacing,rows} from '../world/fixtures.ts'
import type {Climate} from './climate.ts'
import type {StallLamps} from '../world/stallLamps.ts'

const vertexShader=/* glsl */`
  uniform sampler2D uLocal;
  uniform float uLampPixels;
  uniform float uHumidity,uLighting;
  varying vec3 colour;
  void main(){
    int start=(gl_VertexID+1)*2;
    ivec2 uv=ivec2(start%128,128+start/128);
    vec4 emitter=texelFetch(uLocal,uv,0);
    vec4 source=texelFetch(uLocal,uv+ivec2(1,0),0);
    vec3 toEye=cameraPosition-emitter.xyz;
    float d=max(.35,length(toEye));
    float visible=1.-source.w*smoothstep(.01,.41,toEye.y/d);
    vec3 p=emitter.xyz+toEye/d*.283;
    vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
    float spread=(1.+uHumidity*2.21)*(.101*emitter.w+.25);
    gl_PointSize=clamp(spread*uLampPixels/max(1.,clip.w),4.,161.);
    gl_Position=clip;
    colour=source.rgb*uLighting*visible*(1.-smoothstep(147.,255.,d))*smoothstep(.38,1.25,d);
  }`
const fragmentShader=/* glsl */`
  varying vec3 colour;
  uniform float uHumidity;
  void main(){
    vec2 xy=gl_PointCoord*2.-1.;
    float r2=dot(xy,xy);
    float tail=max(0.,1.-r2);
    float core=.491/(1.+r2*136.);
    float glow=(.117+.12*uHumidity)/(1.+r2*9.);
    gl_FragColor=vec4(colour,tail*tail*(core+glow));
  }`

/** The camera's local light grid is shared by all material families.
 * Sources are collected from the very same geometry packets as the
 * fixtures. A single additive point draw supplies their visible glows. */
export class Lighting {
  private grid=new LightGrid()
  private data=new T.DataTexture(this.grid.pixels,width,rows,T.RGBAFormat,T.FloatType)
  readonly glow:T.Points
  private version=-1
  private last=-1e5
  private x=-1e5
  private z=-1e5
  private clock=-1e5
  private stalls=-1
  enabled=true
  forceBudget=0
  get active(){return this.glow.visible?this.grid.count:0}
  constructor(private climate:Climate,private groups:T.Group[],private market:StallLamps){
    const u=climate.uniforms
    u.uLocal.value=this.data
    this.data.name='Neighbourhood lighting'
    this.data.needsUpdate=true
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(maxLights*3),3))
    g.setDrawRange(0,0)
    const m=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
    this.glow=new T.Points(g,m)
    this.glow.name='Streetlamp glow'
    this.glow.frustumCulled=false
    this.glow.renderOrder=9
    this.glow.visible=false
  }
  update(camera:T.PerspectiveCamera,altitude:number,version:number,height:number,compact:boolean){
    const u=this.climate.uniforms
    if(!this.enabled||u.uLighting.value<.006||altitude>382){
      this.glow.visible=false
      u.uLampGrid.value.z=0
      return
    }
    const {x,z}=camera.position,t=this.climate.elapsed
    u.uLampPixels.value=height*camera.projectionMatrix.elements[5]*.5
    const dist2=(this.x-x)**2+(this.z-z)**2
    const phase=this.market.phase(x,z,this.climate.hour)
    const dim=phase!==this.stalls&&(Math.abs(phase-this.stalls)>5||t-this.last>.17)
    if(dist2>39**2||version!==this.version&&t-this.last>.19||this.clock>t||dim){
      this.stalls=phase
      this.last=t
      this.x=x;this.z=z;this.version=version
      this.grid.reset(x,z)
      if(phase>=0)this.grid.add(this.market.lights(phase))
      for(const group of this.groups)for(const o of group.children){
        if(!(o instanceof T.Mesh))continue
        const lights=o.geometry.userData.lights
        if(lights)this.grid.add(lights)
      }
      this.grid.finish()
      this.data.needsUpdate=true
      this.glow.geometry.setDrawRange(0,this.grid.count)
    }
    this.clock=t
    u.uLampLimit.value=this.forceBudget||(compact?4:8)
    this.glow.visible=this.grid.count>0
    u.uLampGrid.value.set(this.grid.x,this.grid.z,this.glow.visible?1/spacing:0)
  }
}
