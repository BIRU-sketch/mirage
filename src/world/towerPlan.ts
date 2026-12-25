import {SiteFrame} from './siteFrame.ts'
import type {Entry,Landing,Venue} from './venues.ts'
import type {XZ} from './mesh.ts'

export type Use='bank'|'business'|'mall'|'conference'|'apartment'|'hotel'|'studio'
export type TowerProfile={
  use:Use,seed:number,sign:number,accent:number,metal:number,datum:number,
  /** First index above the main lobby block. */
  podium:number,project?:number,end?:XZ[],
}
export type Tower=Venue&{tower:TowerProfile,car:Landing,stair:Landing}
export const countUp=(start:number,end:number,count:number)=>
  Array.from({length:count},(_,i)=>start+(end-start)*i/count)
export const gate=(x:number,z:number,a=0,w=5.33,h=3.85,d=2.37):Entry=>({x,z,a,w,h,d})
export const halfPi=Math.PI/2

type Plan={
  key:string,site:string,title:string,frame:[number,number,number,number],
  /** Floor heights relative to the architecture's datum. Last is the roof. */
  decks:number[],outline:(i:number,y:number,next:number)=>XZ[],entries:Entry[],
  stair:Landing,car:Landing,identity:Omit<TowerProfile,'datum'>,artwork?:string,
}

/** Architecture, the permanent collision mesh, all streamed rooms and
 * the lift controller use the same world-space landings and plate edges.
 * Consecutive repeated plates retain the same outline instance. */
export function towerPlan(spec:Plan):Tower{
  const {key,site,title,entries,stair,car,decks,identity,artwork}=spec
  const [x,datum,z,a]=spec.frame
  const frame=new SiteFrame(x,z,a),start=decks[0],base=datum+start
  const levels=decks.slice(0,-1).map(y=>y-start)
  const ceiling=decks.at(-1)!-start
  const perimeter=spec.outline(0,start,decks[1])
  const footprint:Record<number,XZ[]>={}
  let radius=0
  for(let i=0;i<levels.length;i++){
    const plate=i?spec.outline(i,decks[i],decks[i+1]):perimeter
    if(plate!==perimeter)footprint[i]=plate
    for(const [x,z] of plate)radius=Math.max(radius,Math.hypot(x,z))
  }
  return {key,site,title,frame,base,levels,perimeter,footprint,ceiling,
    entries,stair,car,radius:radius+.21,entryGlazing:true,artwork,tower:{...identity,datum}}
}
export const shaft=(x:number,z:number,w=2.9,d=2.831):Landing=>({x,z,w,d,h:2.39})
export const stairway=(x:number,z:number,d=7.972,w=2.081):Landing=>({x,z,w,d})
