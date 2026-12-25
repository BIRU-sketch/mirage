import type {Edges} from '../world/edges.ts'
import {places,benches,type Bench,type Bay,type Courts} from '../world/courts.ts'
import type {Programs} from './programs.ts'
import * as T from 'three'
import {Network, keyAt} from '../world/network.ts'
import {type GeometryPacket} from '../world/mesh.ts'
import {fromCell} from '../world/packets.ts'
import type {Artwork} from '../world/art.ts'
import {binary,type Assets} from '../world/assets.ts'
import type {Climate} from './climate.ts'
import {surfaceGeometry} from './geometry.ts'
import {Rivers} from './rivers.ts'
import type {Streambed} from '../world/rivers.ts'
import {DetailGroups} from './detail.ts'

type StreetChunk={river:Streambed}|{id:number,surface:GeometryPacket,supports:GeometryPacket,ranges:number[]}|{id:number,props:GeometryPacket}
export class Streets{
  readonly group=new T.Group()
  readonly network:Network
  readonly rivers:Rivers
  private worker=new Worker(new URL('../world/street.worker.ts',import.meta.url),{type:'module'})
  private tiles=new Map<number,T.Mesh[]>()
  private requested=new Set<number>()
  private queue:number[]=[]
  version=0
  readonly seats=new Map<number,Bench[]>()
  readonly lots=new Map<number,Bay[]>()
  private courts:Courts
  private edges:Edges
  private furniture=new Map<number,T.Mesh|null>()
  private dressing=new DetailGroups()
  private waiting=new Set<number>()
  private timer=0
  readonly material:T.ShaderMaterial
  private constructor(assets:Assets,climate:Climate,raw:ArrayBuffer,art:Artwork,private stone:T.ShaderMaterial,private detail:T.ShaderMaterial,programs:Programs){
    this.network=new Network(raw)
    this.rivers=new Rivers(climate,this.worker,art.wall,art.gravel,art.plants,programs.rivers)
    this.courts=assets.courts
    this.edges=assets.edges
    this.worker.postMessage({raw,edges:this.edges.bytes,courts:this.courts.bytes,banks:assets.banks,heights:assets.terrain.samples,signals:assets.transit.signals},[raw])
    this.group.name='Transport'
    this.material=programs.streets
    Object.assign(this.material.uniforms,climate.uniforms,{uAsphalt:{value:art.asphalt},uSetts:{value:art.setts},uUnbound:{value:art.aggregate}})
    this.worker.onmessage=(e:MessageEvent<StreetChunk>)=>this.attach(e.data)
  }
  static async create(assets:Assets,climate:Climate,stone:T.ShaderMaterial,detail:T.ShaderMaterial,art:Artwork,programs:Programs){
    const raw=await binary('/world/streets.bin.gz')
    return new Streets(assets,climate,raw,art,stone,detail,programs)
  }
  private attach(data:StreetChunk){
    if('river' in data)return this.rivers.attach(data.river)
    if('props' in data){
      const {id,props}=data
      this.waiting.delete(id)
      let mesh=null
      if(props.indices.length){
        mesh=new T.Mesh(surfaceGeometry(props),this.detail)
        this.dressing.connect(mesh,props)
        mesh.name='Poles, signals and wires'
        const rows=this.courts.rows(id)
        const stalls=rows.flatMap(places),rests=rows.flatMap(benches)
        if(rests.length)this.seats.set(id,rests)
        if(stalls.length)this.lots.set(id,stalls)
        mesh.userData.waterside=id===keyAt(-134,-3700)||id===keyAt(-63,-3579)
        mesh.castShadow=true
        mesh.renderOrder=-1
        this.group.add(mesh)
        this.version++
      }
      this.furniture.set(id,mesh)
      this.timer=0
      return
    }
    const {id,surface,supports}=data
    const meshes:T.Mesh[]=[]
    if(surface.indices.length){
      const mesh=new T.Mesh(surfaceGeometry(surface),this.material)
      mesh.name='Road surface'
      mesh.userData.ranges=data.ranges
      mesh.geometry.setDrawRange(0,data.ranges[0])
      mesh.renderOrder=4
      meshes.push(mesh);this.group.add(mesh)
    }
    if(supports.indices.length){
      const mesh=new T.Mesh(surfaceGeometry(supports),this.stone)
      mesh.name='Viaduct';mesh.castShadow=true
      meshes.push(mesh);this.group.add(mesh)
    }
    this.requested.delete(id)
    this.tiles.set(id,meshes)
    this.timer=Math.min(this.timer,.12)
  }
  /** Borrow the already streamed finest roadway and street furniture
   * buffers for a nearby foot patrol, independent of the current view. */
  pavement(x:number,z:number,visit:(geometry:T.BufferGeometry,count?:number)=>void){
    const a=keyAt(x-64,z-64),b=keyAt(x+64,z+64)
    for(let j=Math.floor(a/80);j<=Math.floor(b/80);j++)for(let i=a%80;i<=b%80;i++){
      const id=j*80+i
      const props=this.furniture.get(id)
      if(props)visit(props.geometry)
      for(const m of this.tiles.get(id)??[])visit(m.geometry,m.userData.ranges?.[0])
    }
  }
  update(pos:T.Vector3,dt:number,scale:number,altitude:number,camera:T.PerspectiveCamera){
    this.dressing.update(camera,335*scale+121)
    this.timer-=dt
    if(this.timer<=0){
      this.timer=.4
      const range=scale*2630+320
      const a=keyAt(pos.x-range,pos.z-range),b=keyAt(pos.x+range,pos.z+range)
      const local=435*scale+198
      const pending=[],nearby=[]
      for(let j=Math.floor(a/80);j<=Math.floor(b/80);j++)for(let i=a%80;i<=b%80;i++){
        const id=j*80+i
        if(!this.network.tiles[id].length&&!this.courts.occupied(id)&&!this.edges.any(id))continue
        const d=Math.hypot(pos.x-(i-39.5)*512,pos.z-(j-39.5)*512,altitude*.82)
        if(d<local&&altitude<415&&!this.furniture.has(id)&&!this.waiting.has(id))nearby.push({id,d})
        if(d<range&&!this.tiles.has(id)&&!this.requested.has(id))pending.push({id,d})
      }
      this.queue=pending.sort((a,b)=>b.d-a.d).map(x=>x.id)
      for(const {id} of nearby.sort((a,b)=>a.d-b.d).slice(0,Math.max(0,2-this.waiting.size))){
        this.waiting.add(id)
        this.worker.postMessage({detail:id})
      }
      for(const [id,mesh] of this.furniture){
        const [x,z]=fromCell(id)
        const d=Math.hypot(x+256-pos.x,z+256-pos.z,altitude*.82)
        if(mesh)mesh.visible=d<local+72&&altitude<450
        if(d>local+367){
          if(mesh){this.group.remove(mesh);mesh.geometry.dispose()}
          this.furniture.delete(id)
          this.lots.delete(id)
          this.seats.delete(id)
        }
      }
      for(const [id,meshes] of this.tiles){
        const [x,z]=fromCell(id)
        const dist=Math.hypot(x+256-pos.x,z+256-pos.z,altitude*.82)
        for(const m of meshes){
          m.visible=dist<range+200
          const ranges=m.userData.ranges as number[]|undefined
          if(ranges&&m.visible){
            const tier=dist<365+540*scale?0:dist<615+1110*scale?1:2
            const start=tier===0?0:tier===1?ranges[0]:ranges[0]+ranges[1]
            m.geometry.setDrawRange(start,ranges[tier])
            if(!ranges[tier])m.visible=false
          }
        }
        if(dist>range+1280){
          for(const mesh of meshes){
            this.group.remove(mesh)
            mesh.geometry.dispose()
          }
          this.tiles.delete(id)
        }
      }
    }
    while(this.queue.length&&this.requested.size<9){
      const id=this.queue.pop()!
      this.requested.add(id)
      this.worker.postMessage(id)
    }
  }
}
