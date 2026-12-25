import * as T from 'three'
import type {Climate} from './climate.ts'
import type {Drone} from '../flight/drone.ts'

export function shadowUniforms(){
  return {
    uShadow:{value:null as T.DepthTexture|null},
    uShadowNear:{value:null as T.DepthTexture|null},
    uShadowMotion:{value:null as T.DepthTexture|null},
    uMotionMatrix:{value:new T.Matrix4()},
    uMotionStep:{value:0},
    uSunMatrix:{value:new T.Matrix4()},
    uNearMatrix:{value:new T.Matrix4()},
    uShadowInfo:{value:new T.Vector4(0,0,0,0)},
  }
}

const fragmentShader='void main(){gl_FragColor=vec4(0.);}'
const vertexShader='void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const depthMaterials=new WeakMap<T.Material,T.ShaderMaterial>()
function depthFor(material:T.Material) {
  let m=depthMaterials.get(material)
  if(!m){
    const shader=material instanceof T.ShaderMaterial?material:null
    m=new T.ShaderMaterial({
      uniforms:shader?.uniforms,defines:shader?.defines,
      colorWrite:false,vertexShader:material.userData.shadowVertex??shader?.vertexShader??vertexShader,
      fragmentShader:material.userData.shadowFragment??fragmentShader,
      side:material.side,
    })
    depthMaterials.set(material,m)
  }
  return m
}

/** Populate early Z from opaque, high-coverage shells. A child inherits the
 * parent's visibility and shares both its vertex storage and the vertex
 * program of the shadow map. No separate scene traversal or copy is needed.
 * A masked material needs its coverage test in userData.shadowFragment.
 * Avoid duplicating thousands of small distant instances. */
export function primeDepth(source:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,shared=source.material){
  const z=new T.Mesh(source.geometry,depthFor(shared))
  z.name='Depth shell'
  z.userData.early=true
  z.renderOrder=-14
  z.matrixAutoUpdate=false
  source.add(z)
  return z
}

class ShadowCascade {
  camera=new T.OrthographicCamera(-1,1,1,-1,1,5000)
  target:T.WebGLRenderTarget
  center=new T.Vector3(0,-1e4,0)
  light=new T.Vector3()
  range=1
  last=-1e6
  version=-1
  constructor(public size:number,reversed:boolean){
    this.camera.layers.enable(1)
    const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
    depth.minFilter=depth.magFilter=T.LinearFilter
    depth.compareFunction=reversed?T.GreaterEqualCompare:T.LessEqualCompare
    this.target=new T.WebGLRenderTarget(size,size,{
      depthTexture:depth,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
      generateMipmaps:false,format:T.RedFormat,
    })
  }
  render(renderer:T.WebGLRenderer, scene:T.Scene, mat:T.Matrix4, version:number, now:number, sun:T.Vector3, center:T.Vector3, range:number){
    const cam=this.camera
    this.version=version;this.last=now
    this.center.copy(center);this.light.copy(sun)
    this.range=range
    cam.left=cam.bottom=-range/2
    cam.right=cam.top=range/2
    cam.position.copy(center).addScaledVector(sun,2350)
    cam.lookAt(center)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const current=renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    renderer.render(scene,cam)
    renderer.setRenderTarget(current)
    mat.set( .5,0,0,.5, 0,.5,0,.5, 0,0,cam.reversedDepth?1:.5,cam.reversedDepth?0:.5, 0,0,0,1 )
    mat.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
  }
}

// Cache each map until lighting, camera movement or new geometry invalidates
// it. The depth pass reuses all the same vertex transforms as the colour pass.
export class SunShadows {
  private outer:ShadowCascade
  private inner:ShadowCascade
  private moving:ShadowCascade
  private focus=new T.Vector3()
  private direction=new T.Vector3()
  private changes:T.Mesh[]=[]
  private hidden:T.Object3D[]=[]
  private originals:T.Material[]=[]
  enabled=2
  /** Increment only for the static maps. Moving vehicles do not
   * regenerate the volume of city-scale light shafts. */
  revision=0
  constructor(readonly renderer:T.WebGLRenderer,readonly climate:Climate){
    const reverse=renderer.capabilities.reversedDepthBuffer
    this.outer=new ShadowCascade(2048,reverse)
    this.inner=new ShadowCascade(1536,reverse)
    this.moving=new ShadowCascade(768,reverse)
    const u=climate.uniforms
    u.uShadow.value=this.outer.target.depthTexture
    u.uShadowNear.value=this.inner.target.depthTexture
    u.uShadowMotion.value=this.moving.target.depthTexture
    // Allocate all maps, including during a night launch.
    renderer.initRenderTarget(this.moving.target)
    renderer.initRenderTarget(this.inner.target)
    renderer.initRenderTarget(this.outer.target)
  }
  private start(scene:T.Scene,moving=false){
    scene.traverseVisible(o=>{
      if(!(o instanceof T.Mesh))return
      if(!(moving?o.userData.movingShadow:o.castShadow)){
        this.hidden.push(o)
        o.visible=false
        return
      }
      this.changes.push(o)
      this.originals.push(o.material)
      o.material=depthFor(o.material)
    })
  }
  private end(){
    for(const obj of this.hidden)obj.visible=true
    for(let i=0;i<this.changes.length;i++)this.changes[i].material=this.originals[i]
    this.hidden.length=this.changes.length=this.originals.length=0
  }
  update(scene:T.Scene,drone:Drone,version:number,airDistance=Infinity){
    const u=this.climate.uniforms,sun=u.uSun.value,info=u.uShadowInfo.value,now=this.climate.elapsed
    const agl=drone.altitude
    u.uMotionStep.value=0
    if(!this.enabled||sun.y<.008||agl>2700){info.set(0,0,0,0);return}
    drone.camera.getWorldDirection(this.direction)
    const airborne=airDistance<128&&agl>104
    let changed=false
    for(const layer of [this.outer,this.inner]){
      const near=layer===this.inner
      if(near && (this.enabled<2||agl>570)){info.y=0; continue}
      const range=near?(airborne?285:Math.max(285,Math.min(1024,250+agl*1.53))):Math.max(2290,Math.min(5100,2050+agl*2.45))
      const ahead=range*(near?.17:.215)
      this.focus.copy(drone.position).addScaledVector(this.direction,ahead)
      if(!airborne||!near)this.focus.y=drone.ground+Math.min(120,agl*.44)
      const delta=layer.center.distanceTo(this.focus)/range
      const dirty=delta>.12 || Math.abs(range-layer.range)>range*.17 || layer.light.distanceToSquared(sun)>(near?.000006:.000036)
      if(dirty || (version!==layer.version && now-layer.last>(near?.25:.55))){
        if(!changed){this.start(scene);changed=true}
        layer.render(this.renderer,scene,near?u.uNearMatrix.value:u.uSunMatrix.value,version,now,sun,this.focus,range)
      }
      if(near){info.y=1/layer.size;info.w=range/layer.size}
      else{info.x=1/layer.size;info.z=range/layer.size}
    }
    if(changed){this.end();this.revision++}
    // Keep mobile geometry on a tight local map. Cached static shadows
    // survive between traffic frames, even on a crowded market street.
    if(this.enabled>1 && (agl<=104||airborne) && u.uRain.value<.76){
      // At a high landing pad the local receiver is the roof. Move the
      // focus with the camera so a passing aircraft can shadow itself.
      const range=airborne?Math.max(56,airDistance*2.1):112+agl*1.05
      this.focus.copy(drone.position).addScaledVector(this.direction,range*.19)
      if(!airborne)this.focus.y=drone.ground+2
      if(now-this.moving.last>.031 || this.focus.distanceToSquared(this.moving.center)>64){
        this.start(scene,true)
        this.moving.render(this.renderer,scene,u.uMotionMatrix.value,version,now,sun,this.focus,range)
        this.end()
      }
      u.uMotionStep.value=this.moving.range/this.moving.size
    }
  }
}
