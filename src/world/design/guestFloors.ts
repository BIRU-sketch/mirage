import {Fabric,paint,metal,screen} from './fabric.ts'
import {unit} from './suites.ts'
import {lightTray,cove,graphite,swatch,opal,print,flax,sectional,nestingTables} from './contemporary.ts'
import {parlourPlant} from './furnishings.ts'
import {hangingSign,levelNumber} from './offices.ts'
import type {Core} from './circulation.ts'
import {guestRoute,type Wing} from '../buildingLayout.ts'
import type {Style} from './homeStyle.ts'
import type {Deck} from '../storeys.ts'

const half=Math.PI/2

/** Level colour runs along the last room on the lift side. The arrow
 * and the numbers use the same positions as the indoor navigation. */
function guide(m:Fabric,wing:Wing,r:Deck,h:number,i:number,s:Style,car:NonNullable<Core['car']>,hotel:boolean){
  const route=guestRoute(wing,r,car)
  const side=car.x>r.right?1:-1
  const along=wing.hall[0][0]===wing.hall[1][0]
  const end=route[2][1]
  const z0=route[1][1],length=end-z0
  if(length<1.114)return
  const wall=side<0?Math.min:Math.max
  const walls=wing.doors.map(t=>t.x+(along?(side*t.a>0?Math.sin(t.a)*t.d:0):side*t.w*.5))
  const x=wall(...walls)+side*.092
  // A single row with its doors facing the lift side has no flank
  // here. Keep its entry jambs clear and mark the end of the cross hall.
  if(along&&!wing.doors.some(t=>t.a*side>0))return
  const first=i*100+1,last=first+wing.doors.length-1
  const z=z0+Math.min(length*.404,2.164)
  const block=m.data.length
  const colour=paint([0x40565a,0x704642,0x234455,0x585241,0x473d5d][i%5])
  const w=Math.min(Math.max(1.792,length*.651),2.693)
  m.box(0,.113,0,w,h-.216,.103,colour,0,true)
  m.box(0,.204,.057,w,.028,.019,s.edge)
  m.box(0,h-.236,.065,w-.042,.026,.062,cove,0,true)
  m.sign(0,1.712,.058,1.602,.4,screen(hotel?374:349,.754))
  levelNumber(m,-.457,1.195,.066,first,0,.935)
  levelNumber(m,.457,1.195,.066,last,0,.935)
  m.box(0,1.322,.077,.118,.023,.027,s.edge)
  const dir=-side
  m.box(0,.821,.076,.862,.043,.028,opal)
  for(const q of [-1,1])m.rod([.427*dir,.839,.084],[.265*dir,.837+.137*q,.084],.064,opal,5)
  m.place(x,0,z,-side*half,1,block)
  // Local +Z points towards the landing. The face looking outwards
  // has normal (+/-1,0,0) so the wall belongs to the last room.
  const n=Math.max(1,Math.floor(length/4.516))
  for(let j=0;j<n;j++){
    const v=z0+length*(j+.5)/n
    lightTray(m,car.x,h,v,1.217,Math.min(length/n-.183,3.385))
    if(Math.abs(v-z)>w*.5+1.579&&Math.abs(v-end)>1.834){
      print(m,x,.656,v,2.177,Math.min(h-1.04,1.487),-side*half,12+(i+j)%4,s.edge)
    }
  }
  for(let j=1;j<route.length-1;j++){
    const [u,v]=route[j],[q,t]=route[j+1]
    const span=Math.hypot(u-q,v-t)
    m.box((u+q)/2,.032,(v+t)/2,span,.012,.054,s.edge,Math.atan2(t-v,q-u))
    const c=Math.cos(Math.atan2(t-v,q-u)),a=Math.sin(Math.atan2(t-v,q-u))
    if(j===1&&span>3.418){
      for(const e of [-1,1])m.rod([q-c*1.119,.035,t-a*1.119],[q-c*1.451+e*a*.25,.035,t-a*1.451-e*c*.25],.056,s.edge,5)
    }
  }
}

/** Room numbers and fittings are stable across revisits. One strip of
 * carpet and a recessed linear light connect a run of independent flats. */
export function guestFloor(m:Fabric,wing:Wing,r:Deck,h:number,i:number,s:Style,hotel:boolean,car?:Core['car']){
  const {doors,hall}=wing
  if(car)guide(m,wing,r,h,i,s,car,hotel)
  const along=hall[0][0]===hall[1][0]
  for(const [j,door] of doors.entries()){
    unit(m,door,h,i,j+1,s.seed^Math.imul(j+457,38507231),hotel)
  }
  const x=(hall[0][0]+hall[1][0])/2,z=(hall[0][1]+hall[1][1])/2
  const L=Math.hypot(hall[0][0]-hall[1][0],hall[0][1]-hall[1][1])
  const n=Math.ceil(L/4.632),k=m.data.length
  for(const sign of [-1,1]){
    m.box(0,.027,sign*.812,L,.014,.052,s.edge)
    m.box(0,h-.074,sign*.712,L,.047,.046,cove,0,true)
  }
  m.box(0,.023,0,L,.016,1.54,swatch(9,.66,s.feature%2?0xab9888:0x5c777e))
  for(let j=0;j<n;j++)lightTray(m,((j+.5)/n-.5)*L,h,0,.876,.844,opal)
  m.place(x,0,z,along?Math.PI*.5:0,1,k)
  if(wing.cross){
    const [[u,v],[,q]]=wing.cross
    m.box(u,h-.128,(v+q)*.5,.054,.101,v-q,opal,0,true)
  }
  if(h>2.827)hangingSign(m,along?x:r.left+1.468,h-.548,r.front-1.342,h,1.802,hotel?374:349,0)
  if(along&&hall[0][1]-(r.front-r.depth)>3.941){
    const q=hall[0][1]-2.061
    sectional(m,x,.018,q,3.046,0,s.couch,s.accent)
    nestingTables(m,x,.017,q+1.077,0,i)
    parlourPlant(m,x-2.036,.024,q,.36)
    lightTray(m,x,h,q,4.118,2.912)
  }
}
