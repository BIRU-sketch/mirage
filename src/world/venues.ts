import type {Crossing} from './spans.ts'
import {towers} from './verticalPlan.ts'
import {financialTowers} from './financialPlan.ts'
import type {TowerProfile} from './towerPlan.ts'
import {stGeorge} from './sanctuaries.ts'
import {aradaTower} from './piassa.ts'
import {panAfrican,daybreak} from './victory.ts'
import {civicHall,civicWing,cityTheatre} from './municipal.ts'
import {officeTower,atriumHall,mandelaHall,meetingWing,archiveHouse} from './unionCampus.ts'
import {planetarium,scienceMuseum} from './observatory.ts'
import {jubileeMuseum} from './centenary.ts'
import {eca,ecaRing,offices,marbleY,colonnade} from './commission.ts'
import {hall,level as hallLevel} from './africaHall.ts'
import {observers,plenary,delegates} from './delegations.ts'
import {arrivalY,deck,terminalFrame,terminalSeats} from './terminalPlan.ts'
import {beherawi,theatreRows,type Auditorium} from './auditorium.ts'
import {inside,type Relief} from './geo.ts'
import {rectangle,type XZ} from './mesh.ts'
import {SiteFrame} from './siteFrame.ts'
import {liftSpec,type Lift} from './design/circulation.ts'
import {rounded} from './design/fabric.ts'

export type Landing={x:number,z:number,w:number,d:number,a?:number,panorama?:boolean,h?:number}
export type Entry={x:number,z:number,w:number,h:number,d:number,a?:number,y?:number,shared?:boolean}
export type Venue={
  key:string,site:string,title:string,frame:SiteFrame,perimeter:XZ[],footprint?:Record<number,XZ[]>,
  crossings?:Crossing[],
  link?:{ring:XZ[],base:number,top:number},
  base:number,levels:number[],ceiling:number,radius:number,
  entries:Entry[],voids?:Entry[],seating?:Auditorium,auditoria?:Record<number,Auditorium>,car?:Landing,stair?:Landing,offset?:number,
  /** A continuous, personally authored hall can occupy multiple levels. */
  hall?:boolean,divider?:number,artwork?:string,projection?:string,window?:{x:number,y:number,z:number,w:number,h:number,cast:number},
  court?:{ring:XZ[],floors:number},vault?:{y:number,r:number},
  /** Opaque exterior skin with a clear view outwards from the inside.
   * Only door cuts can expose the interior from outside. */
  entryGlazing?:boolean,tower?:TowerProfile,
  /** All daylight openings are opaque except for the listed entry gates. */
  enclosed?:boolean,ground?:number,excavation?:[number,number],atrium?:{first:number,ring:XZ[]},
}
export function auditoriumAt(v:Venue,index:number){
  return v.auditoria?.[index]??(index===(v.seating?.floor??0)?v.seating:undefined)
}
export const publicSites:Venue[]=[]
export function register(v:Venue){publicSites.push(v);return v}
export const commercialBank=register({
  key:'headquarters',site:'CBE',title:'CBE Headquarters',
  frame:new SiteFrame(-630,-4042,18),perimeter:rounded(0,0,55.68,37.68,10,4),base:147.83,
  levels:Array.from({length:49},(_,i)=>i===0?0:6.767+(i-1)*3.926),
  ceiling:196.31,radius:36,
  entries:[
    {x:0,z:19.24,w:6.3,h:4.921,d:1.988},
    {x:0,z:-19.24,w:6.3,h:4.921,d:1.988,a:Math.PI},
    ...[-1,1].map(s=>({x:28.283*s,z:0,w:4.84,h:4.23,d:2.016,a:-s*Math.PI/2})),
  ],
  car:{x:11.49,z:-17.113,w:3.312,d:3.244,h:2.816,panorama:true},
  stair:{x:-11.686,z:-.764,w:2.152,d:9.26},
})
export const historyMuseum=register({
  key:'national-museum',site:'National Museum',title:'National Museum of Ethiopia',
  frame:new SiteFrame(204.16,-6417.03,-95.29),perimeter:rectangle(0,0,21.324,20.953,0),
  base:262.746,levels:[0,3.474,7.273,11.491],ceiling:15.472,radius:16,
  ground:1,excavation:[10.838,10.656],
  atrium:{first:2,ring:rectangle(0,-.31,7.081,7.419,0)},
  entries:[{x:0,y:3.474,z:10.758,w:3.418,h:3.141,d:1.621}],
  car:{x:8.983,z:-8.728,w:2.683,d:2.689,h:2.447},
  stair:{x:-7.593,z:-.793,w:1.955,d:6.732},
})
export const theatre=register({
  key:'beherawi',title:'Ethiopian National Theatre',site:'Ethiopian National Theatre',
  frame:beherawi,base:152.972,levels:[0,2.962,5.723,11.221],ceiling:18.314,radius:41,
  perimeter:rectangle(0,-.134,29.043,73.487,0),hall:true,
  entries:[-2.484,2.484].map(x=>({x,z:36.992,w:2.916,h:3.081,d:1.583})),
  voids:[{x:0,z:-.428,w:29.137,d:74.075,h:18.407,y:-.136}],
  car:{x:12.894,z:32.061,w:2.748,d:2.757,h:2.406,a:Math.PI/2},
  seating:theatreRows(),
})
export const oldStation=register({
  key:'legehar',site:'La Gare',title:'La Gare',
  frame:new SiteFrame(-746,-3258,7),base:157.889,radius:36,
  levels:[0,5.447],ceiling:13.291,hall:true,
  perimeter:[[-32.91,-4.769],[-24.37,-4.769],[-24.37,-6.468],[-7.916,-6.468],[-7.916,-7.347],
    [7.916,-7.347],[7.916,-6.468],[24.37,-6.468],[24.37,-4.769],[32.91,-4.769],[32.91,4.769],
    [24.37,4.769],[24.37,6.468],[7.916,6.468],[7.916,7.347],[-7.916,7.347],[-7.916,6.468],[-24.37,6.468],[-24.37,4.769],[-32.91,4.769]],
  entries:[
    {x:0,z:-7.63,w:3.326,h:3.721,d:1.481,a:Math.PI},
    {x:0,z:7.63,w:3.326,h:3.721,d:1.481},
    {x:14,z:6.814,w:2.744,h:3.361,d:1.397},
    {x:-18,z:6.814,w:2.744,h:3.361,d:1.397},
  ],
  voids:[
    {x:0,z:0,w:65.884,d:9.697,h:5.373},
    {x:0,z:0,w:48.823,d:13.002,h:9.356},
    {x:0,z:0,w:15.857,d:14.753,h:13.291},
  ],
  car:{x:20.937,z:-4.726,w:2.516,d:2.572,h:2.407},
  stair:{x:-13.74,z:.12,w:1.849,d:7.491},
})

export const international=register({
  key:'terminal-2',site:'Bole International',title:'Bole · Terminal 2',
  frame:terminalFrame,base:arrivalY,radius:116,
  levels:[0,deck],ceiling:22.32,excavation:[95.981,59.984],
  perimeter:rectangle(0,0,191.78,119.79,0),
  entries:[
    ...[-48,9.6,48,-9.6].map(x=>({x,y:deck,z:-60.34,w:4.821,h:3.473,d:3.837,a:Math.PI})),
    ...[-28.8,28.8].map(x=>({x,z:-60.091,w:5.621,h:2.651,d:1.538,a:Math.PI})),
  ],
  voids:[{x:0,y:-.231,z:0,w:191.872,d:119.894,h:22.63}],
  car:{x:16.981,z:-35.227,w:3.202,d:3.506,h:2.701,panorama:true},
  stair:{x:-16.981,z:-34.998,w:3.437,d:10.47},
  atrium:{first:1,ring:rectangle(0,14.214,15.36,14.958,0)},
  seating:terminalSeats(),
})
export const assembly=register({
  key:'assembly',site:'Africa Hall',title:'Africa Hall',frame:hall,base:hallLevel+.26,radius:38,hall:true,
  levels:[0,plenary,observers],divider:1,ceiling:16.959,artwork:'/art/highland-light.webp',
  window:{x:0,y:9.053,z:13.737,w:18.926,h:8.104,cast:5.83},
  perimeter:[[-19.91,-17.77],[-27.212,-17.77],[-27.212,-25.395],[26.267,-25.395],[26.267,-17.77],
    [19.91,-17.77],[19.91,15.948],[-19.91,15.948]],
  entries:[...[-1.087,1.087].map(x=>({x,z:14.568,w:1.803,h:2.986,d:2.077})),colonnade.hallGate],
  link:{ring:rectangle(colonnade.u,(colonnade.high+colonnade.low)*.5,6.119,colonnade.high-colonnade.low+.023,0),
    base:plenary-colonnade.rise-.243,top:plenary+3.223},
  voids:[
    {x:0,z:-1.873,w:40.122,d:32.231,h:14.431},
    {x:-.47,z:-21.49,w:53.852,d:8.071,h:13.056},
    {x:0,z:-1.339,w:21.617,d:24.518,h:17.112},
  ],
  car:{x:16.853,z:6.721,w:2.888,d:2.868,h:2.422},
  stair:{x:-16.482,z:4.163,w:2.435,d:8.857},
  seating:delegates(),
})

export const commission=register({
  key:'secretariat',site:'UNECA Secretariat',title:'UNECA Secretariat',frame:eca,base:marbleY,
  radius:59,levels:offices,ceiling:195.789-marbleY,
  perimeter:ecaRing(),footprint:{0:ecaRing(true)},
  entries:[{x:4.309,z:12.837,w:3.826,d:1.786,h:2.717},colonnade.exitGate],
  voids:[
    {x:0,z:.083,w:25.895,h:34.876,d:25.143},
    ...[-1,1].map(s=>({x:s*34.741,z:1.921,w:44.247,h:34.876,d:18.041,a:s*.044})),
  ],
  stair:{x:-8.684,z:.383,w:2.663,d:7.313},
  car:{x:8.572,z:-5.469,w:3.136,d:2.943,h:2.47},
})
export const estate=register(jubileeMuseum())
export const cinema=register(planetarium())
export const laboratory=register(scienceMuseum())
export const mandela=register(mandelaHall())
export const auCommission=register(officeTower())
export const auFoyer=register(atriumHall())
export const auWing=register(meetingWing())
export const auArchive=register(archiveHouse())
for(const site of financialTowers)register(site)
for(const site of towers)register(site)
export const giorgisHall=register(stGeorge())
export const arada=register(aradaTower())
export const panHall=register(panAfrican())
export const adwaDrum=register(daybreak())
export const townHall=register(civicHall())
export const smallTheatre=register(cityTheatre())
export const townLibrary=register(civicWing(-1))
export const cityStudio=register(civicWing(1))

/** A tower, set-back, or sloping plot can change outline above the lobby. */
export const floorPlate=(v:Venue,i:number)=>v.footprint?.[i]??v.perimeter

/** Subsurface geometry is cut only within an occupied foundation.
 * Outside that narrow footprint the normal relief remains the floor. */
const dig=publicSites.filter(s=>s.excavation)
export function belowGrade(x:number,z:number){
  for(const v of dig){
    if(Math.abs(x-v.frame.x)>v.radius||Math.abs(z-v.frame.z)>v.radius)continue
    const f=v.frame
    if(Math.abs(f.u(x,z))<v.excavation![0]&&Math.abs(f.v(x,z))<v.excavation![1])return v
  }
}
export function liftAt(v:Venue,local=false):Lift|undefined{
  if(!v.car||v.levels.length<2)return
  const {x,z,w,d,a=0,h=2.41,panorama}=v.car
  const f=local?new SiteFrame(0,0,0):v.frame
  const car=liftSpec(f,x,z,a,v.levels.map(k=>k+(local?0:v.base)),v.key,w,d,h)
  car.panorama=panorama
  car.ground=v.ground
  return car
}
export function landingOf(v:Venue,y:number){
  const h=y-v.base
  let level=0
  for(let i=1;i<v.levels.length&&v.levels[i]<=h;i++)level=i
  return level
}
export function interiorAt(x:number,y:number,z:number){
  for(const v of publicSites){
    if(Math.abs(x-v.frame.x)>v.radius||Math.abs(z-v.frame.z)>v.radius||y<v.base-.2||y>v.base+v.ceiling)continue
    const u=v.frame.u(x,z),w=v.frame.v(x,z)
    const index=landingOf(v,y)
    if(v.court&&index<v.court.floors&&inside(u,w,v.court.ring))continue
    if(v.vault&&y-v.base>v.vault.y){
      if(u*u+w*w+(y-v.base-v.vault.y)**2<v.vault.r**2)return v
      continue
    }
    if(inside(u,w,floorPlate(v,index)))return v
    if(v.crossings)for(const {gate,ring,rise} of v.crossings){
      const h=y-v.base-gate.y!
      if(h>Math.min(0,rise*.51)-.08&&h<=gate.h+Math.max(0,rise*.51)&&inside(u,w,ring))return v
    }
    if(v.link&&y>=v.link.base+v.base&&y<=v.link.top+v.base&&inside(u,w,v.link.ring))return v
  }
}
export function verifyGrades(ground:Relief){
  return publicSites.map(site=>{
    let floor=-Infinity
    for(const [u,v] of floorPlate(site,site.ground??0))floor=Math.max(floor,site.frame.ground(ground,u,v))
    return {key:site.key,base:site.base,pad:site.base-floor}
  })
}
