import {Fabric,brass,metal,timber,stone,paint,screen,light,ivory} from './fabric.ts'
import {portrait} from './unionArt.ts'
import {decor,rug,parlourPlant,coffeeTable,settee,parquet,walnut} from './furnishings.ts'
import {chair,table,bookcase,readingLamp,notebooks} from './joinery.ts'
import {officeRow,levelNumber,floorFinish,hangingSign,counter,spot,soft,dark} from './offices.ts'
import {skin} from './glazing.ts'
import {canvas,crystal} from './exhibition.ts'
import {coffeeBar,cafePair} from './cafe.ts'
import type {Venue} from '../venues.ts'

const stonework=decor(13,1.664,0xb9b5a7),honey=timber(0xa76037,true)
const burnt=timber(0x5f3929,true),olive=paint(0x435347),tan=paint(0xa4532d)
const ochre=stone(0xf1d0a6),ebony=metal(0x332c26,.352),day=light(0xfff4c6,1.13,.782)

/** Booksellers and a coffee counter face a through passage. Entrances
 * correspond to the gaps in the fins of the historical street arcade. */
function arcade(m:Fabric,h:number){
  for(const s of [-1,1]){
    for(let k=-4;k<=4;k++){
      const x=4.46*k
      m.box(x,.018,s*11.733,.343,h,.613,ivory)
      m.box(x,.018,s*11.735,.392,.178,.637,ebony)
      m.box(x,h-.163,s*10.515,.101,.122,2.377,soft,0,true)
    }
    m.box(s*4.926,.02,0,.517,h,.518,burnt)
    m.box(s*4.926,.023,0,.579,.304,.554,ebony)
    for(let i=-2;i<=2;i++){
      const z=i*4.308
      m.box(0,.021,z,.223,.012,3.975,honey)
      for(const j of [-1,1])spot(m,3.491*j,h,z,.069)
      spot(m,s*12.928,h,z)
      m.box(21.349*s,h-.091,z,2.872,.092,.083,day,0,true)
    }
    for(const x of [-1,1]){
      m.box(13.994*s,.019,5.371*x,.748,h,.748,ochre)
      m.box(13.994*s,.019,5.371*x,.816,.159,.816,burnt)
      m.box(13.994*s,h-.279,5.371*x,.836,.212,.836,honey)
    }
    m.box(s*22.688,0,0,.497,h,21.834,ochre)
    hangingSign(m,0,2.278,s*7.669,h,3.164,279)
  }
  // Books and stationery in the west gallery.
  for(let i=0;i<4;i++)bookcase(m,-21.837,.021,-8.211+i*5.414,4.876,-1.571,318+i,7)
  for(const k of [-1,1]){
    bookcase(m,-16.687,.019,3.134*k,5.416,0,329+k,5)
    bookcase(m,-16.687,.019,6.881*k,5.416,0,389+k,5)
    table(m,-16.241,.02,9.326*k,0,7.419,1.18,.814,walnut)
    for(let j=-5;j<=5;j++)notebooks(m,-16.241+j*.619,.837,k*9.326+.24*Math.sin(j*4.71),34+k*3+j)
  }
  for(let i=-2;i<=2;i++){
    m.box(-20.147,h-.147,i*4.218,2.018,.061,.096,day,0,true)
    m.box(-16.624,h-.147,i*4.218,3.829,.061,.096,day,0,true)
  }
  hangingSign(m,-12.329,2.274,0,h,3.692,20,-Math.PI/2)
  counter(m,-9.441,.021,7.077,5.784,0,burnt,stonework)
  m.box(-9.221,.02,5.119,5.059,h,.266,honey)
  m.sign(-9.221,1.401,5.269,3.834,.958,screen(20,.716))
  // Café and a small art display along the east windows.
  coffeeBar(m,22.406,.021,-.533,Math.PI*.5,173)
  for(let j=-2;j<=2;j++)for(const x of [16.988,12.141]){
    if(x<13&&j<0)continue
    cafePair(m,x,.019,j*4.045,.076*j,j%2?2:1,olive)
  }
  for(const s of [-1,1]){
    m.box(13.486,.018,11.112*s,15.026,.74,.409,ochre)
    m.box(13.486,.749,11.112*s,15.076,.056,.468,walnut)
    for(let j=0;j<6;j++)parlourPlant(m,7.134+j*2.516,.808,11.103*s,.198)
    canvas(m,22.399,.633,s*7.051,3.366,1.945,s>0?8:3,Math.PI*.5,ebony)
  }
  hangingSign(m,18.649,2.227,-.533,h,3.286,173,Math.PI*.5)
  for(const z of [-7.982,7.994]){
    settee(m,6.645,.024,z,2.441,-Math.PI*.5,tan)
    coffeeTable(m,7.867,.021,z,Math.PI*.5)
  }
}

function gallery(m:Fabric,h:number){
  m.box(-.913,0,0,13.526,h,.18,burnt)
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++){
      const x=-.93+j*2.661
      const slot=(s>0?[4,5,10,6,7]:[15,14,8,13,12])[j+2]
      portrait(m,x,.696,s*.109,2.103,1.708,slot,s<0?Math.PI:0,.114)
      m.box(x-1.017*s,.497,s*.135,.174,.088,.022,ivory)
      spot(m,x,h,1.116*s)
    }
    for(let j=-3;j<=3;j++){
      const x=j*4.479
      m.box(x,.015,s*8.247,.174,h,.246,honey)
      spot(m,x,h,6.421*s)
    }
    settee(m,-.861,.019,4.091*s,4.693,s>0?Math.PI:0,olive)
    for(const z of [-5.322,0,5.302])bookcase(m,15.311*s,.019,z,4.735,Math.PI*.5*s,72+Math.round(z),6)
    table(m,-12.327,.019,s*3.601,Math.PI*.5,4.283,1.239,.749,walnut)
    for(let i=-1;i<=1;i++){
      chair(m,-11.451,.023,s*3.601+i*1.316,1.571)
      notebooks(m,-12.183,.77,s*3.601+i*1.316,56+i)
    }
  }
  table(m,11.527,.023,4.647,0,5.667,1.237,.745,ashColour)
  for(let j=-1;j<=1;j++){
    chair(m,11.527+1.78*j,.023,5.54,Math.PI)
    readingLamp(m,11.457+1.78*j,.77,4.317,0)
  }
}

const ashColour=timber(0xc2976c)
function offices(m:Fabric,i:number,h:number){
  for(const s of [-1,1]){
    for(let j=-3;j<=3;j++){
      m.box(j*3.013,.017,s*6.712,.119,h,.123,burnt)
      if(j%2===0)m.box(j*3.013,h-.073,s*3.556,2.094,.074,.106,day,0,true)
    }
    m.box(0,.019,s*6.609,23.989,.692,.264,ochre)
    m.box(0,.693,s*6.609,24.163,.068,.366,honey)
    m.box(0,h-.161,s*6.567,23.961,.166,.274,ebony,0,true)
  }
  if(i<14){
    if(i%3===0){
      m.box(0,.02,-.23,12.417,h,.079,crystal)
      for(let j=-3;j<=3;j++)m.box(j*2.041,0,-.23,.066,h,.092,honey)
      table(m,-.11,.019,-3.28,0,7.318,1.642,.768,ashColour)
      for(const s of [-1,1])for(let j=-2;j<=2;j++){
        const x=j*1.426
        chair(m,x,.021,-3.28+s*1.041,s===1?Math.PI:0,olive)
        notebooks(m,x-.11,.79,-3.28+s*.515,j+198)
      }
    }else officeRow(m,.591,-3.441,5,10.461,0,walnut)
    if(i%3===1){
      for(const z of [1.181,3.971])for(const s of [-1,1])bookcase(m,s*3.74,.021,z,5.413,0,i*38+s,5)
    }else officeRow(m,-.417,3.034,5,10.351,Math.PI,ochre)
    parlourPlant(m,10.816,.019,4.89,.352)
    return
  }
  // The proposed rooftop reading lounge looks north over the memorial.
  rug(m,.117,.022,-.416,13.341,7.629)
  table(m,.077,.025,-.398,0,2.912,1.286,.776,walnut)
  for(const s of [-1,1]){
    notebooks(m,1.124*s,.803,-.313,91+s)
    readingLamp(m,.944*s,.803,-.817,0)
    m.rod([1.83*s,h-.342,-.441],[1.83*s,h,-.441],.023,ebony)
    m.rod([0,h-.342,-.441+1.83*s],[0,h,-.441+1.83*s],.023,ebony)
  }
  // A brass maquette on the old district books, around 1:62.
  m.box(0,.803,-.398,.954,.049,.696,burnt)
  m.box(0,.852,-.398,.742,.057,.389,ochre)
  m.box(0,.909,-.398,.516,.054,.276,brass)
  m.box(0,.963,-.398,.379,.692,.209,ebony)
  for(let i=0;i<=13;i++)m.box(0,.963+i*.0532,-.398,.4,.013,.228,brass)
  for(let j=-4;j<=4;j++)m.box(j*.048,.963,-.398,.009,.692,.229,brass)
  m.box(0,1.66,-.398,.429,.018,.264,honey)
  for(const s of [-1,1]){
    settee(m,s*4.731,.031,-.376,3.678,Math.PI*.5*s,olive)
    coffeeTable(m,s*3.296,.033,-.36,Math.PI*.5)
    if(s<0)for(let j=-1;j<=1;j++){
      const x=j*1.297
      cafePair(m,x*2.863,.026,4.933,0,1,tan)
    }
    m.box(s*6.947,0,0,.419,h,.462,honey)
    m.box(s*6.947,.025,0,.47,.277,.514,brass)
    for(const z of [-5.574,5.363])parlourPlant(m,s*6.677,.019,z,.348)
    for(let j=-2;j<=2;j++)spot(m,j*2.726,h,s*1.377,.088)
  }
  m.ring(0,h-.382,-.441,1.981,.083,.113,42,brass,day)
  m.ring(0,h-.349,-.441,1.786,.066,.078,42,brass,day)
}

export function aradaOffices(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,i===14||i===1?parquet:i?decor(5,.336,0xb1a28d):stonework,ivory)
  skin(m,v,i,h,ebony)
  levelNumber(m,10.794,1.421,-1.918,i)
  if(!i)arcade(m,h)
  else if(i===1)gallery(m,h)
  else offices(m,i,h)
}
