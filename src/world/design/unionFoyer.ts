import {Fabric,timber,paint,metal,stone,brass,light,ivory,screen,type Vec} from './fabric.ts'
import {arc,radial} from './radial.ts'
import {chamberGates,mandelaRise,lobbyFace,rotundaR} from '../unionCampus.ts'
import {floorFinish,counter,soft,dark,spot,hangingSign} from './offices.ts'
import {decor,coffeeTable,settee} from './furnishings.ts'
import {coffeeBar} from './cafe.ts'
import {carve} from './openings.ts'
import {skin} from './glazing.ts'
import {sun,portrait} from './unionArt.ts'
import {rosette} from './planting.ts'
import type {Venue} from '../venues.ts'

const veined=decor(13,2.941,0xe8e7df),onyx=decor(14,1.479,0x625e55)
const wood=timber(0x82472c),stoneWall=stone(0xe1dbc9),ash=timber(0xb78458,true)
const gold=metal(0xc6a375,.581),lamp=light(0xfff3cf,1.249,.947)
const hide=paint(0x824430),moss=paint(0x204239)

function palmLounge(m:Fabric,x:number,z:number,k:number){
  const h=4.055+.076*(k%4),r=.168
  m.cylinder(x,.014,z,1.233,.265,22,wood,onyx)
  m.ring(x,.273,z,1.209,.624,.188,24,ivory)
  m.ring(x,.478,z,.651,.096,.133,22,gold)
  m.ring(x,.185,z,1.237,.033,.037,22,lamp)
  m.rod([x,.388,z],[x,h,z],r*2,ash,8,.223)
  for(let i=0;i<17;i++){
    const y=.568+i*.188
    m.cylinder(x,y,z,r-.0021*i,.038,7,wood)
  }
  rosette(m,x,.481,z,.685,.497,13)
  for(let j=0;j<17;j++){
    const a=2.39996*j+.167*k
    const up=j<6?.271:j<11?.908:1.508,r=j<6?1.658:j<11?1.421:1.135
    const leaf=paint([0x2c4626,0x3c572b,0x526b32,0x1d3826,0x345438][j%5])
    const p=(q:number,w:number):Vec=>[x+r*q*Math.cos(a)-w*Math.sin(a),h+up*q+.408*Math.sin(3.2*q)-.593*q*q-Math.abs(w)*.357,z+r*q*Math.sin(a)+w*Math.cos(a)]
    for(let n=0;n<5;n++){
      const q=n/5,u=(n+1)/5
      for(const side of [-1,1]){
        const offset=side*(.175-.056*q)
        const b=p(q,0),c=p(u,0),tip=p(u+.073,offset)
        m.triangle(b,c,tip,leaf);m.triangle(b,tip,c,leaf)
      }
    }
  }
}

function threshold(m:Fabric,h:number){
  const y=mandelaRise+.019
  arc(m,.009,y-.009,30.82,2.174,-.473,.473,veined,46)
  for(let i=0;i<6;i++){
    const r=31.893+(5.5-i)*.364
    const ht=.019+(i+1)*mandelaRise/6
    arc(m,.009,ht-.009,r,.367,-.484,.484,ivory,46,veined)
    arc(m,ht-.039,.027,r+.185,.028,-.483,.483,i===0||i===5?soft:gold,46)
  }
  const k=m.indices.length
  arc(m,y,h-y,rotundaR+.077,.437,-Math.PI/2,Math.PI/2,wood,86)
  for(let j=-18;j<=18;j++){
    const a=j*Math.PI/36,[x,z]=radial(rotundaR+.332,a)
    m.box(x,.021,z,.034,h,.068,gold,-a)
  }
  // The approach is set just inside the marble portal. Extend the
  // wooden lining all the way down to the reveals on both ends.
  for(const s of [-1,1])arc(m,0,y+.01,rotundaR+.071,.423,.431*s,Math.PI*.5*s,wood,39)
  for(const g of chamberGates){
    const first=m.data.length
    for(const s of [-1,1]){
      m.box(s*1.986,0,.167,.415,h-y,.636,wood)
      m.box(s*1.884,0,.493,.055,h-y,.092,gold)
      m.box(s*2.288,.152,.279,.171,h-y-.259,.304,wood)
      m.box(s*1.756,.114,.458,.096,2.848,.117,brass)
    }
    m.box(0,3.166,.339,4.013,1.084,.323,wood)
    m.sign(0,3.324,.513,2.912,.729,screen(238,.86))
    m.place(g.x,y,g.z,g.a,1,first)
    carve(m,{...g,y:mandelaRise,a:g.a!},k)
  }
  m.box(0,y,30.629,10.134,h-y,.42,veined)
  for(let j=-1;j<=1;j++)m.box(j*3.339,y+.007,30.799,3.327,h-y-.009,.157,veined)
  for(const s of [-1,1]){
    m.box(5.123*s,y,30.507,.234,h-y,.674,gold)
    m.box(6.017*s,y,30.147,1.676,h-y,.606,wood,.302*-s)
    for(let i=0;i<5;i++)m.box(s*(5.336+i*.323),y+.027,30.671-.096*i,.017,h-y,.04,gold)
  }
  sun(m,0,3.165,30.894,.934,true)
  for(let i=-3;i<=3;i++)spot(m,1.433*i,h,31.615,.138)
}

export function auGallery(m:Fabric,v:Venue){
  const h=floorFinish(m,v,0,decor(13,1.176,0xaca8a5),stoneWall)
  skin(m,v,0,h)
  threshold(m,h)
  for(let j=-14;j<=11;j++){
    const x=4.652*j
    if(Math.abs(x)>6){
      m.box(x,0,lobbyFace-.157,.131,h,.279,dark)
      m.box(x,.012,lobbyFace-.309,.083,h,.047,gold)
    }
    m.box(x,h-.048,33.982,3.647,.047,.197,lamp,0,true)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<(sign===1?2:6);i++){
      const x=sign*(17.954+8.223*i)
      palmLounge(m,x,31.433,i)
    }
    for(let i=0;i<(sign>0?2:4);i++){
      const x=sign*(25.771+11.67*i)
      m.box(x,0,27.06,.733,h,.765,veined)
      m.box(x,.019,27.06,.843,.211,.864,onyx)
      m.box(x,h-.374,27.06,.869,.092,.889,lamp,0,true)
      for(let j=0;j<4;j++)spot(m,x+j*2.358*sign,h,28.775,.091)
    }
    for(let j=0;j<3;j++){
      const a=(.731+j*.312)*sign,[x,z]=radial(30.903,a)
      portrait(m,x,1.241,z,2.814,2.76,8+((j+(sign>0?1:0))%4),-a)
      const [u,w]=radial(32.318,a)
      spot(m,u,h,w,.118)
    }
  }
  const tower=v.entries[3]
  hangingSign(m,tower.x-1.434,3.463,tower.z+2.211,h,3.186,239,tower.a)
  hangingSign(m,-47.254,3.016,2.433,h,3.254,240)
  hangingSign(m,-37.946,3.168,23.26,h,3.137,240,-Math.PI/2)
  hangingSign(m,-17.198,3.377,33.052,h,2.271,238,-Math.PI/2)
  for(let j=0;j<4;j++){
    const x=-35.013-j*9.175
    for(let k=0;k<4;k++){
      const z=3.247+k*6.055
      m.box(x,h-.136,z,7.442,.11,.16,soft,0,true)
      m.box(x,h-.074,z+.232,8.836,.09,.17,wood,0,true)
    }
  }
  m.box(-60.859,0,5.14,15.051,h,.382,ash)
  for(let j=-17;j<=17;j++)m.box(-60.859+j*.427,.112,5.382,.048,h-.187,.115,wood)
  coffeeBar(m,-60.623,.022,5.537)
  for(let i=0;i<3;i++){
    const x=-35.295-i*9.57
    for(const sign of [-1,1])settee(m,x+sign*2.14,.021,11.338,3.154,Math.PI/2*sign,i%2?hide:moss)
    coffeeTable(m,x,.026,11.338,.048)
  }
  m.box(-38.532,0,18.93,10.391,h,.293,veined)
  m.sign(-38.532,2.079,19.111,3.719,.93,screen(237,.82))
  for(let i=-1;i<=1;i++)spot(m,-38.532+i*2.769,h,20.122,.123)
  counter(m,-38.532,.024,21.639,8.123,0,wood,onyx)
  for(let j=0;j<3;j++){
    const x=-51.024-6.102*j
    m.box(x,.023,22.593,3.742,3.138,.381,onyx)
    portrait(m,x,.321,22.802,2.553,2.567,13+j,0,.122)
    spot(m,x,h,24.341)
  }
}
