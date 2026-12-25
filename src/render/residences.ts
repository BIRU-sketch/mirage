import * as T from 'three'
import {homeSection,type Section} from '../world/sectionMap.ts'
import {numberAt} from '../world/destinations.ts'
import {hull} from '../flight/hull.ts'
import {homeEntry} from '../flight/entrances.ts'
import type {Drone} from '../flight/drone.ts'
import type {City} from './blocks.ts'
import {surfaceGeometry} from './geometry.ts'
import {binary} from '../world/binary.ts'
import {Yards} from '../world/yards.ts'
import {bounded,type GeometryPacket} from '../world/mesh.ts'
import {clients} from '../world/clients.ts'
import {floorAt} from '../world/storeys.ts'
import {loadDirectory,type Address} from '../world/business.ts'
import {homeContains,planHome,type HomePlan} from '../world/floorplan.ts'
import {readBuilding} from '../world/building.ts'
import {fromCell} from '../world/packets.ts'
import type {Furnished} from '../world/residence.worker.ts'
import {roomFaces} from './roomFaces.ts'
import type {Facade} from './aperture.ts'
import {interiorMaterial} from './interior.ts'
import {abrehot,bookFloor,readingPitch} from '../world/library.ts'
import {SiteFrame} from '../world/siteFrame.ts'
import type {Lift} from '../world/design/circulation.ts'
import {openParcel} from '../world/design/openings.ts'
import {inside} from '../world/geo.ts'

type Cell={x:number,z:number,view:DataView,rows:Uint32Array,mesh:T.Mesh,packet:GeometryPacket,plans:Map<number,HomePlan|null>}
type Active={first:number,last:number,facade:Facade,faces?:ReturnType<typeof roomFaces>,packet:GeometryPacket,section?:Section,id:string,focus:number,cell:number,plan:HomePlan,dispose:()=>void,lift?:Lift,visitors?:ReturnType<typeof clients>}
type Candidate={id:string,focus:number,d:number,inside:boolean,cell:number,row:number,plan:HomePlan}

const title=(p:HomePlan)=>p.tenant?.name??({flat:'Home',residence:'Apartments',hotel:'Hotel',bank:'Bank',shop:'Shop',office:'Business Centre',studio:'Workshop',mall:'Shopping Centre'}[p.use])

/** Furnish only the closest plausible addresses. No parcel writes to
 * persistent storage and no scene graph per distant building. */
export class Residences{
  readonly active=new Map<string,Active>()
  private cells=new Map<number,Cell>()
  private yards?:Yards
  private addresses?:Map<string,Address>
  private worker?:Worker
  private progress?:Candidate
  private wanted:Candidate[]=[]
  lastBuild=0
  attached=0
  get loading(){return !!this.progress}
  private clock=0
  private last=new T.Vector3(0,1e9,0)
  readonly material:T.ShaderMaterial
  readonly city:City
  library:Section[]=[]
  current?:Active
  constructor(city:City,sites:T.ShaderMaterial,art:T.Texture,apartments:T.Texture){
    this.city=city
    this.material=new T.ShaderMaterial({vertexShader:sites.vertexShader,fragmentShader:sites.fragmentShader,
      uniforms:{...sites.uniforms,uGrass:{value:art},uHallArt:{value:apartments}},defines:sites.defines})
    Promise.all([binary('/world/yards.bin.gz'),loadDirectory()]).then(([bytes,addresses])=>{
      this.yards=new Yards(bytes);this.addresses=addresses;this.clock=0
    })
  }
  attach(id:number,packet:GeometryPacket,mesh:T.Mesh,rows:Uint32Array,source:ArrayBuffer){
    const [x,z]=fromCell(id)
    this.cells.set(id,{x,z,view:new DataView(source),rows,packet,mesh,plans:new Map()})
    this.clock=0
  }
  release(id:number){
    for(const room of this.active.values())if(room.cell===id)room.dispose()
    this.cells.delete(id)
  }
  ready(id:string,level:number){
    const live=this.active.get(id)
    return !!live&&live.first<=level&&live.last>=level
  }
  focus(camera:T.PerspectiveCamera){
    const {x,y,z}=camera.position
    for(const r of this.active.values())if(r.faces){
      const inside=homeContains(r.plan,x,y,z,.6)
      r.faces.update(camera,inside?r.facade:undefined)
    }
  }
  private dispatch(){
    if(this.progress)return
    const item=this.wanted.find(t=>this.cells.has(t.cell)&&(!this.active.has(t.id)||
      t.inside&&!this.ready(t.id,t.focus)))
    if(!item)return
    if(!this.worker){
      const worker=this.worker=new Worker(new URL('../world/residence.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=({data}:MessageEvent<Furnished>)=>{
        const item=this.progress
        this.progress=undefined
        if(item&&data.id===item.id&&this.cells.has(item.cell)&&this.wanted.some(x=>x.id===item.id&&x.focus>=data.first&&x.focus<=data.last)){
          this.spawn(item,data)
        }
        this.dispatch()
      }
      worker.onerror=e=>{
        console.error('Home preparation',e.message)
        this.progress=undefined
        worker.terminate()
        this.worker=undefined
      }
    }
    this.progress=item
    this.worker.postMessage({id:item.id,plan:item.plan,focus:item.focus})
  }
  private spawn({id,cell,row,plan}:Candidate,built:Furnished){
    const {packet:room,lift,field,bounds,elapsed,focus,first,last}=built
    const facade:Facade={key:id,frame:plan.frame,base:plan.base,entryGlazing:true,
      // The awning and stair are part of this mesh. Include their full
      // bounds in the exterior aperture, even on a downhill entrance.
      entries:[{x:0,z:1.72,y:-2.16,w:plan.door+.862,h:plan.entry.h+3.64,d:4.571}]}
    let faces:ReturnType<typeof roomFaces>
    const {mesh,packet,rows}=this.cells.get(cell)!
    this.lastBuild=elapsed
    if(lift)lift.frame=Object.assign(Object.create(SiteFrame.prototype),lift.frame)
    this.active.get(id)?.dispose()
    const skin=openParcel(packet,plan.entry,rows[row+1],rows[row+2])
    if(!skin){this.wanted=this.wanted.filter(t=>t.id!==id);return}
    const redraw=()=>{
      mesh.geometry.index!.addUpdateRange(skin.first,skin.count)
      mesh.geometry.index!.needsUpdate=true
      this.city.version++
    }
    redraw()
    this.attached++
    const finish=interiorMaterial(this.material,field,plan.use!=='flat')
    const pieces:[GeometryPacket,T.ShaderMaterial,string][]=[
      [skin.packet,this.city.materials.outline,'Portal'],
      [room,finish,'Home'],
    ]
    const remove=pieces.map(([data,material,name])=>{
      const part=new T.Mesh(surfaceGeometry(data.sphere?data:bounded(data)),material)
      part.name=name+' · '+id
      if(data===room)faces=roomFaces(facade,built,part,this.material)
      part.castShadow=true
      this.city.group.add(part)
      const off=this.city.space.add(hull(data,data===room?bounds:undefined))
      return ()=>{this.city.group.remove(part);part.geometry.dispose();off()}
    })
    const dispose=()=>{
      skin.restore()
      redraw()
      faces?.dispose()
      for(const f of remove)f()
      finish.dispose()
      this.active.delete(id)
    }
    this.active.set(id,{id,cell,first,last,facade,faces,focus,plan,lift,packet:room,dispose,visitors:clients(plan)})
  }
  private scan(drone:Drone){
    const {position:pos,liftDestination:ride,doors}=drone
    doors.nearby.clear()
    const {x,y,z}=pos
    this.last.copy(pos)
    const candidates:Candidate[]=[]
    for(const [cell,c] of this.cells){
      if(Math.abs(x-c.x-256)>392||Math.abs(z-c.z-256)>392)continue
      const {view:d,rows:r}=c
      for(let j=0;j<r.length;j+=3){
        const k=r[j]
        const cx=c.x+d.getUint16(k,true)/32,cz=c.z+d.getUint16(k+2,true)/32
        const dx=Math.abs(cx-x),dz=Math.abs(cz-z)
        const prominent=d.getUint8(k+12)>=7||d.getUint16(k+10,true)>136
        const rad=(d.getUint16(k+4,true)+d.getUint16(k+6,true))/32+(prominent?42:16)
        if(dx>rad||dz>rad)continue
        if(!c.plans.has(j)){
          const b=readBuilding(this.city.assets.terrain,d,k,c.x,c.z,true)
          const p=planHome(b,this.city.assets.terrain,this.yards?.find(cell,k),undefined,this.addresses?.get(cell+'-'+k))
          c.plans.set(j,p??null)
        }
        const p=c.plans.get(j)
        if(!p||y<p.base-4||y>p.b.y+p.b.h+7)continue
        const id=cell+'-'+k
        if((p.tenant||p.b.h>14)&&Math.hypot(cx-x,cz-z)<Math.hypot(p.b.w,p.b.d)*.5+28)
          doors.nearby.set(id,homeEntry(p,id,title(p)))
        const inside=homeContains(p,x,y,z,.71)
        const distance=inside?0:Math.hypot(p.frame.x-x,p.frame.z-z,p.base+1.43-y)
        const score=distance-(this.active.has(id)?4:0)-(drone.doors.crossing?.key===id?9:0)
        const prominentEntry=p.use!=='flat'
        if(inside||score<(prominentEntry?32:13.4)){
          const focus=ride?.id===id?ride.index:inside?floorAt(p,y):0
          candidates.push({id,inside,focus,d:score*(p.tenant?.use==='bank'?.629:prominentEntry?.849:1),cell,row:j,plan:p})
        }
      }
    }
    candidates.sort((a,b)=>Number(b.inside)-Number(a.inside)||a.d-b.d)
    const wanted=candidates.slice(0,4)
    for(const [id,r] of this.active)if(!wanted.some(t=>t.id===id))r.dispose()
    this.wanted=wanted
    this.dispatch()
  }
  update(drone:Drone,dt:number){
    const pos=drone.position
    this.clock-=dt
    if(this.clock<0||pos.distanceToSquared(this.last)>25){
      this.clock=.105
      if(this.yards&&(drone.altitude<182||this.current)&&drone.speed<48)this.scan(drone)
      else{
        this.last.copy(pos)
        drone.doors.nearby.clear()
        this.wanted=[]
        for(const room of this.active.values())if(!homeContains(room.plan,pos.x,pos.y,pos.z,2))room.dispose()
      }
    }
    this.current=undefined
    let near=false
    for(const r of this.active.values()){
      const {frame,base}=r.plan,u=frame.u(pos.x,pos.z),v=frame.v(pos.x,pos.z)
      if(pos.y>r.plan.b.y+r.plan.b.h||pos.y<base-1.27)continue
      if(homeContains(r.plan,pos.x,pos.y,pos.z)){this.current=r;break}
      if(Math.abs(u)<2&&v<3.1&&v>=0&&pos.y-base<3.19)near=true
    }
    const addresses=drone.doors.local
    for(const id of addresses.keys())if(!this.active.has(id))addresses.delete(id)
    for(const [id,room] of this.active)if(!addresses.has(id))addresses.set(id,homeEntry(room.plan,id,title(room.plan)))
    drone.interior=''
    drone.section=undefined
    drone.levelIndex=-1
    if(this.current){
      drone.interior=title(this.current.plan)
      const r=this.current
      drone.levelIndex=floorAt(r.plan,pos.y)
      if(!drone.riding){
        if(!r.section||r.section.level!==numberAt(drone.levelIndex))r.section=homeSection(r.plan,drone.levelIndex,r.packet)
        drone.section=r.section
      }
    }else if(Math.abs(pos.x-abrehot.x)<32&&Math.abs(pos.z-abrehot.z)<33&&pos.y>bookFloor&&pos.y<bookFloor+4*readingPitch){
      const u=abrehot.u(pos.x,pos.z),v=abrehot.v(pos.x,pos.z)
      if(Math.abs(u)<29.72&&v<23.68&&v>-27.59){
        drone.interior='Abrehot Library'
        drone.levelIndex=Math.floor((pos.y-bookFloor)/readingPitch)
        if(!drone.riding)drone.section=this.library[drone.levelIndex]
      }
    }
    drone.enclosed=!!drone.interior||near
  }
}
