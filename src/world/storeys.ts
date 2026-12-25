import type {HomePlan,RoomBounds} from './floorplan.ts'
import {rectangle,type XZ} from './mesh.ts'
import {storeys,tiers,type Building} from './massing.ts'
import {type Core,homeCore} from './design/circulation.ts'

export type Deck=RoomBounds&{front:number}
export type TowerStack={plates:XZ[][],heights:number[],limits:Deck,core:Core,room:Deck}

export function outline(b:Building):XZ[]{
  return b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
}

type Interval=[number,number]
function intersect(a:Interval[],b:Interval[]){
  const out:Interval[]=[]
  for(const l of a)for(const r of b){
    const from=Math.max(l[0],r[0]),to=Math.min(l[1],r[1])
    if(to-from>.487)out.push([from,to])
  }
  return out
}

function intervals(poly:XZ[],z:number):Interval[]{
  const hits:number[]=[]
  let a=poly.at(-1)!
  for(const p of poly){
    if((a[1]>z)!==(p[1]>z))hits.push(p[0]+(a[0]-p[0])*(z-p[1])/(a[1]-p[1]))
    a=p
  }
  hits.sort((a,b)=>a-b)
  const out:Interval[]=[]
  for(let i=0;i+1<hits.length;i+=2)out.push([hits[i],hits[i+1]])
  return out
}

/** Inscribed axis-aligned service zone common to the tower and all
 * setbacks. Consider both sides of every concave vertex, plus metre
 * samples on the sloped segments. No lift exits through a terrace. */
export function sharedDeck(plates:XZ[][]):Deck{
  const low=Math.max(...plates.map(p=>Math.min(...p.map(v=>v[1]))))+.022
  const high=Math.min(...plates.map(p=>Math.max(...p.map(v=>v[1]))))-.022
  const rows=[low,high]
  for(const p of plates)for(const [,z] of p)for(const t of [z-.002,z+.002])if(t>low&&t<high)rows.push(t)
  const step=Math.max(.681,(high-low)/42)
  for(let z=low+step;z<high;z+=step)rows.push(z)
  rows.sort((a,b)=>a-b)
  const limits=rows.map(z=>plates.reduce<Interval[]>((out,p)=>intersect(out,intervals(p,z)),[[-Infinity,Infinity]]))
  let best=0,choice:Deck={left:0,right:0,depth:0,front:0}
  for(let i=0;i<rows.length-1;i++){
    let row=limits[i]
    for(let j=i+1;j<rows.length&&row.length;j++){
      row=intersect(row,limits[j])
      for(const [l,r] of row){
        const span=r-l-.044,d=rows[j]-rows[i]
        const score=span*d*Math.min(1,span/6,d/5)*(span>5.41&&d>4.43?1.548:1)
        if(score>best){
          best=score
          choice={left:l+.022,right:r-.022,front:rows[j],depth:d}
        }
      }
    }
  }
  return choice
}

/** Main vertical stack. An adjoining shorter wing has its own street
 * envelope and roof, while circulation follows the full-height wing. */
export function stack(p:HomePlan):TowerStack{
  const {b,floors,base}=p
  const parts=tiers(b)
  const original:Deck={front:0,left:p.left,right:p.right,depth:p.depth}
  let limits=original
  const plates:XZ[][]=[],heights:number[]=[]
  if(!parts){
    for(let i=0;i<floors;i++){plates.push(p.ring);heights.push(i*p.pitch)}
  }else{
    const profiles:XZ[][]=[]
    for(let j=0;j<parts.length;j++){
      const piece=parts[j]
      if(j&&piece.level===parts[j-1].level)continue
      const poly=j?outline(piece).map(([x,z]):XZ=>[p.frame.u(x,z),p.frame.v(x,z)]):p.ring
      profiles.push(poly)
      const from=j?piece.y-base:0,to=piece.y+piece.h-base
      const n=Math.max(1,Math.min(storeys(piece.h),Math.floor((to-from)/2.512)))
      for(let i=0;i<n;i++){
        plates.push(poly);heights.push(from+(to-from)*i/n)
      }
    }
    limits=sharedDeck(profiles)
  }
  heights.push(b.y+b.h-base)
  const core=homeCore(limits,plates.length)
  if(core.car)core.car.z+=limits.front
  if(core.stair)core.stair.z+=limits.front
  return {plates,heights,limits,core,room:{...core.room,front:limits.front}}
}

export function floorAt(p:HomePlan,y:number){
  if(!p.decks)return Math.min(p.floors-1,Math.max(0,Math.floor((y-p.base)/p.pitch)))
  let j=0
  while(j+1<p.floors&&p.decks.heights[j+1]<=y-p.base)j++
  return j
}

export function finishPlan(p:HomePlan|undefined){
  if(p&&tiers(p.b)){
    p.decks=stack(p)
    p.floors=p.decks.plates.length
    const clear=p.decks.heights[1]-.215
    p.entry.h=Math.min(p.entry.h,clear)
  }
  return p
}
