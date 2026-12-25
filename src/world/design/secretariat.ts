import {Fabric,timber,ivory,stone,silver,paint,brass,screen,metal,light,TAU} from './fabric.ts'
import {exhibitionWing,reliefMap} from './registry.ts'
import {canvas,crystal} from './exhibition.ts'
import {table,chair,bookcase,notebooks,readingLamp} from './joinery.ts'
import {spot,levelNumber,floorFinish,soft,counter,officeRow,dark,bronze,hangingSign} from './offices.ts'
import {decor,parlourPlant,settee,walnut,coffeeTable} from './furnishings.ts'
import {colonnade} from '../commission.ts'
import {floorPlate,type Venue} from '../venues.ts'
import {carve} from './openings.ts'

const marble=decor(13,2.19),eucalyptus=decor(14,2.537,0x879592)
const linen=paint(0x5a8889),ocean=paint(0x245066)
const chalk=stone(0xebe9df),post=timber(0x986944,true),rim=metal(0xb08751,.52)
const lightbar=light(0xfff0db,1.62,.75)
const pi=Math.PI
/** Visitor reception and a feature wall inset with the commission's
 * colours. The stone returns at the sides of the desk carry the inlay. */
function reception(m:Fabric,h:number){
  for(let j=-2;j<=2;j++){
    const x=j*4.667
    m.box(x,.012,-7.154,.485,h,.487,marble)
    m.box(x,.015,-7.154,.547,.186,.552,bronze)
    m.box(x,h-.236,-7.154,.524,.243,.531,ivory)
    m.box(x,h-.184,-7.154,.533,.039,.543,soft)
    for(const s of [-1,1])m.box(x+s*.239,.227,-7.154,.053,h-.427,.107,brass)
  }
  m.box(0,0,-4.397,9.022,h,.591,marble)
  m.box(0,.138,-4.069,8.936,h-.256,.112,eucalyptus)
  m.box(0,.17,-3.981,3.344,h-.392,.163,ocean)
  for(const side of [-1,1]){
    m.box(side*3.358,.089,-3.969,2.109,h-.232,.114,walnut)
    for(let j=0;j<=12;j++)m.box(side*(2.371+.162*j),.117,-3.826,.056,h-.314,.151,rim)
    m.box(side*1.703,.201,-3.944,.057,h-.43,.161,brass)
  }
  reliefMap(m,0,1.895,-3.873,.471,true)
  m.sign(0,.436,-3.871,2.61,.612,screen(189,.616))
  counter(m,0,.022,-1.748,8.953,0,marble,eucalyptus)
  m.sign(0,.177,-1.265,2.874,.706,screen(199,.213))
  for(let i=-4;i<=4;i++){
    m.box(i*.953,h-.235,-2.816,.407,.226,3.166,walnut)
    m.box(i*.953,h-.251,-2.816,.091,.024,2.913,lightbar,0,true)
  }
  for(const s of [-1,1]){
    parlourPlant(m,s*4.273,.023,-.627,.349)
    m.box(s*3.133,.019,5.961,.016,.012,11.39,bronze)
    m.box(s*3.219,.019,5.961,.037,.012,11.39,eucalyptus)
    m.box(s*6.381,.018,7.298,.541,h,.541,marble)
    m.box(s*6.381,.023,7.298,.601,.241,.601,eucalyptus)
    m.box(s*6.381,h-.328,7.298,.653,.231,.653,brass)
    m.box(s*6.381,h-.132,7.298,.629,.059,.629,soft)
    for(let j=0;j<2;j++){
      settee(m,s*9.668,.023,7.226+j*3.297,2.236,j?pi:0,linen)
    }
    coffeeTable(m,s*9.722,.024,8.894,s*.065)
    for(let j=0;j<2;j++)m.box(s*(3.13+3.541*j),h-.054,4.842,.148,.055,8.312,lightbar,0,true)
  }
  for(let j=0;j<3;j++)m.ring(0,.022,5.343,2.098-j*.124,.028,.009,48,j===1?brass:eucalyptus)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    m.box(1.625*Math.sin(a),.019,5.343-1.625*Math.cos(a),.098,.012,.379,i%2?eucalyptus:bronze,a+.251)
    spot(m,1.773*Math.sin(a),h,5.343-1.773*Math.cos(a))
  }
  m.box(-12.582,0,-.151,.216,h,24.586,marble)
  for(let j=0;j<4;j++)canvas(m,-12.458,.694,-9.071+j*5.48,2.872,1.822,[15,4,5,6][j],-pi/2,rim)
  hangingSign(m,12.423,2.247,1.991,h,2.136,192,pi/2)
}

function archive(m:Fabric){
  for(let j=-2;j<=2;j++)for(const k of [-1,1]){
    bookcase(m,6.184*j,0,k*6.22,4.271,k===1?pi:0,17+j+6*k,6)
    if(k===1){
      table(m,6.23*j,.018,3.592,0,3.91,1.087,.788,walnut)
      for(const s of [-1,1]){
        chair(m,6.23*j+s*.873,.018,4.536,pi)
        readingLamp(m,6.23*j+s*1.374,.813,3.341,0)
        notebooks(m,6.23*j+s*.852,.813,3.672,17+j)
      }
    }
  }
}
function boardroom(m:Fabric,h:number,side:number){
  const start=m.data.length
  m.box(0,0,-7.936,18.51,h,.269,eucalyptus)
  m.box(0,.178,-7.769,10.61,h-.343,.174,walnut)
  m.sign(0,1.246,-7.668,4.931,1.196,screen(197,.324))
  for(let j=-1;j<=1;j++){
    table(m,j*3.762,.019,-3.647,0,3.77,1.738,.779,walnut)
    m.box(j*3.762,h-.317,-3.637,3.06,.113,.262,rim,0,true)
    m.box(j*3.762,h-.331,-3.637,2.909,.029,.234,soft,0,true)
    for(const k of [-1,1])m.box(j*3.762+k*1.276,h-.286,-3.637,.028,.29,.03,rim)
  }
  for(const k of [-1,1]){
    for(let j=-4;j<=4;j++){
      const u=j*1.184
      chair(m,u,.019,k*1.306-3.647,k>0?pi:0,linen)
      m.box(u,.805,k*.474-3.647,.567,.025,.417,dark)
      if((j-k)%3===0)notebooks(m,u,.819,k*.461-3.647,842+j)
    }
    m.box(9.216*k,0,-3.752,.179,h,8.431,post)
    canvas(m,k*9.121,.684,-3.974,3.244,2.312,k<0?11:9,k*pi/2)
    m.box(5.276*k,0,.442,7.815,.501,.155,walnut)
    m.box(5.276*k,.492,.442,7.815,h-.484,.03,crystal)
    for(let i=-2;i<=2;i++)m.box(k*(5.277+1.931*i),0,.443,.063,h,.094,silver)
  }
  m.place(8.84*side,0,0,0,1,start)
}
function wing(m:Fabric,i:number,h:number,s:number){
  const start=m.data.length
  // The office wings splay outwards. A continuous central aisle goes
  // through the whole building, even on the shared reading floor.
  for(const sign of [-1,1]){
    const z=sign*9.075
    m.box(0,0,z,43.418,.692,.194,ivory)
    m.box(0,.686,z,43.501,.077,.237,post)
    for(let j=-8;j<=8;j++){
      const x=j*2.648
      m.box(x,.714,z,.106,h-.695,.221,silver)
      if(j%3===0)m.box(x,0,z-.341*sign,.397,h,.466,marble)
      if(j<8){
        if(i===0&&sign<0)m.box(x+1.323,.724,z,2.671,h-.7,.209,ivory)
        else m.box(x+1.323,.724,z,2.602,h-.718,.018,crystal)
      }
    }
    m.box(0,h-.248,z,43.446,.261,.421,ivory,0,true)
  }
  m.box(s*21.523,0,.016,.212,h,18.566,marble)
  for(let j=-1;j<=1;j++)canvas(m,s*21.414,.765,j*5.588,3.814,1.921,4+(i+j+8)%8,s*pi/2,rim)
  for(let j=-3;j<=3;j++){
    for(const k of [-1,1])m.box(j*5.89,h-.065,k*5.009,.174,.066,6.758,lightbar,0,true)
    spot(m,j*5.89,h,-.304)
  }
  // Fine joints in the acoustic panels and dark linear diffusers.
  for(let j=-7;j<=7;j++){
    const x=j*3.014
    m.box(x,h-.025,.014,.022,.028,17.801,silver,0,true)
    if(j%3===0)for(let t=0;t<3;t++)m.box(x+.193+t*.071,h-.052,-.331,.034,.037,2.723,dark,0,true)
  }
  if(!i)exhibitionWing(m)
  else if(i===1&&s===1)archive(m)
  else{
    const featured=i===8||i===3||i===1
    if(featured)boardroom(m,h,s)
    for(const j of [-1,0,1])for(const k of [-1,1]){
      const x=j*13.02
      if(k===-1&&featured&&s*j>=0)continue
      if(k===1&&s*j===-1){
        settee(m,x-2.619,.022,5.093,3.164,-pi/2,linen)
        settee(m,x+2.619,.022,5.093,3.164,pi/2,ocean)
        coffeeTable(m,x,.025,5.093,.022)
        parlourPlant(m,x-2.411,.023,7.539,.361)
      }else officeRow(m,x,4.894*k,4,9.43,0,i%2===0?ivory:walnut)
    }
  }
  m.place(34.741*s,0,1.927,.044*s,1,start)
}

function core(m:Fabric,v:Venue,i:number,h:number){
  const start=m.indices.length
  for(const k of [-1,1]){
    const z=k===1?12.512:-12.339
    m.box(0,0,z,25.631,h,.136,marble)
    for(let j=-2;j<=2;j++){
      const x=j*4.492
      m.box(x,0,z-k*.141,.376,h,.376,post)
      if(j<2){
        m.box(x+2.248,.572,z-.103*k,4.137,h-.792,.168,ivory)
        m.sign(x+2.248,.629,z-.192*k,4.092,h-.927,decor(9),k>0?pi:0)
      }
    }
    for(const side of [-1,1]){
      m.box(side*12.645,0,k>0?11.364:-10.195,.152,h,k>0?2.423:4.508,marble)
    }
  }
  for(const gate of v.entries){
    if(Math.abs((gate.y??0)-v.levels[i])>.04)continue
    carve(m,{x:gate.x,y:.036,z:gate.z,w:gate.w,d:gate.d+.591,h:gate.h-.048,a:0},start)
  }
  levelNumber(m,9.778,1.697,-3.957,i)
  if(!i)return
  for(let j=-2;j<=2;j++)for(const k of [-1,1]){
    const x=j*4.467,z=k*7.721
    if(k<0&&j===2)continue
    spot(m,x,h,z,.111)
  }
  for(let j=-1;j<=1;j++)spot(m,2.699*j,h,.047,.142)
  if(i===1)hangingSign(m,colonnade.exitX,2.715,11.738,h,2.851,194)
  if(i!==1){
    m.box(0,.026,7.272,6.21,.781,3.912,walnut)
    m.box(0,.784,7.272,6.281,.062,4.015,marble)
    reliefMap(m,0,.851,7.032,.748)
    hangingSign(m,0,2.783,7.077,h,2.336,198)
  }
  for(const side of [-1,1]){
    if(i===1)hangingSign(m,10.966*side,2.619,2.671,h,2.296,side>0?195:197,pi/2)
    settee(m,side*7.148,.024,10.768,3.213,pi,ocean)
    parlourPlant(m,side*9.713,.023,10.533,.374)
  }
  m.box(0,0,-8.293,10.341,h,.247,eucalyptus)
  for(let j=-1;j<=1;j++){
    canvas(m,j*3.166,.778,-8.147,2.617,1.993,[15,6,13,8,11,10,5,4][(i+j+1)%8],0,brass)
    spot(m,j*3.166,h,-7.046)
  }
}

export function secretariatInterior(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,i===0?marble:decor(5,1.11,0xc4c8c8),chalk)
  m.walls(floorPlate(v,i),-.079,.118,dark)
  core(m,v,i,h)
  if(!i)reception(m,h)
  else wing(m,i,h,-1)
  wing(m,i,h,1)
}
