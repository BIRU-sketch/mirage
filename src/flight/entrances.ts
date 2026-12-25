import {approachFlight} from '../world/arrivals.ts'
import {publicDoors,arrivalMatch,libraryDoor} from '../world/publicDoors.ts'
import {publicSites,landingOf,type Venue} from '../world/venues.ts'
import {clamp,radians,wrap,type Point,type Relief} from '../world/geo.ts'
import type {HomePlan} from '../world/floorplan.ts'
import type {Pose} from './drone.ts'
import type {Location} from '../world/gazetteer.ts'

type Position=Point&{y:number}
export type Approach=ReturnType<typeof approachFlight>&{
  site?:Venue, key:string, label:string, w:number, h:number, first:boolean, setback?:number, premise?:HomePlan
}
export function homeEntry(p:HomePlan,key:string,label:string):Approach{
  const rise=p.base-p.grade
  const steps=Math.min(9,Math.max(1,Math.ceil(rise/.188)))
  // Address builders verify the clear space before the stair using
  // neighbouring parcel outlines. Narrow lanes retain a close arrival.
  const front=p.tenant&&'view' in p.tenant?p.tenant.view:undefined
  const setback=front?Math.max(.417,p.frame.v(front[0],front[1])-.571-steps*.289):undefined
  return {setback,premise:p,f:p.frame,n:steps,base:p.base,rise,depth:.571,length:steps*.289,w:p.door,h:p.entry.h,label,key,first:true}
}

/** Arrive in front of the stairs with a direct sight line into the lobby.
 * The pilot retains the time, lens and weather. No clipping or interior warp. */
export function approachPose(g:Approach,terrain:Relief):Pose{
  const setback=g.setback??(g.site?3.68:.417)
  const [x,z]=g.f.at(0,g.depth+g.length+setback)
  const y=Math.max(terrain.at(x,z)+1.476,g.base-g.rise+(g.site?1.635:1.44))
  const pitch=clamp(Math.atan2(g.base+1.525-y,g.depth+g.length+setback+3.05)*57.29578,0,14.4)
  return {x,y,z,heading:g.f.angle,pitch}
}

export class Entrances{
  readonly gates:Approach[]=[]
  readonly local=new Map<string,Approach>()
  // We can point to a large building from a rear street or the roof.
  // Only the nearest thresholds have an actual streamed aperture.
  readonly nearby=new Map<string,Approach>()
  floorReady?:(id:string,index:number)=>boolean
  ready(g:Approach){
    if(!g.site)return this.local.has(g.key)
    if(!this.floorReady||g.site===libraryDoor)return true
    return this.floorReady(g.key,g.site.hall?0:landingOf(g.site,g.base+1.329))
  }
  nearest?:Approach
  crossing?:Approach
  private readonly terrain:Relief
  constructor(terrain:Relief){
    this.terrain=terrain
    for(const site of [...publicSites,libraryDoor]){
      const indices=publicDoors[site.key]??(site.tower||site.key==='headquarters'?[...site.entries.keys()]:[])
      for(const [j,i] of indices.entries()){
        const e=site.entries[i]
        if(e.shared)continue
        const approach=approachFlight(site,i,terrain)
        // A terrace may be one storey above a separate entrance. Start
        // level with its floor and leave the forecourt available below.
        const terrace=publicDoors[site.key]?{depth:1.327,length:.872,rise:0,n:0,setback:1.473}:{}
        this.gates.push({...approach,...terrace,site,key:site.key,label:site.title,w:e.w,h:e.h,first:j===0})
      }
    }
  }
  /** The exact selected landmark or one of its curated views. Never
   * redirect a saved camera, a street, or a pin on the other side of town. */
  forPlace(place:Location){
    if(place.visit||place.frame||place.premise||!place.view||place.kinf!==undefined||!['skyline','landmark','market','heritage','transit'].includes(place.type))return
    let best:Approach|undefined,distance=Infinity
    for(const g of this.gates){
      if(!g.first)continue
      const site=g.site!
      const d=Math.hypot(site.frame.x-place.x,site.frame.z-place.z)
      if(arrivalMatch(g.key,g.label,place.name))return g
      if(publicDoors[site.key])continue
      const byName=place.name.startsWith(g.label+' ·')||
        (site.key==='dashen'&&place.name.startsWith('Dashen Bank ·'))||
        (site.key==='headquarters'&&place.name.startsWith('CBE ·'))||
        (site.key==='awash'&&place.name.startsWith('Awash Bank ·'))||
        (site.key==='wegagen'&&place.name.startsWith('Wegagen Bank ·'))
      if((d<2.67||byName&&d<site.radius+22)&&d<distance){best=g;distance=d}
    }
    return best
  }
  pose(g:Approach){return approachPose(g,this.terrain)}
  update(p:Position,interior:string,heading=0){
    this.nearest=this.crossing=undefined
    if(interior)return
    let best=Infinity,ramp=Infinity
    const dx=Math.sin(heading*radians),dz=-Math.cos(heading*radians)
    const consider=(g:Approach)=>{
      const {f,base,w,h,depth,length,rise,site}=g
      const lot=g.premise?.b
      const major=!!(g.premise?.tenant||lot&&lot.h>14)
      const limit=site?Math.max(69,site.radius+18):major&&lot?Math.hypot(lot.w,lot.d)+17:11.5
      if(Math.abs(p.x-f.x)>limit||Math.abs(p.z-f.z)>limit||p.y<base-rise-3.22||p.y>base+(site?site.ceiling+11:major&&lot?lot.h+6:h+.61))return
      const u=Math.abs(f.u(p.x,p.z)),v=f.v(p.x,p.z)
      const d=Math.hypot(u,v),outside=v>=-.7
      const tx=(site?.frame.x??lot?.x??f.x)-p.x,tz=(site?.frame.z??lot?.z??f.z)-p.z
      const target=Math.hypot(tx,tz),facing=(tx*dx+tz*dz)/Math.max(.01,target)
      const size=site?.radius??(lot?Math.hypot(lot.w,lot.d)*.5:0)
      // The pilot can approach a blank side or roof. Offer the closest
      // exterior door of that building. At eye height a directly aligned
      // entrance always wins over a more distant named tower.
      if(!(site||major?outside&&d<(site?69:g.premise?.tenant?27:17)||target<size+13&&(facing>-.17||target<size):outside&&d<limit))return
      const preference=(outside?d+.29*u:target+18+d*.237)+(site||major?5.673*(1-facing):.1)+Math.max(0,p.y-base-h)*.13
      if(preference<best){best=preference;this.nearest=g}
      // Opposite doors in a narrow lane can share a single approach.
      // At equal distance, prefer the one the drone is flying towards.
      const score=d+3.37*(1-dx*f.s+dz*f.c)
      if(u<Math.max(.72,w*.5+.43)&&v>=-.59&&v<length+depth+(site?8.961:Math.max(1.71,(g.setback??0)+.824))&&p.y<base+h-.149&&score<ramp){
        this.crossing=g;ramp=score
      }
    }
    for(const g of this.gates)consider(g)
    for(const g of this.nearby.values())if(!this.local.has(g.key))consider(g)
    for(const g of this.local.values())consider(g)
    if(this.crossing)this.nearest=this.crossing
  }
}

/** On the lower approach to a real staircase, a level flight follows
 * the treads as it climbs. The sweep through the collision world still
 * runs last, so a jamb, person-height barrier or closed door stays solid.
 * Vertical input, looking steeply, boost and precision all override it. */
export function followSteps(g:Approach,previous:Position,p:Position){
  const {f,base,depth,length,rise,h}=g
  const d=f.v(p.x,p.z)
  const run=f.v(previous.x,previous.z)-d
  if(run<=.00002||d<-.64||d>depth+length+1.1)return
  const tread=base-rise*clamp((d-depth-.47)/length,0,1)
  const eye=Math.min(1.435,h-.528)
  if(previous.y<=tread+eye+.59){
    const target=Math.max(tread+eye,Math.min(p.y,tread+eye+.127))
    p.y=clamp(target,previous.y-run*.41,previous.y+run*.769)
  }
}
export function aligned(g:Approach,p:Pose){
  return Math.abs(wrap(p.heading-g.f.angle+180,360)-180)<8&&Math.abs(g.f.u(p.x,p.z))<g.w*.34
}
