import * as T from 'three'
import type {Basin} from '../world/basins.ts'
import type {Climate} from './climate.ts'
import type {City} from './blocks.ts'
import type {Groves} from './groves.ts'
import type {FrameBudget} from './performance.ts'
import type {Settings} from '../flight/settings.ts'
import type {ground} from './land.ts'
import {Clipmap} from './clipmap.ts'
import atmosphere from './atmosphere.glsl?raw'
import surface from './mirror.glsl?raw'
import blocks from './blocks.vert.glsl?raw'
import capture from './capture.glsl?raw'

/** Reproject one view below the nearest visible lake. Its field of
 * view is a little wider than the lens, giving a buffer to the ripples.
 * The dry landscape and canopy are separate from the primary scene so
 * reflecting cannot disturb its visibility or ask for additional tiles. */
export class LakeMirror{
  private target=new T.WebGLRenderTarget(1,1,{generateMipmaps:false,depthBuffer:true})
  private camera=new T.PerspectiveCamera(60,1,.27,24000)
  private scene=new T.Scene()
  private grid=new Clipmap()
  private land:T.Mesh
  private cityMaterial:T.ShaderMaterial
  private siteMaterial:T.ShaderMaterial
  private hasFlock=false
  buildings?:T.Group
  private treetops?:T.ShaderMaterial
  private pool=new WeakMap<T.Mesh,T.Mesh>()
  private lastColor=new T.Color()
  private level={value:0}
  private previous=new T.Vector3(0,1e7,0)
  private attitude=new T.Quaternion()
  private light=new T.Vector3()
  private version=-1
  private last=-1e6
  private weather=-1
  private fov=0
  private valid=false
  private frustum=new T.Frustum()
  private clip=new T.Matrix4()
  captures=0
  triangles=0
  calls=0
  readonly uniforms={
    uLakeCanvas:{value:this.target.texture},uLakeVP:{value:new T.Matrix4()},
    uLakeCurrent:{value:new T.Vector2(-1e6,0)},uViewScale:{value:new T.Vector2()},
  }
  constructor(private climate:Climate,source:ReturnType<typeof ground>,private groves:Groves,private city:City,readonly banks:T.Group,readonly birds:T.Group){
    this.scene.matrixWorldAutoUpdate=false
    this.land=new T.Mesh(this.grid,new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uBankHeight:this.level},
      vertexShader:source.material[0].vertexShader,fragmentShader:atmosphere+surface,
    }))
    this.land.frustumCulled=false
    this.land.renderOrder=3
    this.siteMaterial=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uBankHeight:this.level},vertexShader:blocks,fragmentShader:atmosphere+capture,defines:{RESERVOIR:1,REFLECT_SITE:1},
    })
    this.cityMaterial=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uBankHeight:this.level},vertexShader:blocks,fragmentShader:atmosphere+capture,defines:{RESERVOIR:1,BLOCK_INSTANCES:1},
    })
  }

  private submit(mesh:T.Mesh,material:T.ShaderMaterial){
    let item=this.pool.get(mesh)
    if(!item){
      item=new T.Mesh(mesh.geometry,material)
      item.matrixAutoUpdate=false
      this.pool.set(mesh,item)
    }
    item.geometry=mesh.geometry
    this.scene.add(item)
  }
  private gather(){
    this.scene.clear()
    this.grid.select(this.camera)
    this.scene.add(this.land)
    for(const mesh of this.groves.group.children){
      if(!mesh.visible||!(mesh instanceof T.Mesh))continue
      if(!this.treetops){
        const original=mesh.material as T.ShaderMaterial
        this.treetops=new T.ShaderMaterial({
          uniforms:{...original.uniforms,uBankHeight:this.level},
          vertexShader:original.vertexShader,fragmentShader:atmosphere+surface,
          defines:{BANK_TREE:1},side:T.DoubleSide,
        })
      }
      this.submit(mesh,this.treetops)
    }
    // Reuse the local bank meshes. Their vertices and wind are world
    // based, so these plants line up with the same instant in the scene.
    for(const mesh of this.banks.children)if(mesh instanceof T.Mesh&&mesh.visible){
      this.submit(mesh,mesh.material)
    }
    for(const mesh of this.birds.children)if(mesh instanceof T.Mesh&&mesh.visible&&!mesh.material.transparent){
      this.submit(mesh,mesh.material)
    }
    if(this.buildings)for(const item of this.buildings.children){
      if(item.visible&&item instanceof T.Mesh&&(item.name.startsWith('Gefersa ·')||item.name.startsWith('Dire ·')))this.submit(item,this.siteMaterial)
    }
    this.city.collectDistricts(this.previous,1690,mesh=>this.submit(mesh,this.cityMaterial))
  }

  update(renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,visible:T.Mesh[],basins:Basin[],budget:FrameBudget,settings:Settings){
    this.triangles=this.calls=0
    const u=this.uniforms,zoom=eye.projectionMatrix.elements
    u.uViewScale.value.set(zoom[0]*.5,zoom[5]*.5)
    const current=u.uLakeCurrent.value
    current.y=0
    if(settings.reflections!==2||budget.software)return
    const p=eye.position
    let closest=Infinity,water:Basin|undefined
    for(let i=0;i<basins.length;i++){
      const b=basins[i],h=p.y-b.y
      if(h<.04||h>512||p.x<b.x-520||p.x>b.right+520||p.z<b.z-520||p.z>b.bottom+520||!visible[i].visible)continue
      this.clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
      this.frustum.setFromProjectionMatrix(this.clip,eye.coordinateSystem,eye.reversedDepth)
      if(!this.frustum.intersectsObject(visible[i]))continue
      const d=Math.hypot(Math.max(b.x-p.x,0,p.x-b.right),Math.max(b.z-p.z,0,p.z-b.bottom),h)
      if(d<closest){closest=d;water=b}
    }
    if(!water)return
    const compact=budget.compact&&budget.fastLens
    const width=compact?288:settings.preset==='ultra'?752:settings.preset==='high'?560:400
    const height=Math.max(120,Math.round(width/eye.aspect))
    const now=this.climate.elapsed,elapsed=now-this.last
    const climate=this.climate.uniforms,version=this.city.version+this.groves.version
    const sun=climate.uSun.value,weather=climate.uCloud.value+climate.uRain.value
    const moved=p.distanceToSquared(this.previous)
    const turn=1-Math.abs(eye.quaternion.dot(this.attitude))
    const urgent=!this.valid||this.level.value!==water.y||moved>26**2||turn>.004||this.target.width!==width||height!==this.target.height
    const visibleFlock=this.birds.children.some(m=>m.visible)
    const flock=visibleFlock!==this.hasFlock||visibleFlock&&elapsed>(compact?.195:.108)
    const refresh=flock||version!==this.version||turn>.000032||moved>1.7||Math.abs(this.fov-eye.fov)>.55||
      this.light.distanceToSquared(sun)>.000104||Math.abs(this.weather-weather)>.043
    current.set(water.y,1)
    if(!urgent&&(!refresh||elapsed<(compact?.117:.055)))return
    this.valid=true
    this.hasFlock=visibleFlock
    this.level.value=water.y
    this.last=now
    this.light.copy(sun)
    this.weather=weather
    this.version=version
    this.attitude.copy(eye.quaternion)
    this.previous.copy(p)
    this.fov=eye.fov
    this.target.setSize(width,height)
    const camera=this.camera
    // Mirror in world Y, then invert local Y to preserve handedness.
    const m=this.clip.copy(eye.matrixWorld).elements
    m[1]*=-1;m[9]*=-1;m[4]*=-1;m[6]*=-1
    camera.position.set(p.x,2*water.y-p.y,p.z)
    camera.quaternion.setFromRotationMatrix(this.clip)
    camera.fov=Math.min(112,eye.fov*1.18+3)
    camera.aspect=eye.aspect
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.gather()
    const target=renderer.getRenderTarget()
    const alpha=renderer.getClearAlpha()
    renderer.getClearColor(this.lastColor)
    renderer.setClearColor(0,0)
    try{
      renderer.setRenderTarget(this.target)
      renderer.render(this.scene,camera)
      this.captures++
      this.triangles=renderer.info.render.triangles
      this.calls=renderer.info.render.calls
      u.uLakeVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    }finally{
      renderer.setRenderTarget(target)
      renderer.setClearColor(this.lastColor,alpha)
    }
  }
}
