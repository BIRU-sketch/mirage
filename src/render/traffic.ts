import {rankCars,cabColour,waiting} from '../world/taxi.ts'
import {classic} from '../world/design/motor/classic.ts'
import type {Bay} from '../world/courts.ts'
import {bays} from '../world/arenasite.ts'
import {RailService,type Transit} from '../world/transit.ts'
import {AirTraffic} from './airTraffic.ts'
import {Kinf} from './kinf.ts'
import type {KinfLine} from '../world/kinf.ts'
import {QueueLane,controls,indexSignals} from '../world/signals.ts'
import * as T from 'three'
import {Fabric,iron} from '../world/design/fabric.ts'
import {distant,tram} from '../world/design/vehicles.ts'
import {contacts,movingMaterial,MovingBatch,MovingView} from './moving.ts'
import {minivan,coach} from '../world/design/motor/transit.ts'
import {saloon} from '../world/design/motor/saloon.ts'
import {vehicleType} from './vehicleType.ts'
import type {Artwork} from '../world/art.ts'
import {binary} from '../world/assets.ts'
import {type Relief,wrap,clamp} from '../world/geo.ts'
import {Network,Way,positionAlong,type Route,deck} from '../world/network.ts'
import {random,schedule,distanceToEdge} from '../world/movement.ts'
import {Ride} from '../world/ride.ts'
import {RoadView,firstMotor,type RoadWindow,type Strand as Unit} from '../world/roadView.ts'
import {marketHours,tradingLanes} from '../world/trades.ts'
import type {Climate} from './climate.ts'

const paint=[0xe5e1d7,0xb2b9c5,0xebeae5,0x31343a,0x343435,0x636963,0x1e4b5d,0xc3bfad,0xafb7ba,0x98413b,0xabada7,0x7d1d19,0x225c74,0xd69733,0x263336,0x7e967d]
const wheelbase=[2.785,2.934,3.187,7.049,2.479]
const rollingRadius=[.338,.378,.355,.512,.306]
const selectVehicle=(type:number,near:boolean,close:boolean)=>type===4?(close?14:near?15:16):(close?10:near?0:4)+type
const asLane=(route:Route,lane:number,sign:number)=>{
  const oneWay=route.flags&2
  const count=oneWay?route.lanes:Math.max(2,route.lanes)
  const width=route.width/count
  const laneIndex=oneWay?lane:Math.min(lane,Math.floor(count*.5)-1)
  return sign*(route.width*.5-(laneIndex+.5)*width)
}
export class Traffic{
  readonly marketLanes:Set<Route>
  readonly group=new T.Group()
  readonly view=new MovingView()
  private agents:MovingBatch[]
  private shadow:MovingBatch
  private trains:RailService[]
  readonly air:AirTraffic
  readonly kinf:Kinf
  private local=new Map<number,Unit[]>()
  private active:Unit[]=[]
  private roads:RoadView
  private ride:Ride
  private eye=new T.Vector3()
  private direction=new T.Quaternion()
  private lens=0
  private last=new T.Vector3(-1e5,0,0)
  private range=0
  private fine=18
  private fidelity=1
  private staticSeeds=new Map<number,Unit[]>()
  readonly controlled=new Map<number,QueueLane[]>()
  readonly closest={range:1e4,x:0,z:0,motor:105}
  railRange=1e4
  presence=0
  vehicles=0
  railcars=0
  private constructor(
    private terrain:Relief,private network:Network,private climate:Climate,
    common:T.ShaderMaterial,paths:number[][],lrt:Transit,kinf:KinfLine,rims:T.Texture,cabin:T.Texture,private lots:Map<number,Bay[]>,
  ){
    this.roads=new RoadView(terrain)
    this.ride=new Ride(network,terrain)
    this.group.name='Traffic'
    this.air=new AirTraffic(terrain,common)
    this.kinf=new Kinf(kinf,common)
    this.group.add(...this.kinf.batches.map(b=>b.mesh))
    this.group.add(this.air.batch.mesh)
    this.trains=lrt.paths.map((_,i)=>new RailService(lrt,i))
    const material=movingMaterial(common)
    const close=movingMaterial(common)
    close.defines.MOTOR=1
    close.uniforms={...common.uniforms,uRims:{value:rims},uCabin:{value:cabin},uVehicleType:{value:vehicleType()}}
    // The first eight batches also serve the airport car parks.
    const models:[string,Fabric,T.ShaderMaterial,number,boolean][]=[
      ['Car',saloon(false,true),close,92,true],['Electric crossover',saloon(true,true),close,92,true],
      ['Minibus',minivan(true),close,92,true],['City bus',coach(true),close,92,true],
      ['Road traffic',distant(0),material,640,false],['Crossovers',distant(1),material,640,false],
      ['Taxi route',distant(2),material,640,false],['Bus route',distant(3),material,640,false],
      ['LRT cab',tram(true),material,64,true],['LRT',tram(false),material,64,true],
      ['Fastback',saloon(),close,64,true],['Crossover',saloon(true),close,64,true],
      ['Line taxi',minivan(),close,64,true],['Electric city bus',coach(),close,64,true],
      ['Restored taxi',classic(),close,24,true],['Blue taxi',classic(true),close,48,true],
      ['Taxi fleet',distant(4),material,192,false]
    ]
    this.agents=models.map(([name,shape,shader,max,shadow])=>{
      const b=new MovingBatch(name,shape,shader,max)
      b.mesh.userData.movingShadow=shadow
      return b
    })
    const ellipse=new Fabric()
    for(const y of [0,1])ellipse.quad([-1,y,-1],[-1,y,1],[1,y,1],[1,y,-1],iron)
    this.shadow=new MovingBatch('Road contact',ellipse,contacts(common),580)
    this.group.add(...this.agents.map(a=>a.mesh),this.shadow.mesh)
    const lights=indexSignals(network,lrt.signals)
    for(let j=0;j<paths.length;j++){
      const flow=schedule(network.routes,paths[j],j+1)
      if(!flow)continue
      const gates=controls(flow,lights)
      if(gates.length)this.controlled.set(flow.seed,Array.from({length:flow.lanes},(_,i)=>QueueLane.create(flow,i,gates)))
      for(const part of flow.sections){
        const current=this.local.get(part.index)
        if(current)current.push({flow,part})
        else this.local.set(part.index,[{flow,part}])
      }
    }
    this.marketLanes=tradingLanes(network,this.local)
  }
  static async create(terrain:Relief,network:Network,climate:Climate,material:T.ShaderMaterial,lrt:Transit,kinf:KinfLine,art:Artwork,lots:Map<number,Bay[]>){
    const raw=await binary('/world/flows.json.gz')
    const {rims,cabin}=art
    const paths=JSON.parse(new TextDecoder().decode(raw))
    return new Traffic(terrain,network,climate,material,paths,lrt,kinf,rims,cabin,lots)
  }
  private gather(pos:T.Vector3,r:number){
    this.active.length=0
    this.last.copy(pos)
    this.range=r
    this.network.nearby(pos.x,pos.z,r+220,(route,i)=>{
      if(route.kind<2||route.kind>5)return
      let relevant=false
      for(let j=0;j<route.points.length-3;j+=3){
        if(distanceToEdge(pos.x,pos.z,route.points,j)<(r+122)**2){relevant=true;break}
      }
      if(!relevant)return
      const links=this.local.get(i)
      if(links){this.active.push(...links);return}
      if(route.kind!==Way.Local||route.width<4.3||route.length<94||random(i*716)<.59)return
      const known=this.staticSeeds.get(i)
      if(known){this.active.push(...known);return}
      const flow=schedule(this.network.routes,[(i+1)*(route.flags&2||i%2?1:-1)],i+76591)
      const units=flow?[{flow,part:flow.sections[0]}]:[]
      this.staticSeeds.set(i,units)
      this.active.push(...units)
    })
    this.roads.gather(this.active,pos,r)
    this.lens=0
  }
  private road(unit:RoadWindow,pos:T.Vector3,time:number,pop:number,night:number,rSq:number){
    const {flow,part}=unit
    const {route,sign,offset}=part
    if(route.kind===Way.Local&&this.marketLanes.has(route)&&marketHours(this.climate.hour))return
    const k=route.kind,gap=flow.gap
    const count=Math.min(flow.lanes,route.flags&2?route.lanes:Math.max(1,route.lanes>>1))
    const start=offset+unit.from,end=offset+unit.to
    const controlled=this.controlled.get(flow.seed)
    for(let lane=0;lane<count;lane++){
      const queue=controlled?.[lane]
      const side=asLane(route,lane,sign)
      const seed=flow.seed*3181+lane*103
      const shifted=flow.speed*time*(1+lane*.15)+flow.length*random(seed)
      const advance=wrap(shifted,gap)
      const first=queue?queue.lowerBound(start,time):firstMotor(start,advance,gap,flow.vehicles)
      const limit=queue?queue.lowerBound(end,time):firstMotor(end,advance,gap,flow.vehicles)
      for(let i=first;i<limit;i++){
        // Identity travels with the vehicle even after crossing a road section.
        const j=wrap(i-Math.floor(shifted/gap),flow.vehicles)
        const motor=queue?.cars[i]
        const id=motor?.id??seed+j*3677
        if(random(id+3)>pop*(.86-night*.21))continue
        const dist=(queue&&motor?queue.distance(motor,time):i*gap+advance)-offset
        const along=sign>0?dist:route.length-dist
        const at=positionAlong(route,along,side)
        const sq=(at.x-pos.x)**2+(at.z-pos.z)**2
        if(sq>rSq)continue
        const surface=this.terrain.at(at.x,at.z)
        if(sq<16200){
          const r=sq+(surface+1-pos.y)**2
          if(r<this.closest.range**2){
            this.closest.x=at.x;this.closest.z=at.z
            this.closest.range=Math.sqrt(r)
            this.closest.motor=63+(motor?.v??flow.speed)*3.9+random(id+16)*31
          }
        }
        if(!this.view.visible(at.x,surface+2,at.z,13))continue
        const frac=random(id+35)
        const type=k>=3&&lane===0&&route.width>5.7&&frac<.087?3:
          frac<.25&&k!==5?2:frac<.56?1:frac>.977?4:0
        const near=sq<98**2&&pos.y-surface<102
        const scale=type===0?.94+random(id+135)*.13:1
        const axle=wheelbase[type]*scale
        const pose=near?this.ride.trace(route,along,side,sign,axle):undefined
        const dx=pose?.dx??at.dx*sign,dz=pose?.dz??at.dz*sign
        const lift=deck(route,along)
        const x=pose?.x??at.x,z=pose?.z??at.z
        const y=pose?.y??((lift>.66?this.terrain.at(at.x+at.dz*side,at.z-at.dx*side):surface)+lift+.094+k*.022)
        if(this.view.sight?.hidden(x,y-1.1,z,type===3?9:5.56,type===3?6.58:4.96))continue
        const rise=pose?.grade??0,bank=pose?.bank??0
        const red=random(id+72)<.7
        const body=type===4?cabColour(id):type===3?red?0xb52b24:0x216b8f:paint[Math.floor(random(id+99)*paint.length)]
        const close=near&&sq+(pos.y-y)**2<(this.fine*(type===3?1.83:type===2?1.25:1))**2
        const phase=near?wrap((dist+offset)/(rollingRadius[type]*scale),Math.PI*2):1
        this.agents[selectVehicle(type,near,close)].put(x,y,z,dx,dz,rise,scale,body,red?0xf7bd4f:0xefe9cf,
          near?id%1877+clamp(bank,-.34,.34):0,motor?.braking?1:0,phase,0,this.view.motion.at(id,x,y+(type===3?1.48:.91),z))
        this.vehicles++
        if(sq<340**2&&pos.y-y<196&&(near||lift<.1))this.shadow.put(x,y+.037,z,dx,dz,rise,1,type===3?7:3.48,type===3?1.79:1.38,this.climate.uniforms.uLighting.value*5.3,bank)
      }
    }
  }
  private park(pos:T.Vector3,night:number,pop:number){
    if((pos.x+537)**2+(pos.z+3720)**2>642**2)return
    for(const {x,z,dx,dz,id} of rankCars){
      if(!waiting(id,this.climate.hour,pop))continue
      const y=this.terrain.at(x,z)+.284
      const ds=(pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2
      if(ds>490**2||!this.view.visible(x,y+1,z,5.3)||this.view.sight?.hidden(x,y-.21,z,3.3,3.51))continue
      const grade=.4*(this.terrain.at(x+dx*1.25,z+dz*1.25)-this.terrain.at(x-dx*1.25,z-dz*1.25))
      const bank=(this.terrain.at(x-dz,z+dx)-this.terrain.at(x+dz,z-dx))*.5
      this.agents[selectVehicle(4,ds<81**2,ds<(this.fine*.87)**2)].put(x,y,z,dx,dz,grade,1,cabColour(id),0xffffff,id%1877+bank,0,-1.231)
      if(ds<219**2)this.shadow.put(x,y+.043,z,dx,dz,grade,1,3.09,1.206,0,bank)
      this.vehicles++
    }
    this.fill(pos,bays,night,pop,560,.15)
  }
  parked=0
  private fill(pos:T.Vector3,rows:Bay[],night:number,pop:number,radius:number,lift:number){
    const sq=radius*radius
    for(const {x,z,dx,dz,id} of rows){
      if(random(id+125)>pop*(.85-.57*night)||(pos.x-x)**2+(pos.z-z)**2>sq)continue
      const y=this.terrain.at(x,z)+lift
      if(!this.view.visible(x,y+1,z,7)||this.view.sight?.hidden(x,y-.23,z,4,3.34))continue
      const direction=random(id+12)>.4?1:-1
      const u=dx*direction,v=dz*direction
      const grade=.25*(this.terrain.at(x+u*2,z+v*2)-this.terrain.at(x-u*2,z-v*2))
      const d=(x-pos.x)**2+(y-pos.y)**2+(z-pos.z)**2
      if(d>sq)continue
      this.parked++
      const type=random(id+91)>.495?1:0
      const close=d<(this.fine*.625)**2
      const bank=d<61**2?(this.terrain.at(x-v,z+u)-this.terrain.at(x+v,z-u))*.5:0
      this.agents[(close?10:d<61**2?0:4)+type].put(x,y,z,u,v,grade,.965,
        paint[Math.floor(random(id+407)*paint.length)],0xdcd4bd,d<61**2?id%1877+clamp(bank,-.34,.34):0,0,-1)
      if(d<300**2)this.shadow.put(x,y+.046,z,u,v,grade,1,3.14,1.29,0,bank)
      this.vehicles++
    }
  }
  private rail(pos:T.Vector3,time:number){
    this.railcars=0
    for(let i=0;i<this.trains.length;i++){
      const service=this.trains[i]
      const line=service.line
      service.passing(time,this.climate.uniforms.uNight.value,(center,serial)=>{
        const site=positionAlong(line,center)
        if((site.x-pos.x)**2+(site.z-pos.z)**2>3060**2)return
        this.railRange=Math.min(this.railRange,Math.hypot(pos.x-site.x,pos.y-this.terrain.at(site.x,site.z)-10,pos.z-site.z))
        for(let car=-1;car<=1;car++){
          const d=center+car*11.25
          const a=positionAlong(line,d-4.6),b=positionAlong(line,d+4.6)
          const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1
          const yaw=car===-1?-1:1
          const t=this.terrain
          const y=t.at(a.x,a.z),h=t.at(b.x,b.z)
          const cabin=this.agents[car?8:9]
          if(!this.view.visible(a.x,y+10,a.z,28))continue
          const u=.5*(a.x+b.x),v=.5*(y+h)+8.405,w=.5*(a.z+b.z)
          const flow=this.view.motion.at(-1e12+i*1e7+serial*4+car,u,v+1.5,w)
          cabin.put(u,v,w,yaw*dx/l,yaw*dz/l,(h-y)*yaw/l,1,i>1?0x145760:0x157d51,0,0,0,1,0,flow)
          this.railcars++
        }
      })
    }
  }
  update(pos:T.Vector3,alt:number,dt:number,detail:number,pop:number,camera:T.Camera){
    for(const lanes of this.controlled.values())for(const lane of lanes)lane.update(this.climate.elapsed)
    this.closest.range=this.railRange=1e4
    this.presence=this.parked=0
    this.view.update(camera)
    this.fine=clamp(camera.projectionMatrix.elements[5]*12*detail*this.fidelity,9,43)
    if(pop<=0||alt>4500){
      this.air.nearest=1e5
      this.kinf.hide()
      this.vehicles=this.railcars=0;this.group.visible=false;return
    }
    this.group.visible=true
    this.air.update(pos,this.climate.elapsed,this.view,this.shadow,this.agents)
    this.kinf.update(pos,this.climate.elapsed,this.view,this.shadow)
    if(alt>2050){
      for(const batch of this.agents)batch.commit()
      this.vehicles=this.railcars=0
      this.shadow.commit()
      return
    }
    const range=Math.max(520,1080*detail+80)
    // Roads and route definitions never change after loading.
    if(this.last.distanceToSquared(pos)>110**2||this.range!==range){
      this.gather(pos,range)
    }
    const night=this.climate.uniforms.uNight.value
    const time=this.climate.elapsed
    this.vehicles=0
    // Estimate the surrounding sound bed from route occupancy. Listening
    // direction should have no effect on the total amount of traffic.
    this.presence=this.roads.density*pop*(.86-night*.21)
    const projection=camera.projectionMatrix.elements
    const lens=projection[0]+projection[5]
    if(Math.abs(lens-this.lens)>.014||this.eye.distanceToSquared(pos)>100||
      Math.abs(this.direction.dot(camera.quaternion))<.999926){
      this.eye.copy(pos)
      this.direction.copy(camera.quaternion)
      this.lens=lens
      this.roads.select(this.view,pos,range)
    }
    for(const entry of this.roads.visible){
      if(entry.part.route.kind===Way.Local&&alt>650)continue
      this.road(entry,pos,time,pop,night,range*range)
    }
    this.park(pos,night,pop)
    if(alt<388)for(const rows of this.lots.values())this.fill(pos,rows,night,pop,Math.min(395,279*detail+86),.112)
    this.rail(pos,time)
    for(const a of this.agents)a.commit()
    this.shadow.commit()
  }
}

