import {clamp,wrap,type Relief} from './geo.ts'
import {type Route,Way} from './network.ts'
import {routeFromPoints} from './movement.ts'

export type Stop={name:string,am:string,x:number,z:number,a:number,width:number,dist:number[]}
export type Transit={stops:Stop[],signals:number[][],paths:number[][][]}
export const stationSign=64
export const railHeight=8.35

export function platformSlope(stop:Stop,terrain:Relief){
  const a=stop.a,x=Math.cos(a)*26,z=Math.sin(a)*26
  return (terrain.at(stop.x+x,stop.z+z)-terrain.at(stop.x-x,stop.z-z))/52
}
type Section={start:number,end:number,depart:number,arrive:number,fast:number,ramp:number}

/** Piecewise constant acceleration, cruise, braking and dwell. Schedules for
 * the two lines are interleaved on their shared central pair of tracks. */
export class RailService {
  readonly line:Route
  readonly segments:Section[]=[]
  readonly duration:number
  readonly phase:number
  readonly index:number
  constructor(data:Transit,index:number){
    this.index=index
    this.line=routeFromPoints(data.paths[index],Way.Tram)
    const stops=data.stops.filter(stop=>stop.dist[index]>=0).sort((a,b)=>a.dist[index]-b.dist[index])
    const acceleration=1.08
    const ordered=stops.map(s=>clamp(s.dist[index],18,this.line.length-18))
    let time=0,pivot=0
    for(let i=0;i<ordered.length-1;i++){
      if(stops[i].name==='Leghar')pivot=time
      const start=ordered[i],end=ordered[i+1]
      time+=13
      const distance=end-start
      const fast=Math.min(18.2,Math.sqrt(distance*acceleration))
      const ramp=fast/acceleration
      const arrive=time+distance/fast+ramp
      this.segments.push({start,end,depart:time,arrive,ramp,fast})
      time=arrive
    }
    this.duration=time+16
    this.phase=pivot+[0,44,134,90][index]
  }
  at(t:number){
    if(t<0||t>this.duration||!this.segments.length)return null
    for(const run of this.segments){
      if(t<run.depart)return run.start
      if(t>run.arrive)continue
      const a=t-run.depart,b=run.arrive-t
      if(a<run.ramp)return run.start+.5*run.fast*a*a/run.ramp
      if(b<run.ramp)return run.end-.5*run.fast*b*b/run.ramp
      return run.start+run.fast*(a-run.ramp*.5)
    }
    return this.segments.at(-1)!.end
  }
  passing(time:number,night:number,callback:(distance:number,serial:number)=>void){
    const period=180,quiet=night>.83
    const offset=time+this.phase
    for(let t=wrap(offset,period),j=0;t<this.duration;t+=period,j++){
      if(quiet&&(Math.floor(offset/period)-j)%3!==0)continue
      const distance=this.at(t)
      if(distance!==null)callback(distance,Math.floor(offset/period)-j)
    }
  }
}
