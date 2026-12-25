import {addressPaths,isEntrance} from '../world/doorways.ts'
import {libraryCourt} from '../world/library.ts'
import type {Edges} from '../world/edges.ts'
import type {Basins} from '../world/basins.ts'
import {campusTrees,reservedHall} from '../world/africaHall.ts'
import {cityLot} from '../world/municipal.ts'
import {unionGround} from '../world/unionCampus.ts'
import {scienceGrounds} from '../world/sciencePark.ts'
import {clearPalace} from '../world/jubilee.ts'
import {palaceTrees} from '../world/design/imperialGarden.ts'
import {sportsGrounds,edgeTrees} from '../world/sportPark.ts'
import {shadePlants,type Courts} from '../world/courts.ts'
import {riversideWalk} from '../world/promenade.ts'
import {shadowLimit,StandHistory,treeCount} from '../world/stand.ts'
import {TreeView} from './treeView.ts'
import {grove} from '../world/flora.ts'
import {landmarkGarden} from '../world/churchill.ts'
import {courtTrees} from '../world/design/theatre.ts'
import * as T from 'three'
import type {Artwork} from '../world/art.ts'
import {binary} from '../world/assets.ts'
import {Relief} from '../world/geo.ts'
import {parkTrees} from '../world/design/friendship.ts'
import {museumTrees} from '../world/design/grounds.ts'
import {hallTrees} from '../world/design/cityHall.ts'
import {stadiumGrounds} from '../world/arenasite.ts'
import {arenaTrees} from '../world/design/recreation.ts'
import {reservedArena} from '../world/arena.ts'
import {reservedGarden} from '../world/gardens.ts'
import {reservedAdwa} from '../world/arada.ts'
import {adwaTrees} from '../world/design/adwa.ts'
import {sanctuary} from '../world/merkato.ts'
import {merkatoTrees} from '../world/design/raguel.ts'
import {cellId,fromCell} from '../world/packets.ts'
import atmosphere from './atmosphere.glsl?raw'
import type {Climate} from './climate.ts'

import vertexShader from './groves.vert.glsl?raw'
import surface from './groves.glsl?raw'

type Grove={x:number,z:number,mesh:T.Mesh<T.InstancedBufferGeometry>,size:number,bundle:number}
function foliage(data:Float32Array){
  for(let i=3;i<data.length;i+=4)data[i]+=Math.min(.9999,(i-1)/data.length)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('tree',new T.InstancedBufferAttribute(data,4))
  geo.instanceCount=data.length/4
  return geo
}
export class Groves{
  group=new T.Group()
  private tiles=new Map<number,Grove>()
  private loaded=new Set<number>()
  private loading=new Set<number>()
  private material:T.ShaderMaterial
  private timer=0
  private history=new StandHistory()
  private depth=false
  version=0
  density=1
  constructor(readonly terrain:Relief,private climate:Climate,tree:T.Texture,leafVectors:T.Texture,private banks:Uint32Array,private branches:TreeView,private courts:Courts,private basins:Basins,private edges:Edges){
    this.group.name='Canopy'
    this.group.add(branches.group)
    this.material=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uTree:{value:tree},uLeafVectors:{value:leafVectors},uCanopyEye:branches.eye},
      vertexShader,fragmentShader:atmosphere+surface,
      side:T.DoubleSide,
    })
    this.material.userData.shadowVertex='#define TREE_SHADOW_LIMIT '+shadowLimit.toFixed(1)+'\n'+vertexShader
    this.material.userData.shadowFragment='#define TREE_DEPTH\n'+surface
    const canopy=edgeTrees().flatMap(([x,z,code])=>[x,terrain.at(x,z),z,code])
    this.plant(1611,157,-3720,241,new Float32Array(canopy))
    this.plant(451,159,-3838,122,campusTrees(terrain))
    this.plant(136,162,-4020,193,palaceTrees(terrain))
    this.plant(-74,183,-4929,258,parkTrees(terrain))
    this.plant(204,264,-6453,146,museumTrees(terrain))
    this.plant(-995,260,-5990,130,hallTrees(terrain))
    this.plant(-842,260,-5969,234,adwaTrees(terrain))
    this.plant(-2157,251,-5817,174,merkatoTrees(terrain))
    this.plant(-860,152,-4024,83,courtTrees(terrain,false))
    this.plant(-390,144,-3686,237,arenaTrees(terrain))
    this.plant(-754,156,-3420,52,courtTrees(terrain,true))
  }
  set branchDepth(wanted:boolean){
    if(wanted===this.depth)return
    this.depth=wanted
    this.material.defines=wanted?{BRANCH_DEPTH:1}:{}
    this.material.needsUpdate=true
  }
  landscape(layers:import('../world/sites.ts').SiteLayer[]){
    for(const {x,y,z,planting} of layers)if(planting){
      let reach=2
      for(let i=0;i<planting.length;i+=4){
        const h=(planting[i+3]>>2)*.5
        reach=Math.max(reach,Math.hypot(planting[i]-x,planting[i+1]-y,planting[i+2]-z)+h*1.36)
      }
      this.plant(x,y,z,reach,planting)
    }
  }
  private plant(x:number,y:number,z:number,r:number,plants:Float32Array){
    const geometry=foliage(plants)
    geometry.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
    const mesh=new T.Mesh(geometry,this.material)
    mesh.castShadow=true;mesh.renderOrder=1
    this.tiles.set(-1-this.tiles.size,{x,z,mesh,size:plants.length/4,bundle:-1})
    this.group.add(mesh)
  }
  static create(terrain:Relief,climate:Climate,banks:Uint32Array,art:Artwork,courts:Courts,basins:Basins,edges:Edges){
    const {tree,leafVectors,sprays,bark}=art
    return new Groves(terrain,climate,tree,leafVectors,banks,new TreeView(climate,sprays,bark),courts,basins,edges)
  }
  private async load(id:number){
    this.loading.add(id)
    try{
      const [buffer]=await Promise.all([binary('/world/trees/'+id+'.bin.gz'),addressPaths()])
      const offsets=new Uint32Array(buffer,0,17)
      for(let j=0;j<16;j++){
        const key=cellId(id,j),[x,z]=fromCell(key)
        const trees=new Uint32Array(buffer,offsets[j],(offsets[j+1]-offsets[j])/4)
        const shore=this.basins.overlap(x+256,z+256,260)
        const lining=grove(this.banks,2*key)
        const rows=this.courts.rows(key)
        const surveyed:number[]=[]
        if(this.edges.any(key))this.edges.forEach(key,({x,z,h,pattern})=>{
          surveyed.push(x,this.terrain.at(x,z),z,Math.round(h*2)*4+pattern)
        },true)
        if(trees.length===0&&!lining.length&&!rows.length&&!surveyed.length)continue
        const capacity=rows.reduce((n,r)=>n+Math.ceil(r.count/3),trees.length+lining.length+surveyed.length/4)
        const data=new Float32Array(capacity*4)
        let bottom=1e4,top=-1e4,size=surveyed.length/4
        data.set(surveyed)
        for(let i=1;i<surveyed.length;i+=4){
          bottom=Math.min(bottom,surveyed[i]);top=Math.max(top,surveyed[i])
        }
        for(const row of rows)shadePlants(row,(x,z,code)=>{
          if(cityLot(x,z)||unionGround(x,z)||scienceGrounds(x,z)||clearPalace(x,z)||reservedHall(x,z))return
          const y=this.terrain.at(x,z)
          const i=size++*4
          bottom=Math.min(bottom,y);top=Math.max(top,y)
          data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=code
        })
        for(const packed of lining){
          const kind=packed>>>24&7
          if(kind>=4)continue
          const a=x+(packed&4095)*.125,b=z+((packed>>>12)&4095)*.125
          if(cityLot(a,b)||unionGround(a,b)||scienceGrounds(a,b)||clearPalace(a,b)||reservedHall(a,b))continue
          const y=this.terrain.at(a,b)
          const index=size++*4
          bottom=Math.min(bottom,y);top=Math.max(top,y)
          data[index]=a;data[index+1]=y;data[index+2]=b
          data[index+3]=(packed>>>27)*4+kind
        }
        for(let i=0;i<trees.length;i++){
          const packed=trees[i],a=x+(packed&1023)*.5,b=z+((packed>>>10)&1023)*.5
          if(shore&&this.basins.floor(a,b,1.45)!==undefined)continue
          if(libraryCourt(a,b)||cityLot(a,b)||unionGround(a,b)||scienceGrounds(a,b)||clearPalace(a,b)||reservedHall(a,b)||sportsGrounds(a,b)||riversideWalk(a,b)||landmarkGarden(a,b)||reservedArena(a,b)||stadiumGrounds(a,b)||reservedGarden(a,b)||reservedAdwa(a,b)||sanctuary(a,b)||Math.abs(a+834)<20&&Math.abs(b+6176)<20)continue
          if(Math.abs(a+999)<38&&b>=-6097&&b<=-6000)continue
          const y=this.terrain.at(a,b)
          bottom=Math.min(bottom,y); top=Math.max(top,y)
          // The file is spatially ordered, so permute before density culling.
          const index=size++*4
          data[index]=a;data[index+1]=y;data[index+2]=b
          data[index+3]=((packed>>>20)&63)*4+((packed>>>26)&3)
        }
        // Trim all sources, including recorded palm rows and courtyard trees.
        let n=0
        for(let k=0;k<size*4;k+=4){
          if(isEntrance(data[k],data[k+2],2.437))continue
          if(n!==k)data.copyWithin(n,k,k+4)
          n+=4
        }
        size=n/4
        if(!size)continue
        for(let i=size-1;i>0;i--){
          const j=(Math.imul((i+23)^key,1597334677)>>>0)%(i+1)
          for(let n=0;n<4;n++){const a=data[i*4+n];data[i*4+n]=data[j*4+n];data[j*4+n]=a}
        }
        const geometry=foliage(data.subarray(0,size*4))
        geometry.boundingSphere=new T.Sphere(new T.Vector3(x+256,(bottom+top)/2,z+256),Math.hypot(370,(top-bottom)/2)+32)
        const mesh=new T.Mesh(geometry,this.material)
        mesh.visible=false;mesh.castShadow=true;mesh.renderOrder=1
        this.group.add(mesh)
        this.tiles.set(key,{x:x+256,z:z+256,mesh,size,bundle:id})
      }
      this.loaded.add(id)
      this.version++
      this.timer=0
    }finally{this.loading.delete(id)}
  }
  private release(id:number){
    for(let k=0;k<16;k++){
      const key=cellId(id,k),tree=this.tiles.get(key)
      if(!tree)continue
      this.group.remove(tree.mesh)
      tree.mesh.geometry.dispose()
      this.tiles.delete(key)
    }
    this.loaded.delete(id)
  }
  update(p:T.Vector3,alt:number,dt:number,scale:number){
    this.timer-=dt
    // Never let a teleport generate the destination's shadow cascades
    // with the previous observer's caster list, even for one frame.
    const eye=this.climate.uniforms.uGroveEye.value
    if(this.timer>0&&(p.x-eye.x)**2+(p.z-eye.y)**2+(alt-eye.z)**2<24**2){
      this.branches.select(this.tiles.values(),p,alt,scale,false)
      return
    }
    this.timer=.24
    const radius=scale*2120+380
    if(this.history.changed(p.x,p.z,alt,this.density,radius))this.version++
    eye.set(p.x,p.z,alt,radius)
    this.climate.uniforms.uPlanting.value=this.density
    const load=[]
    for(let i=0;i<400;i++){
      const x=(i%20-9.5)*2048,z=(Math.floor(i/20)-9.5)*2048
      const d=Math.hypot(Math.max(Math.abs(p.x-x)-1024,0),Math.max(Math.abs(p.z-z)-1024,0),alt)
      if(d<radius&&!this.loaded.has(i)&&!this.loading.has(i)) load.push({id:i,d})
      if(d>radius+1200&&this.loaded.has(i)) this.release(i)
    }
    for(const {id} of load.sort((a,b)=>a.d-b.d).slice(0,3-this.loading.size))void this.load(id)
    for(const g of this.tiles.values()){
      const reach=g.mesh.geometry.boundingSphere!.radius
      const range=Math.max(0,Math.hypot(p.x-g.x,p.z-g.z)-reach)
      const count=treeCount(g.size,this.density,p.x-g.x,p.z-g.z,alt,radius)
      g.mesh.visible=count>0
      g.mesh.castShadow=range*range+alt*alt<shadowLimit*shadowLimit
      g.mesh.geometry.instanceCount=count
    }
    this.branches.select(this.tiles.values(),p,alt,scale,true)
  }
}
