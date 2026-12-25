import * as T from 'three'
import type {Gathering} from '../world/atHome.ts'
import type {GeometryPacket} from '../world/mesh.ts'
import {fromCell} from '../world/packets.ts'
import {surfaceGeometry} from './geometry.ts'
import {DetailGroups} from './detail.ts'

type Page={mesh:T.Mesh|null,x:number,z:number,plots:Float32Array}

/** Narrow 128 m pages for thresholds and courtyards. Keep the geometry
 * out of the skyline/roof budget and the material on the site program.
 * These pages have no signs, so uLetters can hold their gate sheet. */
export class Households{
  private loaded=new Map<number,Page>()
  readonly visits=new Map<number,Gathering[]>()
  private waiting=new Set<number>()
  private near=new DetailGroups(29)
  private material?:T.ShaderMaterial
  private readonly group:T.Group
  private readonly sheet:T.Texture
  constructor(group:T.Group,sheet:T.Texture){this.group=group;this.sheet=sheet}
  get streaming(){return this.waiting.size}
  fail(id:number){this.waiting.delete(id)}
  occupied(x:number,z:number,r:number){
    for(const page of this.loaded.values()){
      if(Math.abs(page.x-x)>99+r||Math.abs(page.z-z)>99+r)continue
      const p=page.plots
      for(let i=0;i<p.length;i+=6){
        const dx=x-p[i],dz=z-p[i+1],c=p[i+2],s=p[i+3]
        if(Math.abs(dx*c+dz*s)<p[i+4]+r&&Math.abs(dz*c-dx*s)<p[i+5]+r)return true
      }
    }
    return false
  }
  receive(id:number,packet:GeometryPacket,visits:Gathering[],plots:Float32Array){
    this.waiting.delete(id)
    if(!this.material)return
    if(visits.length)this.visits.set(id,visits)
    const [x,z]=fromCell(id>>4)
    let mesh=null
    if(packet.indices.length){
      mesh=new T.Mesh(surfaceGeometry(packet),this.material)
      mesh.name='Courtyards'
      mesh.castShadow=true
      mesh.renderOrder=-1
      this.near.connect(mesh,packet)
      this.group.add(mesh)
    }
    this.loaded.set(id,{mesh,plots,x:x+64+(id&3)*128,z:z+64+((id>>2)&3)*128})
  }
  update(camera:T.PerspectiveCamera,scale:number){
    this.near.update(camera,65*scale+61)
  }
  stream(camera:T.PerspectiveCamera,altitude:number,scale:number,material:T.ShaderMaterial,
    ready:(cell:number)=>boolean,request:(id:number)=>void){
    this.material??=new T.ShaderMaterial({vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
      defines:material.defines,uniforms:{...material.uniforms,uLetters:{value:this.sheet}}})
    const {x,z}=camera.position,r=scale*65+150
    for(const [id,item] of this.loaded){
      const d=Math.hypot(item.x-x,item.z-z,altitude)
      if(item.mesh)item.mesh.visible=d<r+42
      if(d>r+116||!ready(id>>4)){
        if(item.mesh){
          this.group.remove(item.mesh)
          item.mesh.geometry.dispose()
        }
        this.loaded.delete(id)
        this.visits.delete(id)
      }
    }
    if(altitude>r||this.waiting.size>=3)return
    const queue:{id:number,d:number}[]=[]
    for(let i=Math.max(0,Math.floor((x-r)/128)+160);i<=Math.min(319,Math.floor((x+r)/128)+160);i++){
      for(let j=Math.max(0,Math.floor((z-r)/128)+160);j<=Math.min(319,Math.floor((z+r)/128)+160);j++){
        const cell=(i>>2)+(j>>2)*80,id=cell*16+(i&3)+(j&3)*4
        if(this.loaded.has(id)||this.waiting.has(id)||!ready(cell))continue
        const d=Math.hypot(x-(i-160)*128-64,z-(j-160)*128-64,altitude)
        if(d<=r)queue.push({id,d})
      }
    }
    for(const {id} of queue.sort((a,b)=>a.d-b.d).slice(0,3-this.waiting.size)){
      this.waiting.add(id)
      request(id)
    }
  }
}
