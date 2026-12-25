import * as T from 'three'
import {venueSection,type Section} from '../world/sectionMap.ts'
import {publicSites,auditoriumAt,interiorAt,landingOf,type Venue} from '../world/venues.ts'
import {seesGate,approach} from './aperture.ts'
import {sightAcrossFloor} from '../world/roomSight.ts'
import {turbofan} from './engines.ts'
import {orbits} from './orbits.ts'
import {HallArt,displayArt} from './hallArt.ts'
import {luggage} from './baggage.ts'
import {chairs} from './audience.ts'
import vitrine from './vitrine.glsl?raw'
import {captureView,type Capture} from './roomCapture.ts'
import {roomFaces} from './roomFaces.ts'
import {interiorMaterial} from './interior.ts'
import type {Room,Request} from '../world/venue.worker.ts'
import type {Drone} from '../flight/drone.ts'
import type {Airspace} from '../flight/airspace.ts'
import {surfaceGeometry} from './geometry.ts'
import {hull} from '../flight/hull.ts'
import type {Elevators} from './elevators.ts'

type Task=Request&{priority:number}
type Live={sections:Map<number,Section>,packet:Room['packet'],capture:Capture,reflection?:T.Mesh,seats?:ReturnType<typeof chairs>,faces?:ReturnType<typeof roomFaces>,dispose:()=>void,update?:(dt:number)=>void,mesh:T.Mesh,latency:number}
const name=({key,index}:Request)=>key+'@'+index

/** Each venue streams independently of the district tiles. Keep the slabs,
 * core and openings solid in the architectural layer and dress the relevant
 * floors on a worker. A fast lift can request its destination in advance. */
export class Venues{
  readonly active=new Map<string,Live>()
  readonly group=new T.Group()
  private readonly gallery:HallArt
  private readonly frustum=new T.Frustum()
  private readonly projection=new T.Matrix4()
  private worker?:Worker
  private pending=''
  private wants:Task[]=[]
  private material:T.ShaderMaterial
  private space:Airspace
  private clock=0
  private last=new T.Vector3(0,1e8,0)
  current?:Venue
  get loading(){return !!this.pending}
  hasFloor(key:string,index:number){
    return this.active.has(key+'@'+index)||this.active.has(key+'@0')&&publicSites.some(v=>v.key===key&&v.hall)
  }
  constructor(space:Airspace,material:T.ShaderMaterial,compressed=false){
    this.gallery=new HallArt(compressed)
    this.group.name='Public interiors'
    this.material=material
    this.space=space
  }
  private insert(room:Room,art?:T.Texture|null,projection?:T.Texture|null){
    const finish=interiorMaterial(this.material,room.field,true)
    const mesh=new T.Mesh(surfaceGeometry(room.packet),finish)
    mesh.geometry.setDrawRange(0,room.opaque)
    let panes:T.Mesh<T.BufferGeometry,T.ShaderMaterial>|undefined
    if(room.opaque<room.packet.indices.length){
      const geo=new T.BufferGeometry()
      for(const [key,attr] of Object.entries(mesh.geometry.attributes))geo.setAttribute(key,attr)
      geo.setIndex(mesh.geometry.index)
      geo.boundingSphere=mesh.geometry.boundingSphere
      geo.setDrawRange(room.opaque,room.packet.indices.length-room.opaque)
      const material=new T.ShaderMaterial({uniforms:finish.uniforms,
        vertexShader:finish.vertexShader,fragmentShader:vitrine,transparent:true,
        depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
      panes=new T.Mesh(geo,material)
      panes.name='Exhibit glass'
      mesh.add(panes)
    }
    mesh.renderOrder=-5
    mesh.name='Visitor hall · '+name(room)
    const site=publicSites.find(s=>s.key===room.key)!
    displayArt(finish,site,art)
    const show=orbits(mesh,site,room.index,projection)
    const faces=roomFaces(site,room,mesh,this.material)
    const capture=captureView(room,mesh)
    const seats=chairs(mesh,site,auditoriumAt(site,room.index))
    const motion=room.index!==0?undefined:site.key==='terminal-2'?luggage(mesh,site,this.space):
      site.key==='science'?turbofan(mesh,site):undefined
    this.group.add(mesh)
    const release=this.space.add(hull(room.packet,room.bounds))
    const dispose=()=>{
      this.group.remove(mesh)
      faces?.dispose()
      capture.dispose()
      show?.dispose()
      seats?.dispose()
      motion?.dispose()
      panes?.geometry.dispose();panes?.material.dispose()
      mesh.geometry.dispose();finish.dispose()
      release()
      this.active.delete(name(room))
    }
    this.active.set(name(room),{mesh,sections:new Map(),packet:room.packet,dispose,capture,reflection:show?.reflection,faces,seats,latency:room.elapsed,update:motion?.update})
  }
  private dispatch(){
    if(this.pending)return
    const next=this.wants.find(row=>!this.active.has(name(row)))
    if(!next)return
    if(!this.worker){
      const worker=this.worker=new Worker(new URL('../world/venue.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=async({data}:MessageEvent<Room>)=>{
        const [art,projection]=await this.gallery.ready(data.key)
        this.pending=''
        if(this.wants.some(t=>name(t)===name(data)))this.insert(data,art,projection)
        this.dispatch()
      }
      worker.onerror=err=>{
        console.error('Public interior',err.message)
        worker.terminate()
        this.worker=undefined
        this.pending=''
      }
    }
    this.gallery.load(publicSites.find(s=>s.key===next.key)!)
    this.pending=name(next)
    this.worker.postMessage(next)
  }
  private select(drone:Drone,lifts:Elevators){
    const {x,y,z}=this.last.copy(drone.position)
    const queue:Task[]=[]
    for(const site of publicSites){
      const {frame,levels,base,radius,key,ceiling}=site
      if(Math.abs(frame.x-x)>radius+138||Math.abs(frame.z-z)>radius+138||y>base+ceiling+107||y<base-60)continue
      if(site.entryGlazing&&this.current!==site&&!lifts.active.get(key)?.car.riding){
        const priority=approach(site,this.last,!!this.current,this.wants.some(t=>t.key===key),drone.speed)
        if(Number.isFinite(priority)){
          let low=false
          for(const c of site.crossings??[]){
            const delta=y-base-c.gate.y!
            if(delta< -4||delta>c.gate.h+4)continue
            const distance=Math.hypot(frame.u(x,z)-c.gate.x,frame.v(x,z)-c.gate.z)
            if(distance<28+c.length){
              queue.push({key,index:c.index,priority:priority+.2})
              low||=c.index===0
            }
          }
          if(!low&&(!site.crossings||y<base+12))queue.push({key,index:0,priority})
        }
        continue
      }
      const d=Math.max(0,Math.hypot(x-frame.x,z-frame.z)-radius)
      // Keep a wider exit band to avoid churning the worker on climbs
      // near a roof, and reserve the heaviest floors for low approaches.
      const distant=d>87||y>base+ceiling+46
      if(distant&&(d>103||y>base+ceiling+61||!this.wants.some(task=>task.key===key)))continue
      const floor=landingOf(site,y)
      const car=lifts.active.get(key)?.car
      const add=(index:number,priority:number)=>{
        if(index<0||index>=levels.length)return
        if(queue.some(r=>r.key===key&&r.index===index))return
        queue.push({key,index,priority:priority+d})
      }
      if(site.hall){add(0,0);continue}
      for(const c of site.crossings??[])if(y>=base+c.gate.y!-2.014&&y<=base+c.gate.y!+c.gate.h+2.014)add(c.index,.9)
      if(site.atrium&&!site.tower){
        add(floor,0)
        levels.forEach((_,i)=>add(i,Math.abs(i-floor)))
        continue
      }
      if(car?.riding){
        add(car.target,0)
        add(car.target-1,1)
      }
      if(!car?.riding||car.stage!=='travel'||Math.abs(car.height-levels[car.target]-base)<9.5){
        add(floor,0)
        if(d<46){
          add(floor-1,1)
          add(floor+1,2)
        }
      }
    }
    this.wants=queue.sort((a,b)=>a.priority-b.priority).slice(0,7)
    for(const [id,room] of this.active)if(!this.wants.some(t=>name(t)===id))room.dispose()
    this.gallery.sweep(new Set(this.wants.map(t=>t.key)))
    this.dispatch()
  }
  focus(camera:T.PerspectiveCamera){
    if(!this.active.size)return
    const p=camera.position
    // The collision solver may have crossed a threshold this frame.
    const current=interiorAt(p.x,p.y,p.z)
    for(const room of this.active.values()){
      room.faces?.update(camera,current)
      if(room.mesh.visible)room.seats?.update(camera,current,room.faces?.gate)
    }
  }
  /** Only use the indoor-only draw if the entire room is ready. A gate
   * behind a wall or beyond the frustum cannot reveal any outdoor pixels.
   * The simulation, collisions, shadows and streaming always stay live. */
  canHideCity(camera:T.PerspectiveCamera){
    const site=this.current,p=camera.position
    if(!site?.enclosed||interiorAt(p.x,p.y,p.z)!==site)return false
    if(site.hall?!this.active.has(site.key+'@0'):!site.levels.every((_,i)=>this.active.has(site.key+'@'+i)))return false
    const level=site.hall?0:landingOf(site,p.y)
    const walls=this.active.get(site.key+'@'+level)?.faces?.occlusion
    const frustum=this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    for(const door of site.entries){
      const [x,z]=site.frame.at(door.x,door.z)
      const y=site.base+(door.y??0)+door.h*.5
      const d=Math.hypot(door.w,door.d)*.5+.167
      // Exact projection of the oriented doorway onto each frustum
      // plane. A loose sphere reaches behind the eye at a threshold.
      if(!seesGate(site,door,frustum.planes))continue
      const landing=landingOf(site,site.base+(door.y??0)+.02)
      const through=sightAcrossFloor(site,landing,p,.09)
      if(through&&!through(x,y,z,d,door.h*.5+.134))continue
      if(!walls?.hides(x,y,z,d,door.h*.5+.137,d,true))return false
    }
    return true
  }
  update(drone:Drone,lifts:Elevators,dt:number){
    const {x,y,z}=drone.position
    const site=this.current=interiorAt(x,y,z)
    if(site){
      drone.interior=site.title
      drone.enclosed=true
      const level=landingOf(site,y)
      drone.levelIndex=level-(site.ground??0)
      const active=this.active.get(site.key+'@'+(site.hall?0:level))
      drone.section=undefined
      if(active&&!drone.riding){
        if(!active.sections.has(level))active.sections.set(level,venueSection(site,level,active.packet))
        drone.section=active.sections.get(level)
      }
    }
    for(const room of this.active.values())room.update?.(dt)
    this.clock-=dt
    if(this.clock<0||this.last.distanceToSquared(drone.position)>20){
      this.clock=.121
      this.select(drone,lifts)
    }
  }
}
