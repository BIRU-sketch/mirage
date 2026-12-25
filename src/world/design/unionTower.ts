import {Fabric,light,metal,timber,ivory,stone,paint,brass,screen} from './fabric.ts'
import {levelNumber,hangingSign,counter,floorFinish,officeRow,soft,spot,dark} from './offices.ts'
import {chair,table,notebooks,bookcase} from './joinery.ts'
import {crystal} from './exhibition.ts'
import {skin} from './glazing.ts'
import {parlourPlant,coffeeTable,settee,decor,walnut} from './furnishings.ts'
import {sun,portrait} from './unionArt.ts'
import {officeInner,officeOuter,centre,officeArc} from '../unionCampus.ts'
import {arc,radial} from './radial.ts'
import type {Venue} from '../venues.ts'

const contract=decor(5,.497,0xb2a99b),oak=timber(0x9f643e,true),oyster=stone(0xe8e0d0)
const blue=paint(0x263c57),slate=decor(14,1.99,0x6a726b),linen=paint(0x568073)
const chrome=metal(0xad9979,.547),marble=decor(13,1.538)
const strip=light(0xffecce,1.486,.824)

export function auOffice(m:Fabric,v:Venue,i:number){
  const top=i===v.levels.length-1,meeting=i%3===1
  const h=floorFinish(m,v,i,!i||top?marble:contract,oyster)
  skin(m,v,i,h)
  const k=m.data.length
  for(const s of [-1,1]){
    const r=s>0?officeOuter-.464:officeInner+.493
    for(let j=-11;j<=11;j++){
      const a=j*officeArc/12,[x,z]=radial(r,a)
      const broad=Math.abs(j)>=9
      m.box(x,.007,z,broad?1.582:.103,h+.303,broad?.417:.223,broad?oak:chrome,-a)
      if(j%4===0){
        const [u,w]=radial(r-1.166*s,a)
        spot(m,u,h,w,.077)
      }
    }
    arc(m,.024,.437,r,.329,-officeArc,officeArc,chrome,24,slate)
    arc(m,h-.349,.514,r,.423,-officeArc,officeArc,oak,24,oak,true)
    arc(m,h-.354,.029,r-.214*s,.069,-officeArc,officeArc,strip,24,strip,true)
    const a=officeArc*s
    for(let j=-3;j<=3;j++){
      if(i===0&&s===-1&&Math.abs(j)<1.32)continue
      const [x,z]=radial(centre+j*2.483,a)
      m.box(x-.418*s,.023,z,.779,h+.09,1.447,oak,-a)
    }
  }
  m.place(0,0,-centre,0,1,k)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    m.box(i*5.807,h-.107,j*5.353,3.517,.079,.109,strip,0,true)
    if(!(j===0&&i===-2))m.box(i*5.807,h-.082,j*5.353+.246,3.861,.094,.102,oak,0,true)
  }
  // Edge trim at the indoor lift. The standard car faces local +Z.
  levelNumber(m,12.552,1.491,-.321,i,0,1.086)
  if(!i){
    m.box(2.746,0,-4.423,10.321,h,.273,slate)
    for(let j=-7;j<=7;j++){
      if(Math.abs(j)<3)continue
      m.box(2.746+.648*j,.048,-4.208,.572,h-.049,.182,oak)
    }
    m.box(2.746,1.021,-4.232,3.272,4.577,.163,stone(0x334039))
    sun(m,2.746,3.468,-4.11,1.129)
    m.sign(2.746,1.443,-4.105,2.751,.689,screen(239))
    counter(m,2.693,.024,-1.623,7.795,0,marble,walnut)
    for(const sign of [-1,1]){
      parlourPlant(m,2.697+4.886*sign,.026,-2.159,.468)
      settee(m,3.195+3.817*sign,.022,5.688,3.135,sign*Math.PI*.5,linen)
    }
    coffeeTable(m,3.126,.023,5.659,-.728)
    hangingSign(m,-12.976,3.921,-1.451,h,3.088,239,Math.PI/2)
    m.box(-1.787,0,-7.493,8.521,h,.242,oak)
    for(let j=-1;j<=1;j++)portrait(m,-1.787+j*2.579,1.119,-7.342,2.219,2.241,j+9)
    return
  }
  if(top){
    m.box(-5.997,.025,-.111,.244,h,7.461,walnut)
    for(const i of [-1,0,1])portrait(m,-5.836,.726,i*2.327,2.027,2.162,9-i,-Math.PI/2)
    table(m,1.586,.022,-.316,0,8.281,2.171,.762,walnut)
    for(const s of [-1,1]){
      for(let j=-3;j<=3;j++){
        const x=1.589+j*1.143
        chair(m,x,.021,s*1.48-.316,s===1?Math.PI:0,blue)
        if((j+s)%3===0)notebooks(m,x,.791,s*.577-.316,j+s*11317)
        m.box(x,.791,s*.819-.316,.336,.016,.191,dark)
      }
      chair(m,1.589+s*4.515,.021,-.318,s*Math.PI*.5,linen)
      m.box(1.573,.791,s*.147-.316,6.756,.043,.134,brass)
      parlourPlant(m,13.714*s,.024,3.122,.461)
      settee(m,1.617,.021,7.364*s,4.127,s===1?Math.PI:0,linen)
      coffeeTable(m,1.682,.02,5.981*s,0)
      m.box(1.627,h-.866,s*.716,6.769,.133,.196,chrome,0,true)
      m.box(1.627,h-.879,s*.716,6.679,.023,.099,soft,0,true)
      for(const u of [-1,1])m.box(1.627+u*2.711,h-.765,s*.716,.023,.766,.027,dark)
    }
    return
  }
  officeRow(m,2.152,-6.974,5,9.588,0,meeting?ivory:walnut)
  for(const s of [-1,1]){
    m.box(-5.593,.021,s*2.312,.149,h,3.055,oak)
    portrait(m,-5.475,.831,s*2.315,1.733,1.751,8+((i+2*s+3)%4),-Math.PI*.5)
    m.box(.14,.011,s*3.297,10.513,h,.081,crystal)
    m.box(.14,.982,s*3.296,10.509,.042,.096,chrome)
    m.box(.14,h-.291,s*3.296,10.513,.291,.173,oak)
    parlourPlant(m,6.624*s,.022,7.562,.348)
  }
  if(meeting){
    table(m,.173,.023,0,0,5.982,1.719,.739,walnut)
    for(const s of [-1,1])for(let j=-2;j<=2;j++){
      chair(m,j*1.177,.026,1.202*s,s>0?Math.PI:0,blue)
      if(j%2===0)notebooks(m,j*1.177,.762,.53*s,i*j*191)
    }
  }else officeRow(m,0,0,4,8.627,0,i%2===1?ivory:walnut)
  if(i%2===0)officeRow(m,1.452,6.321,4,8.882,0)
  else{
    for(let j=0;j<3;j++)bookcase(m,-3.407+j*3.151,.025,7.813,3.018,0,i*52+j)
    settee(m,1.371,.027,4.551,3.788,0,blue)
  }
}
