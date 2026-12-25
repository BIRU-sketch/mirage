import sites from '../../scripts/world/sites.json' with {type:'json'}
import {clamp,wrap,smooth,radians,type Relief} from './geo.ts'

// Imagined passenger service on the roofs of the 2057 buildings. This
// closed loop and its elevations are fictional, in local simulation units.
export const platforms=[
  // Building, public stop name, Amharic, platform orientation, bend, cruise height.
  ['Weavers East','The Weavers','ሸማኔዎች',-16,-125,416],
  ['Atlas','Kazanchis','ካዛንቺስ',-34,-177,471],
  ['Yeka','Yeka','የካ',32,-443,547],
  ['Ayat','Ayat','አያት',-16,-390,532],
  ['Megenagna','Megenagna','መገናኛ',25,-165,395],
  ['Bole Helix','Bole','ቦሌ',-18,77,345],
  ['Birhan','Birhan','ብርሃን',-22,-151,388],
  ['Saba','Saba','ሰባ',7,-142,372],
  ['Adwa Heights','Lideta','ልደታ',5,-81,420],
  ['Tibeb','Sengatera','ሰንጋተራ',-36,-176,465],
] as const

export const deckRise=5.76
export const halt=17,lift=9.5
export const services=platforms.map(([tower,name,am,angle,bend,cruise],index)=>{
  const [,x,z,,h]=sites.find(row=>row[0]===tower)! as [string,number,number,number,number]
  return {index,tower,name,am,x,z,h,angle:angle*radians,bend,cruise}
})
export type Station=typeof services[number]
export type Gate=Station&{y:number}
export type Leg={origin:Gate,target:Gate,start:number,run:number,span:number,acceleration:number,
  dx:number,dz:number,departure:number,arrival:number}
export type Flight={x:number,y:number,z:number,heading:number,bank:number,pitch:number,thrust:number,
  speed:number,onDeck:boolean,station:number,remaining:number}
const pi=Math.PI,tau=pi*2
const angleMix=(a:number,b:number,f:number)=>a+(wrap(b-a+pi,tau)-pi)*f

export function lane(leg:Leg,u:number){
  const {origin:a,dx,dz}=leg
  const offset=a.bend*Math.sin(u*pi)
  return {x:a.x+leg.span*dx*u-dz*offset,z:a.z+leg.span*dz*u+dx*offset}
}

// A uniform service headway keeps the berths exclusive. The number of
// vehicles is chosen from the computed timetable, without random spawning.
export class KinfLine{
  readonly stops:Gate[]
  readonly legs:Leg[]=[]
  readonly period:number
  readonly count:number
  readonly interval:number
  constructor(terrain:Relief){
    this.stops=services.map(s=>({...s,y:terrain.at(s.x,s.z)+s.h+deckRise}))
    let clock=0
    for(const [i,a] of this.stops.entries()){
      const b=this.stops[(i+1)%this.stops.length]
      const span=Math.hypot(b.x-a.x,b.z-a.z)
      const dx=(b.x-a.x)/span,dz=(b.z-a.z)/span
      const bend=Math.atan2(a.bend*pi,span),angle=Math.atan2(dz,dx)
      const margin=Math.max(Math.abs(a.y+32-a.cruise),Math.abs(b.y+32-a.cruise))
      const run=Math.max(24,span/52+12,margin*.282)
      const acceleration=Math.min(12,run*.37)
      this.legs.push({origin:a,target:b,start:clock,run,span,acceleration,dx,dz,departure:angle+bend,arrival:angle-bend})
      clock+=halt+lift*2+run
    }
    this.period=clock
    this.count=Math.floor(clock/52)
    this.interval=clock/this.count
  }
  visits(stop:number,time:number){
    const phase=wrap(time-this.legs[stop].start,this.interval)
    return {docked:phase<halt,departing:phase>=halt&&phase<halt+lift,arriving:phase>this.interval-lift,
      next:this.interval-phase,leaves:phase<halt?halt-phase:this.interval+halt-phase,
      door:clamp(Math.min(phase-1,halt-1-phase),0,1)}
  }
  sample(index:number,time:number):Flight{
    const t=wrap(index*this.interval+time,this.period)
    let i=0
    while(i<this.legs.length-1&&t>=this.legs[i+1].start)i++
    const leg=this.legs[i],a=leg.origin,b=leg.target,local=t-leg.start
    const {run,acceleration:ramp,dx,dz,span}=leg
    const air=local-halt-lift
    if(air<0||air>=run){
      const outbound=air<0,station=outbound?a:b
      const e=outbound?(lift+air)/lift:1-(air-run)/lift
      const t=smooth(0,1,e)
      const heading=angleMix(station.angle,outbound?leg.departure:leg.arrival,smooth(.113,.986,e))
      const thrust=outbound?.12+.88*smooth(halt-3,halt+1.6,local):.12+.88*smooth(0,.49,e)
      return {x:station.x,y:station.y+32*t,z:station.z,heading,bank:0,pitch:0,thrust,
        speed:clamp(e,0,1)*(1-clamp(e,0,1))*192/lift,onDeck:e<=0,station:station.index,remaining:outbound?Math.max(0,halt-local):lift*e}
    }
    // Integrate ramp / cruise / braking explicitly so the derivative
    // matches at the joins. Accelerate vertically ahead of translation.
    const norm=run-ramp
    const u=air<ramp?air*air/(2*ramp*norm):air>norm?1-(run-air)**2/(2*ramp*norm):(air-ramp*.5)/norm
    const pace=Math.min(air/ramp,(run-air)/ramp,1)
    const {x,z}=lane(leg,u)
    const climb=smooth(0,.47,air/run),descend=smooth(.53,1,air/run)
    const y=(a.y+32)*(1-climb)+a.cruise*(climb-descend)+(b.y+32)*descend
    const deriv=a.bend*pi*Math.cos(pi*u),speed=pace*Math.hypot(span,deriv)/norm
    const heading=Math.atan2(dz,dx)+Math.atan2(deriv,span)
    const curvature=-span*a.bend*pi*pi*Math.sin(pi*u)/Math.pow(span*span+deriv*deriv,1.5)
    const bank=clamp(Math.atan2(speed*speed*curvature,9.8),-.26,.26)
    const pitch=.032*(climb-descend)*Math.sin(tau*air/run)-.051*Math.sin(tau*air/run)
    return {x,y,z,heading,bank,pitch,thrust:1-pace*.584,speed,onDeck:false,station:b.index,remaining:run-air+lift}
  }
}

