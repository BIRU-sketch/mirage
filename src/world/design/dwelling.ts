import {Fabric,stone,metal,light,type XZ} from './fabric.ts'
import {carve} from './openings.ts'
import {coreStairs,liftSpec,liftWell,landingCutouts,slab,type Lift} from './circulation.ts'
import type {HomePlan} from '../floorplan.ts'
import {atrium,suites} from '../buildingLayout.ts'
import {receptionHall,upperGallery} from './hospitality.ts'
import {shopping} from './shopping.ts'
import {guestFloor} from './guestFloors.ts'
import {portal,frontage,coreWayfinding,premises} from './premises.ts'
import {stack,type Deck} from '../storeys.ts'
import {apartment} from '../apartment.ts'
import {apartmentShell,furnishApartment} from './apartment.ts'
import {homeSeed,homeStyle,type Style} from './homeStyle.ts'
import {chalk,graphite,cove,carrara,travertine,swatch} from './contemporary.ts'

import {entryConsole} from './homeDetails.ts'
import {surround} from './homeDoor.ts'
export {surround}

/** Detailed interiors are built for the current floor and its neighbours.
 * Walls, slabs, landings, treads and the shaft stay solid at all heights.
 * The same index is retained while the lift passes distant storeys. */
export function dwelling(p:HomePlan,id:string,focus=0){
  const m=new Fabric(),{base,floors,frame,entry,use}=p
  const {plates,heights,core,room}=p.decks??stack(p)
  const holes=landingCutouts(core)
  const volume=atrium(p,room,heights)
  const gallery=volume?[...holes,volume.ring]:holes
  const wing=use==='hotel'||use==='residence'?suites(room,use==='hotel'):undefined
  const thickness=.144
  const detail=Math.min(floors-1,Math.max(0,focus))
  // The two halves of an atrium share sight lines. One floor of suites
  // may already have ten full bathrooms, bedrooms and fitted kitchens.
  // Do not build that floor a second time above and below a solid slab.
  const paired=volume&&detail<=1
  const retail=use==='mall'
  const lo=paired?0:wing||retail?detail:Math.max(0,detail-1)
  const hi=paired?1:wing||retail?detail:Math.min(floors-1,detail+1)
  const full=floors<=3&&!wing&&!volume&&!retail
  for(let i=0;i<floors;i++){
    const ring=plates[i],y=heights[i],pitch=heights[i+1]-y
    const start=m.data.length
    const seed=homeSeed(p.b,i),style=homeStyle(seed),h=pitch-thickness
    const lobby=volume&&i<2?volume:undefined
    const near=full||i>=lo&&i<=hi
    const rooms=i>0&&!lobby?wing:undefined
    const flat=!lobby&&!rooms&&(use==='flat'||i>0&&(use==='residence'||use==='hotel'))
    const layout=apartment(room,seed,use==='hotel'||floors===2&&i===1&&p.b.kind<4)
    if(room.front)for(const r of layout.rooms)r.z+=room.front
    const windows=near&&flat?apartmentShell(m,ring,h,style,layout,!i?p.edge:-1):[]
    if(!flat&&(near||i===0||Math.abs(i-detail)===1))frontage(m,ring,h,style,!i,use==='studio')
    if(!i){
      carve(m,{x:0,y:-.018,z:0,a:0,w:p.door,h:entry.h,d:.263})
      if(flat){
        surround(m,p.door,entry.h-.018,style,Math.max(ring[p.edge][0],ring[(p.edge+1)%ring.length][0]))
        const end=Math.min(ring[p.edge][0],ring[(p.edge+1)%ring.length][0])
        if(!room.front)entryConsole(m,Math.max(room.left,end),p.door,h,layout.hall,style)
      }
      else portal(m,p,style)
      const step=base-p.grade
      if(!p.porch||step>Math.max(p.b.y+.036,p.grade+.138)-p.grade+.041){
        const count=Math.min(9,Math.max(1,Math.ceil(step/.188)))
        for(let j=0;j<count;j++){
          const z=.571+.289*j
          m.box(0,-step-.202,z/2,p.door+.43,step+.196-step*j/count,z,j?stone(0x988e82):stone(0xcfc2af))
        }
      }
    }
    const finish=flat?style.floor:i?swatch(9,1.264,0xb4b7b9):style.pick(73,2)?carrara:travertine
    slab(m,ring,i===1?gallery:i?holes:[],0,finish)
    slab(m,ring,i===floors-1?[]:!i?gallery:holes,h,chalk,true)
    if(near){
      if(retail)shopping(m,p,room,h,i,style,core,lobby)
      else if(lobby){
        if(i===0)receptionHall(m,lobby,room,h,style,p.tenant!.color)
        else upperGallery(m,lobby,room,h,style)
      }else if(rooms)guestFloor(m,rooms,room,h,i,style,use==='hotel',core.car)
      else if(flat)furnishApartment(m,h,style,layout,windows)
      else premises(m,p,room,h,i,style)
      if(core.stair||core.car)coreWayfinding(m,core,i,h,style)
    }
    if(i<floors-1&&core.stair)coreStairs(m,core.stair,0,pitch,i===floors-2)
    m.place(0,y,0,0,1,start)
  }
  m.shelter()
  m.place(frame.x,base,frame.z,frame.a)
  let lift:Lift|undefined
  if(core.car){
    const {x,z,w,d}=core.car
    const levels=heights.slice(0,-1).map(y=>base+y)
    const clear=Math.min(...levels.map((_,j)=>heights[j+1]-heights[j]))-.288
    lift=liftSpec(frame,x,z,0,levels,id,w,d,Math.min(2.336,clear))
    liftWell(m,lift)
  }
  const band:[number,number]=full?[base-.52,base+heights[floors]+.55]:
    [base+heights[lo]-.47,base+heights[hi+1]+.59]
  return {m,lift,core,band,first:full?0:paired?0:detail,last:full?floors-1:paired?1:detail}
}
