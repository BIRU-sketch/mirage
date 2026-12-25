import type {Residences} from './residences.ts'
import {Airspace} from '../flight/airspace.ts'
import {hull} from '../flight/hull.ts'
import type {Programs} from './programs.ts'
import * as T from 'three'
import {instances,surfaceGeometry} from './geometry.ts'
import {primeDepth} from './shadows.ts'
import {StreetSight} from '../world/visibility.ts'
import {Skyline} from './skyline.ts'
import {Households} from './households.ts'
import {DetailGroups} from './detail.ts'
import {bundleId,cellId,fromCell,type Instances,type Reply,type Request} from '../world/packets.ts'
import type {Artwork} from '../world/art.ts'
import {type Assets} from '../world/assets.ts'
import type {Climate} from './climate.ts'

import {DistrictDraw,type Tier} from './districts.ts'
import {sectorStride} from '../world/district.ts'
type Cell={x:number,z:number,far?:boolean,mid?:Tier,close?:T.Mesh}

export async function cityMaterials(climate:Climate,art:Artwork,{outline,simple}:Programs){
  const {homes,low,shops,offices,roofs}=art
  const structure=await fetch('/world/structure.json').then(r=>r.json())
  const uniforms={...climate.uniforms,uHomes:{value:homes},uLow:{value:low},uShops:{value:shops},uOffices:{value:offices},uRoofs:{value:roofs}}
  Object.assign(outline.uniforms,uniforms)
  Object.assign(simple.uniforms,uniforms)
  return {
    outline,simple,thresholds:art.thresholds,
    parts:new Set<number>(structure.parts),
  }
}
export type CityMaterials=Awaited<ReturnType<typeof cityMaterials>>

export class City {
  readonly group=new T.Group()
  readonly space=new Airspace()
  residences?:Residences
  readonly sight=new StreetSight()
  readonly districts:DistrictDraw
  private skyline?:Skyline
  private fronts=new DetailGroups()
  private housing:Households
  private cells=new Map<number,Cell>()
  private loaded=new Set<number>()
  private pending=new Set<number>()
  private detail=new Set<number>()
  detailMaterial?:T.ShaderMaterial
  private details=new Map<number,T.Mesh|null>()
  private waiting=new Set<number>()
  private worker=new Worker(new URL('../world/stream.worker.ts',import.meta.url),{type:'module'})
  private clock=0
  private scale=1
  private dirty=true
  version=0
  ready=false
  insideYard(x:number,z:number,r:number){return this.housing.occupied(x,z,r)}
  get gatherings(){return this.housing.visits}
  get active(){return this.loaded.size}
  get streaming(){return this.pending.size+this.detail.size+this.waiting.size+this.housing.streaming}
  constructor(readonly materials:CityMaterials,readonly assets:Assets){
    this.group.name='Structures'
    this.housing=new Households(this.group,materials.thresholds)
    this.districts=new DistrictDraw(materials.simple)
    this.group.add(this.districts.mesh)
    this.worker.onmessage=(e:MessageEvent<Reply>)=>this.receive(e.data)
    this.worker.onerror=e=>console.error('City worker',e.message,e.filename,e.lineno)
    this.request({op:'start',samples:assets.terrain.samples})
  }
  private request(msg:Request){this.worker.postMessage(msg)}
  private receive(msg:Reply){
    if(msg.op==='error'){
      console.error('Block load failed',msg.id,msg.message)
      if(msg.kind==='yards')this.housing.fail(msg.id)
      else if(msg.kind==='bundle')this.pending.delete(msg.id)
      else if(msg.kind==='detail')this.detail.delete(msg.id)
      else this.waiting.delete(msg.id)
      return
    }
    if(msg.op==='yards'){
      this.housing.receive(msg.id,msg.details,msg.visits,msg.plots)
    }else if(msg.op==='facades'){
      this.waiting.delete(msg.id)
      if(!this.cells.get(msg.id>>2)?.mid||!this.detailMaterial)return
      let mesh=null
      if(msg.details.indices.length){
        mesh=new T.Mesh(surfaceGeometry(msg.details),this.detailMaterial)
        this.fronts.connect(mesh,msg.details)
        mesh.castShadow=true
        mesh.name='Storefronts and balconies'
        mesh.renderOrder=-1
        this.group.add(mesh)
      }
      this.details.set(msg.id,mesh)
    }else if(msg.op==='detail'){
      this.detail.delete(msg.id)
      const cell=this.cells.get(msg.id)
      if(!cell?.mid || cell.close)return
      const mesh=new T.Mesh(surfaceGeometry(msg.buildings),this.materials.outline)
      mesh.geometry.boundingSphere=cell.mid.mesh.geometry.boundingSphere
      mesh.userData.walls=msg.walls
      mesh.name='Footprints'
      primeDepth(mesh)
      mesh.visible=false
      mesh.castShadow=true
      this.group.add(mesh)
      cell.close=mesh
      this.space.detail(msg.id,hull(msg.buildings,msg.hull))
      this.residences?.attach(msg.id,msg.buildings,mesh,msg.rows,msg.source)
    }else{
      if(msg.op==='bundle'){
        this.loaded.add(msg.id)
        this.pending.delete(msg.id)
        for(const block of msg.blocks)this.attach(block)
      }else{
        this.skyline=new Skyline(msg.blocks,this.materials.simple)
        this.group.add(this.skyline.mesh)
        for(const b of msg.blocks){
          const [x,z]=fromCell(b.id)
          const cell:Cell=this.cells.get(b.id)??{x:x+256,z:z+256}
          cell.far=true
          this.cells.set(b.id,cell)
        }
        this.ready=true
      }
    }
    this.dirty=true
    this.version++
  }
  private attach(b:Instances){
    if(!b.data.length)return
    const geom=instances(b),mesh=new T.Mesh(geom,this.materials.simple)
    mesh.name='District'
    mesh.visible=false
    mesh.castShadow=true
    this.group.add(mesh)
    const [x,z]=fromCell(b.id)
    const cell:Cell=this.cells.get(b.id)??{x:x+256,z:z+256}
    this.space.district(b.id,b.data)
    cell.mid={mesh,counts:b.counts,data:b.data,bounds:b.bounds!,mask:new Uint8Array(b.bounds!.length/sectorStride)}
    this.cells.set(b.id,cell)
  }
  private remove(mesh:T.Mesh){
    this.group.remove(mesh)
    mesh.geometry.dispose()
  }
  private release(id:number){
    for(let j=0;j<16;j++){
      const cid=cellId(id,j),cell=this.cells.get(cid)
      if(!cell)continue
      if(cell.mid){this.districts.select(cell.mid,0);this.remove(cell.mid.mesh)}
      if(cell.close){this.sight.detach(cid);this.remove(cell.close)}
      this.residences?.release(cid)
      this.space.unload(cid)
      cell.mid=cell.close=undefined
      if(!cell.far)this.cells.delete(cid)
    }
    this.loaded.delete(id)
    this.request({op:'drop',id})
  }
  // All selection is distance based. The GPU sees only visible cells, with
  // separate geometry budgets for rooftop details and street silhouettes.
  update(pos:T.Vector3,dt:number,scale:number,camera:T.PerspectiveCamera){
    this.housing.update(camera,scale)
    this.fronts.update(camera,202*scale+117)
    this.clock-=dt
    if(!this.dirty && this.clock>0 && scale===this.scale){
      this.skyline?.update(camera)
      return
    }
    this.clock=.12
    this.dirty=false
    this.scale=scale
    const altitude=Math.max(0,pos.y-this.assets.terrain.at(pos.x,pos.z))
    const near=Math.max(544,650*scale)
    const radius=3650*scale
    const bundles=[],details=[],fronts=[]
    const range=252*scale+92
    for(const [key,mesh] of this.details){
      const cell=this.cells.get(key>>2)
      const distance=cell?Math.hypot(cell.x+(key&1?128:-128)-pos.x,cell.z+(key&2?128:-128)-pos.z,altitude*.82):Infinity
      if(mesh)mesh.visible=Boolean(cell?.mid)&&distance<range+71
      if(!cell?.mid||distance>range+240){
        if(mesh)this.remove(mesh)
        this.details.delete(key)
      }
    }
    for(const id of this.materials.parts){
      const x=(id%20-9.5)*2048,z=(Math.floor(id/20)-9.5)*2048
      const d=Math.hypot(Math.max(Math.abs(pos.x-x)-1024,0),Math.max(Math.abs(pos.z-z)-1024,0),altitude*.65)
      if(d<radius+180&&!this.pending.has(id)&&!this.loaded.has(id))bundles.push({id,d})
      if(d>radius+1400&&this.loaded.has(id))this.release(id)
    }
    for(const {id} of bundles.sort((a,b)=>a.d-b.d).slice(0,4-this.pending.size)){
      this.pending.add(id)
      this.request({op:'bundle',id})
    }
    for(const [id,c] of this.cells){
      const d=Math.hypot(c.x-pos.x,c.z-pos.z,altitude)
      if(c.mid && d<near && !c.close && !this.detail.has(id))details.push({id,d})
      if(c.close&&d>near+420){
        this.sight.detach(id)
        this.residences?.release(id)
        this.space.detail(id)
        this.remove(c.close); c.close=undefined
      }
      const close=!!c.close&&d<near+120
      if(close&&this.detailMaterial&&d<range+235){
        for(let i=0;i<4;i++){
          const key=id*4+i
          if(this.details.has(key)||this.waiting.has(key))continue
          const dist=Math.hypot(c.x+(i&1?128:-128)-pos.x,c.z+(i&2?128:-128)-pos.z,altitude*.82)
          if(dist<range)fronts.push({key,dist})
        }
      }
      if(c.close&&c.close.visible!==close){
        c.close.visible=close
        if(close)this.sight.attach(id,c.close.userData.walls,c.x,c.z)
        else this.sight.detach(id)
      }
      const tier=d<radius*.49?3:d<radius*.72?2:d<radius?1:0
      const mid=!!c.mid&&tier>0&&!close
      if(c.mid){
        this.districts.select(c.mid,mid?c.mid.counts[tier]:0)
        // Reflection capture also uses cells supplanted by full footprints.
        if(!mid)c.mid.mesh.geometry.instanceCount=c.mid.counts[tier]
      }
      if(c.far)this.skyline?.enable(id,!mid&&!close&&d<11000*scale)
    }
    this.skyline?.update(camera)
    if(this.detailMaterial)this.housing.stream(camera,altitude,scale,this.detailMaterial,
      cell=>!!this.cells.get(cell)?.close,id=>this.request({op:'yards',id}))
    for(const {key} of fronts.sort((a,b)=>a.dist-b.dist).slice(0,Math.max(0,2-this.waiting.size))){
      this.waiting.add(key)
      this.request({op:'facades',id:key})
    }
    for(const {id} of details.sort((a,b)=>a.d-b.d).slice(0,2-this.detail.size)){
      this.detail.add(id)
      this.request({op:'detail',id})
    }
  }
  footprints(id:number){return this.cells.get(id)?.mid?.data}
  collectDistricts(at:T.Vector3,radius:number,accept:(mesh:T.Mesh)=>void){
    for(const c of this.cells.values()){
      if(!c.mid||(c.x-at.x)**2+(c.z-at.z)**2>radius**2)continue
      if(c.mid.mesh.geometry.instanceCount)accept(c.mid.mesh)
    }
  }
}
