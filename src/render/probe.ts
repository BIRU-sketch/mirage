import * as T from 'three'
import type {Climate} from './climate.ts'
import type {Architecture} from './architecture.ts'
import type {City} from './blocks.ts'
import type {Streets} from './streets.ts'
import type {Drone} from '../flight/drone.ts'
import type {FrameBudget} from './performance.ts'
import type {Settings} from '../flight/settings.ts'
import {smooth} from '../world/geo.ts'
import atmosphere from './atmosphere.glsl?raw'
import vertexShader from './blocks.vert.glsl?raw'
import capture from './capture.glsl?raw'

type Point=[number,number,number]
const faces:[Point,Point][]=[
  [[1,0,0],[0,1,0]], [[-1,0,0],[0,1,0]],
  [[0,1,0],[0,0,-1]], [[0,-1,0],[0,0,1]],
  [[0,0,1],[0,1,0]], [[0,0,-1],[0,1,0]],
]
const cube=(size:number)=>new T.WebGLCubeRenderTarget(size,{
  generateMipmaps:true,depthBuffer:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,
})

/** Cache the local static scene in two RGB + log(distance) cubemaps.
 * Only the staging map is written. A six-frame cycle makes the whole
 * capture visible at once, with no half-old district during a map jump.
 * All proxy meshes share their source buffers and use a separate shader.
 */
export class Probe{
  private camera=new T.PerspectiveCamera(-90,1,.95,3490)
  private view=new T.Scene()
  private proxies=new WeakMap<T.Mesh,T.Mesh>()
  private blocks:T.ShaderMaterial
  private roads:T.ShaderMaterial
  private sites:T.ShaderMaterial
  private staging=cube(1)
  private ready=cube(1)
  private stageOrigin=new T.Vector3()
  private origin=new T.Vector3(0,-1e6,0)
  private light=new T.Vector3()
  private haze=0
  private version=-1
  private last=-1e6
  private face=-1
  private enabled=false
  captures=0
  draws=0
  triangles=0
  constructor(private climate:Climate,private city:City,private streets:Streets,private architecture:Architecture){
    const shader=(defines:Record<string,number>)=>new T.ShaderMaterial({
      vertexShader,fragmentShader:atmosphere+capture,uniforms:climate.uniforms,defines,
    })
    this.blocks=shader({BLOCK_INSTANCES:1})
    this.sites=shader({REFLECT_SITE:1})
    this.roads=shader({REFLECT_ROADS:1})
    this.roads.side=T.DoubleSide
    this.view.matrixWorldAutoUpdate=false
  }
  compile(renderer:T.WebGLRenderer){
    const parts=new T.Scene()
    for(const m of [this.blocks,this.sites,this.roads])parts.add(new T.Mesh(undefined,m))
    return renderer.compileAsync(parts,this.camera)
  }
  private bind(mesh:T.Mesh,material:T.Material){
    let proxy=this.proxies.get(mesh)
    if(!proxy){
      proxy=new T.Mesh(mesh.geometry,material)
      proxy.matrixAutoUpdate=false
      this.proxies.set(mesh,proxy)
    }
    this.view.add(proxy)
  }
  private collect(compact:boolean) {
    const eye=this.stageOrigin
    this.view.clear()
    this.city.collectDistricts(eye,compact?1060:1530,m=>this.bind(m,this.blocks))
    for(const obj of this.architecture.group.children){
      if(!(obj instanceof T.Mesh)||!obj.userData.reflect||!obj.visible)continue
      const bounds=obj.geometry.boundingSphere
      if(bounds&&bounds.center.distanceToSquared(eye)<(2850+bounds.radius)**2)this.bind(obj,this.sites)
    }
    for(const obj of this.streets.group.children){
      if(!(obj instanceof T.Mesh)||!obj.visible)continue
      const bounds=obj.geometry.boundingSphere
      if(!bounds)continue
      if(obj.material===this.streets.material){
        if(bounds.center.distanceToSquared(eye)<(650+bounds.radius)**2)this.bind(obj,this.roads)
      }else if(obj.userData.waterside&&bounds.center.distanceToSquared(eye)<(185+bounds.radius)**2){
        this.bind(obj,this.sites)
      }
    }
  }
  update(renderer:T.WebGLRenderer,drone:Drone,budget:FrameBudget,settings:Settings){
    const u=this.climate.uniforms,now=this.climate.elapsed
    this.draws=this.triangles=0
    const agl=drone.altitude
    const compact=budget.compact&&budget.fastLens
    const allow=settings.reflections===2&&!budget.software&&u.uReflection.value>0&&agl<335&&drone.speed<118
    if(!allow){
      u.uProbeOrigin.value.w=0
      this.face=-1
      this.enabled=false
      return
    }
    const size=compact?160:settings.preset==='ultra'?448:settings.preset==='high'?320:224
    const travel=drone.position.distanceTo(this.origin)
    const version=this.city.version+this.streets.version+this.architecture.version
    const lighting=this.light.distanceTo(u.uSun.value)+Math.abs(this.haze-u.uCloud.value)
    const stale=version!==this.version&&now-this.last>1.38
    if(this.face!==-1&&drone.position.distanceToSquared(this.stageOrigin)>100**2)this.face=-1
    if(this.face===-1&&(!this.enabled||travel>(compact?29:14)||lighting>.05||stale||this.ready.width!==size)){
      this.face=0
      this.stageOrigin.copy(drone.position)
      this.version=version
      this.light.copy(u.uSun.value)
      this.haze=u.uCloud.value
      this.staging.setSize(size,size)
    }
    if(this.face!==-1){
      this.collect(compact)
      const f=this.face,[direction,up]=faces[f]
      const eye=this.stageOrigin,cam=this.camera
      cam.position.copy(eye)
      cam.up.set(...up)
      cam.lookAt(eye.x+direction[0],eye.y+direction[1],eye.z+direction[2])
      cam.updateMatrixWorld()
      const old=renderer.getRenderTarget()
      // Build the roughness pyramid once, when the final face lands.
      this.staging.texture.mipmapsAutoUpdate=f===5
      renderer.setRenderTarget(this.staging,f)
      renderer.render(this.view,cam)
      this.draws=renderer.info.render.calls
      this.triangles=renderer.info.render.triangles
      renderer.setRenderTarget(old)
      this.view.clear()
      if(++this.face===6){
        this.face=-1
        const tmp=this.ready
        this.ready=this.staging;this.staging=tmp
        this.origin.copy(this.stageOrigin)
        this.last=now
        this.captures++
        this.enabled=true
        u.uProbe.value=this.ready.texture
      }
    }
    const offset=this.origin.distanceTo(drone.position)
    const weight=this.enabled?(1-smooth(36,92,offset))*(1-smooth(245,335,agl)):0
    u.uProbeOrigin.value.set(this.origin.x,this.origin.y,this.origin.z,weight)
  }
}

