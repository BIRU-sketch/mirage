import {type Route,Way} from './network.ts'
import {type Point} from './geo.ts'

// Stable source of variation for transport, street furniture and residents.
export function random(key:number){
  let v=Math.imul(key^(key>>>16),0x45d9f3b)
  v=Math.imul(v^(v>>>16),0x45d9f3b)
  return ((v^(v>>>16))>>>0)/4294967296
}
export function routeFromPoints(positions:number[][],kind:Way):Route{
  const points=new Float32Array(positions.length*3)
  let length=0
  for(let i=0;i<positions.length;i++){
    const [x,z]=positions[i]
    if(i)length+=Math.hypot(x-positions[i-1][0],z-positions[i-1][1])
    points[i*3]=x;points[i*3+1]=z;points[i*3+2]=length
  }
  return {kind,flags:2,width:3,lanes:1,name:0,length,points}
}

export function distanceToEdge(x:number,z:number,points:Float32Array,i:number){
  const u=points[i]-x,v=points[i+1]-z
  const x1=points[i+3]-points[i],z1=points[i+4]-points[i+1]
  const along=Math.min(1,Math.max(0,-(u*x1+v*z1)/(x1*x1+z1*z1||1)))
  const dx=u+x1*along,dz=v+z1*along
  return dx*dx+dz*dz
}

export type ScheduledSection={index:number,sign:number,offset:number,route:Route}
export type Flow={
  length:number,speed:number,lanes:number,gap:number,vehicles:number,seed:number,
  loop:boolean,sections:ScheduledSection[],
}
export function schedule(roads:Route[],indices:number[],seed:number):Flow|undefined{
  let length=0,lanes=0,kind=0
  const sections:ScheduledSection[]=[]
  for(const id of indices){
    const route=roads[Math.abs(id)-1]
    sections.push({index:Math.abs(id)-1,sign:id<0?-1:1,offset:length,route})
    length+=route.length
    lanes+=Math.max(1,route.flags&2?route.lanes:Math.floor(route.lanes/2))*route.length
    kind+=route.kind*route.length
  }
  if(length<46)return
  const dominant=Math.round(kind/length),fast=dominant>=4
  const gap=dominant===2?195:dominant===3?63:dominant===4?44:57
  const vehicles=Math.floor(length/gap+random(seed*33+85))
  if(vehicles===0)return
  const speed=(.86+.29*random(seed*91))*(dominant===2?6.6:dominant===3?9.1:dominant===4?11.9:16.5)
  const first=sections[0],last=sections.at(-1)!
  const start=first.sign===1?0:first.route.points.length-3
  const end=last.sign===1?last.route.points.length-3:0
  const loop=first.route.points[start]===last.route.points[end]&&first.route.points[start+1]===last.route.points[end+1]
  return {length,speed,lanes:fast?Math.min(3,Math.round(lanes/length)):1,gap:length/vehicles,vehicles,seed,sections,loop}
}
