import {random} from './movement.ts'
import {wrap} from './geo.ts'
import {positionAlong,type Network,type Route} from './network.ts'

// Handcarts run down the centre of a trading street. The two walking
// files on each side turn into the returning stream before each junction.
export type Aisle={route:Route,key:number,start:number,end:number}
type Shopper=(id:number,distance:number,lateral:number,sign:number,travel:number,attention:number,turn:number)=>void
const radius=1.83
const arc=radius*Math.PI

export function aisle(route:Route,key:number,net?:Network):Aisle{
  const reserve=(far:boolean)=>{
    const stop=Math.min(16,route.length*.39)
    for(let s=4.987;s<stop;s+=.389){
      const p=positionAlong(route,far?route.length-s:s)
      if(!net||net.space.distance(p.x,p.z,route,2)>2.714)return s
    }
    return stop
  }
  return {route,key,start:reserve(false),end:route.length-reserve(true)}
}

export function walkAisle({start,end,key}:Aisle,time:number,population:number,place:Shopper){
  const stroke=end-start,half=stroke+arc,length=half*2
  const count=Math.round(length*population/4.27)
  if(!count||stroke<2.26)return
  // Crowds cover a closed curve. The same identifier comes back past
  // a stall no matter how often the block streams out and back in.
  const seed=0x20000000+key*8192
  const pace=1.08+.28*random(seed+1357)
  const gap=length/count,travel=pace*time,offset=travel+length*random(seed+7165)
  const put=(id:number,t:number,r:number,wave:number,attention:number)=>{
    const dist=wrap(t,length),side=dist<half?1:-1
    const along=dist<half?dist:dist-half
    const angle=Math.max(0,(along-stroke)/radius)
    const x=angle?(side===1?end:start)+side*(r+wave)*Math.sin(angle):side===1?start+along:end-along
    const z=side*(r+wave)*(angle?Math.cos(angle):1)
    // Inner and outer companions have different stride lengths around
    // the corners. Integrate the excess arc, continuous across the seam.
    const marched=travel+(r-radius)*(Math.floor(t/half)*Math.PI+angle)
    place(id,x,z,side,marched,attention,angle)
  }
  for(let j=0;j<count;j++){
    const id=seed+4*j
    const t=offset+j*gap+(random(id+6389)-.5)*gap*.28
    const size=random(id+4167)
    const wave=.043*Math.sin(.72*time+random(id+8931)*6.28)
    const inner=1.474,outer=2.186
    if(size<.154){
      put(id,t,1.86+.59*(random(id+4775)-.5),wave*1.8,1)
      continue
    }
    if(size<.332){
      put(id,t,inner,wave,1)
      put(id+1,t-(1.08+.32*random(id+8383)),outer,wave,1)
      continue
    }
    const first=random(id+5713)>.5
    const a=first?inner:outer,b=first?outer:inner
    // Both partners look toward one another intermittently. A single
    // umbrella opens on the inside to keep the two canopies apart.
    put(id,t,a,wave,first?1.23:.77)
    const shift=.28*(random(id+7365)-.5)+.092*Math.cos(time*.887+id%31)
    put(id+1,t+shift,b,wave,first?.77:1.23)
    if(size>.647)put(id+2,t-1.192-.17*random(id+1747),a,wave,1)
  }
}
