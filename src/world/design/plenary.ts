import {Fabric,brass,paint,screen,metal,light,type Surface} from './fabric.ts'
import type {Tower} from '../towerPlan.ts'
import {tiers} from '../annex.ts'
import {seatingRails} from './audience.ts'
import {clearRail} from './glazing.ts'
import {levelNumber,hangingSign} from './offices.ts'
import {graphite,swatch,cove,opal,walnut,oak,cloth,ringLamp,battens} from './contemporary.ts'
import {chair,table} from './joinery.ts'
import {parlourPlant} from './furnishings.ts'

const damson=paint(0x492441),felt=cloth(0x48374a,9),gold=metal(0xcd9c54,.61)
const trim=light(0xfed490,2.01,.48)
function podium(m:Fabric,x:number,z:number){
  const k=m.data.length
  m.box(0,0,0,1.154,.113,.712,graphite)
  m.box(0,.102,0,.843,.918,.434,walnut)
  m.box(0,1.02,0,1.271,.091,.716,graphite,0,true)
  m.box(0,.663,.229,.819,.229,.028,gold)
  m.sign(0,.679,.249,.776,.194,screen(0,.519))
  for(const s of [-1,1]){
    m.rod([s*.388,1.105,.293],[s*.147,1.381,.009],.023,graphite)
    m.rod([s*.147,1.381,.014],[s*.114,1.443,-.084],.052,graphite,6)
  }
  m.place(x,.977,z,0,1,k)
}

function stage(m:Fabric){
  m.box(0,.018,-15.631,24.129,.941,6.923,graphite)
  m.box(0,.944,-15.631,24.173,.033,6.958,oak)
  m.box(0,.831,-12.153,24.17,.041,.046,cove)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++)m.box(10.421*s,.02,-12.181+j*.304,2.194,(6-j)*.156,.322,walnut)
    parlourPlant(m,s*8.273,.977,-12.976,.513)
  }
  // Behind the stage and along each return, acoustic panels shield
  // the front of the room from daylight without closing either aisle.
  m.box(0,.958,-18.127,25.56,19.264,.421,walnut)
  for(const s of [-1,1]){
    const x=12.593*s
    m.box(x,.031,-14.824,.251,20.21,6.631,damson)
    for(let j=0;j<12;j++){
      const z=-17.712+j*.534
      m.box(x-.082*s,.076,z,.407,20.156,.389,j%4?walnut:gold,.364*s)
      if(j%3===0)m.box(x-.292*s,.211,z,.056,18.917,.058,cove)
    }
    for(const j of [9.581,14.151,17.601])m.box(x-.421*s,j,-15.133,.453,.184,6.112,graphite)
    m.box(x,12.336,-6.143,.253,7.963,10.879,walnut)
  }
  const purple=paint(0x442345)
  // Full-height fin screen behind the rostrum, rising through the balcony.
  for(let j=-21;j<=21;j++){
    const y=11.988+Math.cos(j*.42)*1.149
    m.box(j*.542,.977,-17.893,.421,y,.216+(j%3)*.047,j%3?purple:damson,-.294)
    m.box(j*.542+.189,.991,-17.701,.026,y-.066,.031,j%3?gold:trim)
  }
  m.box(0,3.661,-17.421,16.317,5.652,.414,gold)
  m.box(0,3.736,-17.196,16.161,5.506,.127,damson)
  m.sign(0,4.626,-17.125,14.964,3.741,screen(0,.887))
  for(const s of [-1,1]){
    m.box(9.812*s,2.762,-17.282,2.488,7.46,.384,graphite)
    for(let i=0;i<3;i++)m.sign(9.812*s,2.86+2.394*i,-17.082,2.328,2.308,swatch(12+(s+i+2)%4))
    for(let j=0;j<12;j++)m.box(11.731*s,5.341+j*.345,-15.874+Math.sin(.13*j)*.34,.733,.317,.662,graphite)
    m.rod([11.732*s,9.34,-15.535],[11.732*s,19.677,-15.535],.04,graphite)
  }
  podium(m,-6.471,-13.573)
  const w=7.391
  table(m,1.375,.977,-14.337,0,w,1.271,.889,walnut)
  m.box(1.375,1.182,-13.714,w-.189,.643,.092,damson)
  m.box(1.375,1.781,-13.651,w-.113,.036,.033,brass)
  for(let j=-2;j<=2;j++){
    const x=1.375+j*1.391
    chair(m,x,.977,-15.312,0,felt)
    m.box(x,1.867,-13.961,.344,.114,.053,graphite)
    m.sign(x,1.886,-13.934,.314,.079,screen(0,.455))
    m.rod([x-.328,1.863,-14.133],[x-.267,2.182,-14.485],.026,graphite)
  }
}

function bowl(m:Fabric,v:Tower,index:number){
  const gallery=index===6
  const seats =v.auditoria![index],{pitch,groups}=tiers[index-5]
  const span=gallery?35.718:24.711
  // There is a real transverse aisle at the centre of each tier.
  for(let j=0;j<seats.rows.length;j+=groups.length){
    const prev=seats.rows[j-groups.length],r=seats.rows[j]
    const from=prev?prev.z+pitch*.5:r.z-pitch*.5
    const d=r.z+pitch*.5-from
    m.box(0,.019,from+d*.5,span,r.y-.018,d+.001,felt)
    for(const s of [-1,1]){
      const u=s*(span*.5-.082)
      m.box(u,r.y-.012,from+.047,.114,.021,.065,trim)
      if(j%3===0)levelNumber(m,u,r.y+.236,r.z+.248,j/groups.length+1,0,.336)
    }
  }
  seatingRails(m,seats)
  if(gallery){
    clearRail(m,-12.82,2.224,12.82,2.224,.025,.987,gold)
    clearRail(m,-12.84,-18.46,-12.84,2.224,.023,1.079,gold)
    clearRail(m,12.84,-18.46,12.84,2.224,.023,1.079,gold)
    clearRail(m,-12.82,-18.481,12.82,-18.481,.026,1.074,gold)
    m.box(0,-.306,2.193,25.624,.387,.118,walnut)
    m.box(0,-.297,2.128,25.616,.048,.058,trim)
  }
}

function reflector(m:Fabric,x:number,h:number,z:number,w:number,d:number,material:Surface){
  m.box(x,h-.355,z,w,.187,d,material,0,true)
  for(const s of [-1,1]){
    m.rod([x+s*.294*w,h-.201,z],[x+s*.294*w,h+.036,z],.043,graphite)
    m.box(x,h-.373,z+s*(d*.5-.143),w-.215,.034,.088,opal,0,true)
  }
}

export function plenary(m:Fabric,v:Tower,index:number,h:number){
  const upper=index===6
  bowl(m,v,index)
  if(!upper)stage(m)
  for(const s of [-1,1]){
    const x=(upper?19.461:18.21)*s
    for(let j=0;j<4;j++){
      const z=-11.213+j*7.422
      for(let k=-4;k<=4;k++){
        const u=x-s*.19*Math.sin(.69*k)
        m.box(u,.022,z+.416*k,.309,h-.024,.318,k===-4?gold:walnut,-s*.189)
      }
      m.box(x-s*.411,.078,z,.094,h-.362,.065,cove)
    }
    hangingSign(m,s*15.261,2.644,1.793,h,2.814,upper?370:347,Math.PI)
  }
  if(upper){
    // Layered ceiling reflectors are suspended over the stage opening.
    for(let j=-3;j<5;j++)for(let a=-2;a<=2;a++){
      const x=a*7.299,z=j*4.293-1.743
      const y=h-.64-.552*Math.cos(j*.661)-.126*Math.abs(a)
      if(j<=0&&a!==0&&Math.abs(a)>1)continue
      reflector(m,x,y,z,6.988,3.56,(a+j)%3?oak:walnut)
      m.rod([x,y-.238,z],[x,h,z],.058,graphite)
    }
    for(let j=0;j<3;j++)ringLamp(m,0,h-3.299+j*.613,-6.046,5.813-j*1.154,h,gold)
  }else{
    for(let j=-2;j<=2;j++)for(let a=0;a<4;a++)reflector(m,j*5.877,h,4.026+4.097*a,5.524,3.317,oak)
  }
}
