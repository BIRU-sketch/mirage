import {libraryDoor} from './publicDoors.ts'
import {circle} from './mesh.ts'
import {suiteSites,type SuiteDoor} from './suites.ts'
import type {Tower} from './towerPlan.ts'
import {atrium,usableRoom,suites,guestRoute,receptionRoute,retailFlight,shopApproach} from './buildingLayout.ts'
import {lobbyRoute} from './arrivals.ts'
import type {HomePlan} from './floorplan.ts'
import type {Venue,Entry,Landing} from './venues.ts'
import {floorPlate,liftAt} from './venues.ts'
import type {XZ,GeometryPacket} from './mesh.ts'
import type {SiteFrame} from './siteFrame.ts'
import {homeCore} from './design/circulation.ts'
import {numberAt,destination,addressLevel} from './destinations.ts'

export type Section={
  frame:SiteFrame,level:string,label:string,ring:XZ[],packet:GeometryPacket,details?:GeometryPacket[],height:number,
  rooms?:SuiteDoor[],galleryStair?:Landing,
  atrium?:XZ[],bridges:XZ[][],route?:XZ[],stairs?:Landing,car?:Landing,gates:Entry[]
}
export function homeSection(p:HomePlan,index:number,packet:GeometryPacket):Section{
  const core=p.decks?.core??homeCore(p,p.floors)
  const r=usableRoom(p)
  const volume=index<=1?atrium(p,r,p.decks?.heights):undefined
  const stair=volume&&retailFlight(volume)
  const galleryStair=stair?{x:stair.x,z:(stair.low+stair.high)*.5,d:stair.low-stair.high,w:stair.w}:undefined
  const wing=index>0&&!volume&&(p.use==='residence'||p.use==='hotel')?suites(r,p.use==='hotel'):undefined
  const route=p.use==='mall'?shopApproach(r,core,index)?.route:wing&&core.car?guestRoute(wing,r,core.car):volume&&!index?receptionRoute(r,core):undefined
  const height=p.base+(p.decks?.heights[index]??index*p.pitch)
  return {frame:p.frame,level:numberAt(index),label:addressLevel(p,index),galleryStair,route,rooms:wing?.doors,
    atrium:index===1?volume?.ring:undefined,ring:p.decks?.plates[index]??p.ring,packet,height,bridges:[],stairs:core.stair,car:core.car,
    gates:index?[]:[{x:0,z:0,w:p.door,d:.24,h:p.entry.h}]}
}
export function venueSection(site:Venue,index:number,packet:GeometryPacket):Section{
  const {frame,levels,base,atrium}=site
  const floor=levels[index],height=base+floor
  const car=liftAt(site)
  const gates=site.entries.filter(g=>Math.abs((g.y??0)-floor)<1.57)
  const bridges=site.crossings?.filter(c=>c.index===index).map(c=>c.ring)??[]
  const route=index===0&&site.car&&(site.tower||site.key==='headquarters')?
    [[gates[0].x,gates[0].z] as XZ,...lobbyRoute(site,0),[site.car.x,site.car.z] as XZ]:undefined
  const rooms=site.tower?.project!==undefined&&!site.crossings?.some(s=>s.index===index)&&(site.tower.use==='apartment'||site.tower.use==='hotel')&&
    index>=site.tower.podium&&index<levels.length-1?suiteSites(site as Tower,index):undefined
  return {frame,route,rooms,level:numberAt(index-(site.ground??0)),label:car?destination(car,index,site):site.title,
    ring:floorPlate(site,index),packet,height,bridges,gates,car:site.car,stairs:site.stair,
    atrium:atrium&&index>=atrium.first?atrium.ring:site.court&&index<site.court.floors?site.court.ring:undefined}
}

/** The reading room has permanent architecture, in three separate
 * detail bands. Read it in place instead of streaming a duplicate. */
export function readingSections(layers:{name:string,packet:GeometryPacket}[]):Section[]{
  const [packet,...details]=layers.filter(r=>r.name===libraryDoor.title).map(r=>r.packet)
  if(!packet)return []
  const {frame,base,levels,entries,perimeter}=libraryDoor
  return levels.map((y,i)=>({
    packet,details,frame,height:base+y,ring:perimeter,level:numberAt(i),label:i?'Reading gallery':'Reading room',
    bridges:[],atrium:i?circle(0,0,13.36,13.36,64):undefined,gates:i?[]:entries,
    stairs:{x:0,z:-11.6,d:2.35,w:12.84},car:{x:0,z:-16.96,d:2.54,w:2.76},
  }))
}

/** A horizontal slice of the exact streamed triangles, in metres in the
 * building's own coordinate system. Cache it for the floor's lifetime.
 * Low cut for counters and furniture, high cut for the principal walls. */
export function trace(plan:Section,above:number,draw:(x:number,z:number,u:number,v:number)=>void){
  if(plan.details)for(const packet of plan.details)trace({...plan,packet,details:undefined},above,draw)
  const {frame:f,height,packet:{indices:idx,data:b}}=plan,y=height+above
  for(let i=0;i<idx.length;i+=3){
    let a=idx[i]*12,c=idx[i+1]*12,d=idx[i+2]*12
    const p=b[a+1]>y,q=b[c+1]>y,r=b[d+1]>y
    if(p===q&&q===r)continue
    if(p===q){const t=d;d=a;a=t}
    else if(p===r){const t=c;c=a;a=t}
    const x=b[a],z=b[a+2],h=b[a+1]
    const t=(y-h)/(b[c+1]-h),k=(y-h)/(b[d+1]-h)
    const x1=x+(b[c]-x)*t,z1=z+(b[c+2]-z)*t
    const x2=x+(b[d]-x)*k,z2=z+(b[d+2]-z)*k
    if((x1-x2)**2+(z1-z2)**2<.0018)continue
    draw(f.u(x1,z1),f.v(x1,z1),f.u(x2,z2),f.v(x2,z2))
  }
}
