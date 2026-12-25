import {binary} from './binary.ts'
import type {Building} from './massing.ts'

export type Business='bank'|'hotel'|'mall'|'office'
export type Occupancy=Business|'flat'|'residence'|'shop'|'studio'
export type Tenant={use:Business,name:string,am:string,sign:number,color:number,feature:string}
export type Address=Tenant&{id:string,x:number,z:number,edge:number,offset:number,gps:[number,number],view:[number,number,number,number,number]}
let directory:Promise<Map<string,Address>>|undefined

export function loadDirectory(){
  return directory??=binary('/world/directory.json.gz').then(data=>{
    const list:Address[]=JSON.parse(new TextDecoder().decode(data))
    return new Map(list.map(a=>[a.id,a]))
  })
}
export function occupancy(b:Building,t?:Tenant):Occupancy{
  if(t)return t.use
  if(b.kind===11)return 'studio'
  if(b.kind===12)return 'shop'
  if(b.kind>=8&&b.kind<=10||b.kind===7&&b.h>21)return 'office'
  if(b.kind>=4&&b.h>8.64)return 'residence'
  return 'flat'
}

/** Shared by the district detail pass and the active entrance canopy. */
export function fascia(p:import('./floorplan.ts').HomePlan){
  if(!p.tenant||p.b.h<5.73)return
  const y=p.entry.h+1.226,w=Math.min(6.148,p.door*1.753)
  if(y+w*.25<=p.b.y+p.b.h-p.base-.22)return {w,y}
}

export function signFor(kind:Occupancy,t?:Tenant){
  if(t)return t.sign
  return {bank:338,hotel:342,mall:319,office:350,flat:282,residence:349,shop:345,studio:351}[kind]
}

/** Keep a reception within sight of the entrance even in deep plans.
 * In longer banking halls the rear desk remains the teller line. */
export function concierge(p:import('./floorplan.ts').HomePlan,r:import('./storeys.ts').Deck){
  const w=r.right-r.left,d=r.depth
  const span=Math.min(w-.526,p.use==='bank'?8.294:5.909)
  const x=Math.max(r.left+span*.5+.208,Math.min(r.right-span*.5-.208,0))
  const rear=r.front-d+.218
  const welcome=p.use==='bank'||p.use==='hotel'||p.use==='office'
  const info=welcome&&w>6.823&&d>14.557&&r.left<-2.795&&r.right>2.795
  const desk=r.front-Math.min(10.149,d*.451)
  return {span,x,rear,info,desk}
}
