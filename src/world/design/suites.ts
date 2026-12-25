import {Fabric,rectangle,screen,paint,metal,stone,brass,type XZ} from './fabric.ts'
import {homeStyle} from './homeStyle.ts'
import {apartment} from '../apartment.ts'
import {apartmentShell,furnishApartment} from './apartment.ts'
import {washroom} from './kitchen.ts'
import {bedroom,lightZone,closet,workNook,globe} from './living.ts'
import {surround} from './homeDoor.ts'
import {carve} from './openings.ts'
import {levelNumber,spot,hangingSign} from './offices.ts'
import {cove,oak,opal,flax,print,graphite,lightTray,sectional,nestingTables,mat,battens,swatch} from './contemporary.ts'
import {suiteSites,type SuiteDoor} from '../suites.ts'
import type {Tower} from '../towerPlan.ts'
import {crystal} from './exhibition.ts'
import {cup} from './cafe.ts'
import {parlourPlant} from './furnishings.ts'
import type {Style} from './homeStyle.ts'

/** Hotel rooms turn the bed so guests can see the skyline. A glazed
 * rear wall and full-height curtain folds form a bay behind the desk.
 * The bathroom and luggage area are on opposite sides of the entrance. */
function sleep(m:Fabric,w:number,d:number,h:number,s:Style){
  const left=-w/2,right=w/2,side=s.side,low=-d
  const wall=side>0?left:right
  const bath=w>5.887&&d>5.637
  // Compact rooms without a bathroom still need a clear entry aisle.
  const b=bath?2.562:1.44
  const end=d-b
  const x=wall+side*.113,z=low+end*.5
  const span=Math.min(end-.231,4.646)
  const detour=Math.min(.59,Math.max(0,(end-span)*.5-.244))
  bedroom(m,x+side*(w*.5-.087),z+detour,span,w-.411,h,-side*Math.PI/2,s,false)
  m.box(0,.026,low,w,.091,.133,graphite)
  m.box(0,h-.238,low,w,.251,.143,s.timber)
  m.box(0,.099,low,w,h-.316,.028,crystal)
  for(const t of [-1,1]){
    m.box(w*.196*t,.081,low,.068,h-.149,.121,graphite)
    m.box((w/2-.068)*t,.023,low,.143,h,.14,s.timber)
    for(let j=0;j<14;j++){
      const u=(w*.5-.054-j*.073)*t,v=low+.221
      const a=j%2?.089:0,b=.089-a
      m.quad([u-.073*t,.043,v+a],[u-.073*t,h-.182,v+a],[u,h-.182,v+b],[u,.043,v+b],s.drape,-1/14,-1,(j+1)/14,1)
    }
  }
  m.box(0,h-.224,low+.131,w-.113,.036,.049,cove,0,true)
  if(bath){
    const bx=wall+side*1.258,sz=wall+side*2.397
    m.box(bx,.021,-b,2.417,h,.123,s.colour)
    m.box(sz,.017,-2.054,.098,h,.921,s.field)
    m.box(sz,.017,-.143,.098,h,.267,s.field)
    m.box(sz,2.29,-.917,.098,h-2.29,1.679,s.timber)
    m.box(sz,.022,-.912,.167,.033,1.315,s.top)
    washroom(m,bx,-1.318,2.164,b-.194,h,s)
    closet(m,-wall-side*.439,-1.387,1.97,h,side*Math.PI/2,s)
    if(w>=7.364){
      const a=-wall-side*1.712
      m.box(a,.022,-.321,1.565,.646,.561,s.timber)
      m.box(a,.669,-.321,1.588,.055,.579,s.top)
      cup(m,a,.726,-.295)
      m.box(a,.74,-.259,.273,.255,.154,graphite)
    }
  }
  if(w>7.614){
    const q=-wall-side*1.951
    mat(m,q,.052,z,2.886,2.473,s.rug)
    sectional(m,q,.059,z-.822,2.478,0,s.couch,s.accent)
    nestingTables(m,q,.063,z+.136,.118,s.rug)
  }
}

export function unit(m:Fabric,door:SuiteDoor,h:number,i:number,j:number,seed:number,hotel:boolean){
  const {x,z,a,w,d}=door
  const start=m.data.length,cut=m.indices.length,style=homeStyle(seed)
  const points=rectangle(0,-d*.5,w,d,0),wide=1.373,high=Math.min(2.418,h-.192)
  if(hotel){
    // Close the entry, sides and back of the bathroom. The glazing
    // facing the city is made below after cutting the door.
    for(const side of [-1,1])m.box(w*.5*side,0,-d*.5,.092,h,d,side===style.side?style.field:style.colour)
    m.box(0,0,0,w,h,.11,style.field)
  }
  const layout=apartment({left:-w*.5,right:w*.5,depth:d},seed)
  const openings=hotel?[]:apartmentShell(m,points,h,style,layout,2,true)
  carve(m,{x:0,y:-.01,z:0,a:0,w:wide,h:high,d:.323},cut)
  surround(m,wide,high,style,w*.5)
  levelNumber(m,-1.228,1.429,.071,i*100+j,0,1.189)
  m.box(-.902,1.011,.089,.095,.232,.049,graphite)
  m.box(-.902,1.187,.12,.057,.021,.021,opal)
  m.box(0,h-.164,.662,2.023,.137,.079,cove,0,true)
  m.cap(points,.041,style.floor)
  const mark=m.data.length
  if(hotel)sleep(m,w,d,h-.049,style)
  else furnishApartment(m,h-.049,style,layout,openings)
  m.place(0,.041,0,0,1,mark)
  m.place(x,0,z,a,1,start)
}

export function residential(m:Fabric,v:Tower,i:number,h:number){
  const rooms=suiteSites(v,i)
  const hotel=v.tower.use==='hotel'
  for(const [k,door] of rooms.entries()){
    unit(m,door,h,i,k+1,Math.imul(7683571*v.tower.seed+7581*i+k,582139),hotel)
  }
  for(const s of [-1,1]){
    m.box(6.177*s,h-.121,-2.574,.103,.115,10.863,opal,0,true)
    m.box(0,h-.13,-2.619+5.519*s,12.417,.125,.143,cove,0,true)
  }
  lightTray(m,-.563,h,-2.445,3.913,7.083)
  hangingSign(m,2.309,Math.min(2.587,h-.679),-.637,h,2.262,hotel?374:349,Math.PI)
}
