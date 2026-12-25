import * as T from 'three'
import {roots} from '../world/flora.ts'
import {undergrowth,clumps} from './flora.ts'
import type {Climate} from './climate.ts'
import {DetailGroups} from './detail.ts'
import {floodplain,riverStep,type Streambed} from '../world/rivers.ts'
import type {Clipmap} from './clipmap.ts'

export class Rivers {
  private requested=false
  private x=Infinity
  private z=Infinity
  private channel:Streambed|undefined
  private groups=new DetailGroups()
  readonly herbs
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  constructor(private climate:Climate,private worker:Worker,wall:T.Texture,gravel:T.Texture,plants:T.Texture,material:T.ShaderMaterial){
    this.herbs=undergrowth(climate,plants)
    Object.assign(material.uniforms,climate.uniforms,{uRiprap:{value:wall},uGravel:{value:gravel}})
    const empty=new T.BufferGeometry()
    empty.setAttribute('position',new T.Float32BufferAttribute([],3))
    this.mesh=new T.Mesh(empty,material)
    this.mesh.name='River terraces'
    this.mesh.visible=false
    this.mesh.renderOrder=10
    this.mesh.frustumCulled=false
  }
  floor(x:number,z:number,onlyWater=false){
    if(!this.mesh.visible||!this.channel)return
    return roots(this.channel,x,z,onlyWater)
  }
  attach(data:Streambed){
    this.requested=false
    this.x=data.x
    this.z=data.z
    this.channel=data.indices.length?data:undefined
    this.mesh.geometry.dispose()
    this.herbs.geometry.dispose()
    if(data.herbs)this.herbs.geometry=clumps(data.herbs)
    if(!this.channel)return
    const geometry=new T.BufferGeometry()
    const stream=new T.InterleavedBuffer(data.vertices,7)
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(stream,3,0))
    geometry.setAttribute('channel',new T.InterleavedBufferAttribute(stream,4,3))
    this.mesh.geometry=geometry
    this.groups.connect(this.mesh,data)
  }
  update(camera:T.PerspectiveCamera,terrain:Clipmap,altitude:number){
    const p=camera.position
    const x=Math.round(p.x/riverStep)*riverStep,z=Math.round(p.z/riverStep)*riverStep
    if(altitude<421&&!this.requested&&(x!==this.x||z!==this.z)){
      this.requested=true
      this.worker.postMessage({river:true,x,z})
    }
    const active=!!this.channel&&Math.max(Math.abs(p.x-this.x),Math.abs(p.z-this.z))<256&&altitude<360
    const bank=this.climate.uniforms.uBanks.value
    if(active){
      bank.set(this.x,this.z,floodplain)
      this.groups.update(camera,1800)
    }else bank.set(0,0,0)
    this.herbs.visible=active&&altitude<202&&!!this.channel?.herbs?.length
    this.mesh.visible=active
    terrain.replace(bank.x,bank.y,bank.z)
  }
}
