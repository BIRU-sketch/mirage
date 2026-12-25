import {positionAlong} from './network.ts'
import type {Relief} from './geo.ts'
import type {ScheduledSection,Flow} from './movement.ts'

export type Strand={flow:Flow,part:ScheduledSection}
type Piece={x:number,y:number,z:number,r:number,from:number,to:number}
export type RoadWindow=Strand & Piece
type Eye={x:number,y:number,z:number}
type View={visible(x:number,y:number,z:number,r:number):boolean}

/**
 * Split a long polyline at arc-length intervals. Any point on an interval
 * is at most half its length from its midpoint. An extra margin covers
 * slope, bridge deck and lane offsets. The queue and phase remain global.
 */
export class RoadView{
  private cache=new WeakMap<Strand,RoadWindow[]>()
  readonly local:RoadWindow[]=[]
  readonly visible:RoadWindow[]=[]
  density=0
  private relief:Relief
  constructor(relief:Relief){this.relief=relief}
  split(unit:Strand){
    const known=this.cache.get(unit)
    if(known)return known
    const {part,flow}=unit,route=part.route
    const n=Math.ceil(route.length/126)
    const rows:RoadWindow[]=[]
    let at=0
    for(let i=0;i<n;i++){
      const to=i===n-1?route.length:route.length*(i+1)/n
      const center=(at+to)*.5
      const {x,z}=positionAlong(route,part.sign>0?center:route.length-center)
      const y=this.relief.at(x,z)+2
      const r=12+route.width*.5+(to-at)*.534
      rows.push({part,flow,x,y,z,r,from:at,to})
      at=to
    }
    this.cache.set(unit,rows)
    return rows
  }
  gather(roads:Strand[],pos:Eye,range:number){
    this.local.length=0
    this.density=0
    for(const unit of roads){
      const {flow,part}=unit
      const lanes=Math.min(flow.lanes,part.route.flags&2?part.route.lanes:Math.max(1,part.route.lanes>>1))
      for(const chunk of this.split(unit)){
        const d=(pos.x-chunk.x)**2+(pos.z-chunk.z)**2
        if(d>(range+chunk.r+123)**2)continue
        this.local.push(chunk)
        if(d<range*range)this.density+=lanes*(chunk.to-chunk.from)/flow.gap
      }
    }
  }
  select(view:View,pos:Eye,range:number){
    this.visible.length=0
    // The audible neighbourhood must survive view culling. Padding also
    // covers a small movement or turn before the next selection.
    for(const row of this.local){
      const dx=pos.x-row.x,dz=pos.z-row.z
      const d=dx*dx+dz*dz
      if(d>(range+row.r+14)**2)continue
      if(d>(row.r+142)**2){
        const radius=row.r+27+Math.sqrt(d+(row.y-pos.y)**2)*.032
        if(!view.visible(row.x,row.y,row.z,radius))continue
      }
      this.visible.push(row)
    }
  }
}

/** First vehicle centre on or beyond a route cut. Use half-open intervals
 * in lane-distance order so neither a turn nor a reversed road doubles it. */
export function firstMotor(cut:number,advance:number,gap:number,count:number){
  return Math.max(0,Math.min(count,Math.ceil((cut-advance)/gap)))
}
