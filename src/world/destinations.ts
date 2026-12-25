import {atrium,usableRoom,mallLevel} from './buildingLayout.ts'
import type {HomePlan} from './floorplan.ts'
import type {Occupancy} from './business.ts'
import type {Venue} from './venues.ts'
import type {Lift} from './design/circulation.ts'

export const numberAt=(i:number)=>i<0?'B'+(-i):i?'L'+String(i).padStart(2,'0'):'G'
const malls=['Information & shops','Shops · Skybridge','Shopping gallery','Design stores','Dining','Cafés & dining','Fitness club','Cinema 1 – 3','Cinema 4 – 6']
const congress=['Reception & meeting rooms','Meeting rooms · Skybridge','Staff restaurant','Meeting suites','Boardroom','Auditorium · Stalls','Auditorium · Balcony']
const hq:Record<number,string>={0:'Banking hall',1:'Library & offices',11:'Technical services',24:'Technical services',37:'Technical services',46:'Executive office',47:'Coffee lounge',48:'Observation deck'}
const atStreet:Record<Occupancy,string>={bank:'Banking hall',hotel:'Hotel reception',mall:'Shops & information',shop:'Shop',studio:'Studio',office:'Reception',residence:'Entrance lobby',flat:'Home'}
const above:Record<Occupancy,string>={bank:'Bank offices',hotel:'Guest rooms',mall:'Shopping gallery',shop:'Shop',studio:'Studio',office:'Offices',residence:'Apartments',flat:'Home'}

export function addressLevel(p:HomePlan,i:number){
  if(i===0)return atStreet[p.use]
  if(p.use==='mall'){
    const kind=mallLevel(p,usableRoom(p),i)
    if(kind==='dining')return 'Food court & cafés'
    if(kind==='cinema')return 'Cinema · Screens 1 & 2'
    if(kind==='offices')return 'Offices'
    return 'Shopping gallery'
  }
  if(i===1&&(p.use==='hotel'||p.use==='bank')&&atrium(p,usableRoom(p),p.decks?.heights))return 'Mezzanine lounge'
  return above[p.use]
}
export function destination(spec:Lift,index:number,site?:Venue,plan?:HomePlan){
  const street=spec.ground??0
  if(index<street)return 'Lower level'
  if(spec.id==='headquarters')return hq[index]??'Bank offices'
  if(spec.id==='cbe-galleria')return malls[index]
  if(spec.id==='cbe-centre')return congress[index]
  if(plan)return addressLevel(plan,index)
  if(site?.tower){
    if(!index)return site.tower.use==='bank'?'Banking hall':'Reception'
    if(site.crossings?.some(c=>c.index===index))return 'Skybridge'
    if(index===spec.levels.length-1)return 'Sky lounge'
    if(site.tower.use==='hotel')return 'Guest rooms'
    if(site.tower.use==='apartment')return 'Residences'
    return index<site.tower.podium?'Meeting rooms & offices':'Offices'
  }
  if(!index)return 'Entrance'
  return 'Level '+(index-street)
}
