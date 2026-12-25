import {Fabric,metal,paint,brass,silver,screen,stone,rounded,light} from './fabric.ts'
import {floorFinish,levelNumber,hangingSign,deskKit,officeRow,counter,spot} from './offices.ts'
import {bookcase,chair,table,readingLamp,notebooks,curvedSofa} from './joinery.ts'
import {coffeeBar,cafePair,cup} from './cafe.ts'
import {parlourPlant} from './furnishings.ts'
import {crystal} from './exhibition.ts'
import {rest,meeting} from './towerStorey.ts'
import {oak,walnut,carrara,travertine,swatch,cloth,flax,graphite,print,opal,cove,battens,mat,lightTray,sectional,nestingTables,ringLamp} from './contemporary.ts'
import type {Venue} from '../venues.ts'

const plum=cloth(0x6d435b),brandy=cloth(0x815138),brushed=metal(0xb69062,.64)
const ivory=paint(0xf6f5ef)
function research(m:Fabric,h:number){
  hangingSign(m,0,2.351,-6.042,h,3.852,355,Math.PI)
  counter(m,0,.023,-3.435,6.486,Math.PI,walnut,carrara)
  battens(m,0,.022,-1.63,8.208,h,Math.PI,oak)
  m.sign(0,1.63,-1.757,3.536,.884,screen(355,.649),Math.PI)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const u=(5.091+j*6.977)*s
      for(const z of [7.823,10.221,12.619])bookcase(m,u,.025,z,5.089,0,117+j+Math.round(z),6)
      m.box(u,h-.135,9.822,.077,.153,8.449,opal,0,true)
    }
    for(let j=0;j<3;j++){
      const z=-7.157+j*4.643,x=s*20.921
      table(m,x,.019,z,0,6.042,1.631,.773,oak)
      m.box(x,.829,z,5.983,.276,.06,flax)
      m.box(x,h-.419,z,5.834,.052,.173,opal,0,true)
      for(const k of [-1,1]){
        m.rod([x+k*2.333,h,z],[x+k*2.333,h-.397,z],.025,brass)
        for(let p=0;p<3;p++){
          const a=x+(p-1)*1.936
          chair(m,a,.02,z+k*1.122,k<0?0:Math.PI,plum)
          if((p+j+s+k)%2===0)notebooks(m,a,.803,z+k*.404,p+j*471+13)
        }
      }
      readingLamp(m,x-1.327,.802,z+.167,0)
    }
    m.box(13.47*s,0,4.764,.321,h,.492,walnut)
    parlourPlant(m,13.48*s,.021,5.466,.329)
    officeRow(m,-s*5.86,-13.878,4,7.798,0,ivory)
    lightTray(m,-s*5.82,h,-13.898,7.61,3.546)
  }
  hangingSign(m,0,2.414,4.871,h,3.521,356)
  mat(m,0,.029,1.856,9.221,5.124,2)
  sectional(m,0,.037,-.71,4.094,0,flax,plum)
  nestingTables(m,-.143,.039,1.226,.109,0)
  // The tall shelves stop short of a pair of window-side reading nooks.
  for(const s of [-1,1]){
    curvedSofa(m,s*7.81,.026,16.481,Math.PI,1.483,plum)
    parlourPlant(m,15.368*s,.028,16.352,.42)
  }
}

function coffee(m:Fabric,h:number){
  const olive=cloth(0x434e44)
  m.box(0,.019,-5.138,10.813,h,.243,walnut)
  coffeeBar(m,0,.028,-4.962,0,346)
  for(const s of [-1,1]){
    battens(m,s*4.58,.031,-4.93,1.446,h,0,oak)
    parlourPlant(m,4.466*s,.028,-3.225,.402)
    for(let i=0;i<5;i++){
      const x=(i*3.982+2.311)*s
      cafePair(m,x,.027,14.632,(i%2?.164:-.136)*s,i%3>0?1:0,i%2?olive:brandy)
      ringLamp(m,x,h-.927,14.662,.354,h,brushed)
    }
    for(let i=-2;i<=2;i++){
      const z=4.723*i
      cafePair(m,s*23.267,.024,z,s*Math.PI/2,i%2?0:1,olive)
      spot(m,s*23.264,h,z,.125)
    }
    const x=13.343*s
    rest(m,{x,z:8.266,d:5.246,w:8.033},h,0x5c4741,2)
    for(const z of [-8.817,1.397]){
      const u=17.752*s
      m.cylinder(u,.019,z,.829,.56,18,travertine)
      m.ring(u,.485,z,.856,.104,.064,18,brass)
      parlourPlant(m,u,.581,z,.66)
      curvedSofa(m,u,.023,z,Math.PI*s*.5,1.612,brandy,7)
    }
    lightTray(m,s*5.377,h,5.437,6.27,5.766,opal)
    cafePair(m,5.319*s,.025,5.113,0,1,brandy)
    print(m,2.813*s,.699,-5.315,3.991,2.473,Math.PI,s>0?13:14,brushed)
    m.box(3.671*s,h-.104,-3.119,.093,.11,4.422,opal,0,true)
    cafePair(m,s*3.946,.024,-11.082,.172,1,olive)
    cafePair(m,s*3.946,.024,-14.077,-.154,1,olive)
  }
  hangingSign(m,0,2.483,-1.915,h,3.852,346)
  hangingSign(m,0,2.41,-6.891,h,3.973,297,Math.PI)
  ringLamp(m,0,h-.614,4.992,2.191,h,brushed)
}

function executive(m:Fabric,h:number){
  // Boardroom, office and separate, less formal conversation group.
  meeting(m,{x:-3.213,z:9.171,w:13.764,d:8.215},h,brandy,true)
  mat(m,13.141,.031,5.011,13.954,10.253,1)
  m.box(13.131,.027,.715,13.493,h,.176,walnut)
  for(const s of [-1,1]){
    print(m,13.133+s*3.213,.511,.838,3.661,2.636,0,s>0?14:12)
    chair(m,13.139+s*.912,.024,6.232,Math.PI,brandy)
    parlourPlant(m,13.133+s*5.777,.044,2.114,.381)
  }
  table(m,13.131,.052,4.229,0,4.829,1.499,.827,walnut)
  deskKit(m,12.106,.882,4.432,Math.PI,4)
  notebooks(m,14.556,.883,4.106,62113)
  chair(m,13.124,.041,3.092,0,graphite)
  lightTray(m,13.144,h,5.028,12.634,8.062,cove,oak)
  rest(m,{x:-19.414,z:-1.438,w:7.981,d:6.372},h,0x704653,3)
  rest(m,{x:1.735,z:-7.491,w:9.934,d:7.492},h,0x85534a,2)
  rest(m,{x:-17.348,z:10.229,w:9.153,d:6.12},h,0x766255,1)
  for(const s of [-1,1])bookcase(m,19.482*s,.024,-12.172,6.894,0,46,7)
  counter(m,17.24,.024,-7.344,6.341,Math.PI,walnut,carrara)
  hangingSign(m,17.24,2.446,-7.744,h,3.682,380,Math.PI)
}
function utilities(m:Fabric,h:number,index:number){
  const shade=metal(0x5a6672,.392)
  const colors=[0x7ca691,0xa39678,0x74a4ad]
  const pipe=metal(colors[(index-11)/13],.563)
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++){
      const x=s*20.614,z=5.379*j
      m.box(x,.029,z,4.211,2.466,3.713,shade)
      for(let k=0;k<13;k++)m.box(x-2.104*s,.619+.107*k,z,.087,.045,3.356,graphite)
      m.box(x-2.172*s,2.189,z,.069,.065,.325,opal)
      m.box(x,2.461,z,1.278,h-2.461,.674,pipe)
      m.rod([x,h-.572,z],[s*15.878,h-.572,z],.215,silver,6)
    }
    m.rod([s*15.878,h-.572,-14.282],[s*15.878,h-.572,14.282],.346,pipe,8)
    m.box(9.438*s,.017,1.371,.087,h,21.349,crystal)
    m.box(9.438*s,1.167,1.371,.096,.114,21.349,graphite)
    m.box(6.334*s,h-.154,0,.297,.136,24.856,opal,0,true)
    for(let j=-2;j<=2;j++)m.box(6.299*s,.083,j*5.501,.107,h,.109,brushed)
  }
  rest(m,{x:.21,z:7.477,w:8.464,d:7.327},h,colors[(index-11)/13],index)
  officeRow(m,0,-8.345,5,9.241,0,ivory)
  hangingSign(m,0,2.525,-5.417,h,3.782,383)
}
export function headquartersWing(m:Fabric,v:Venue,i:number){
  const floor=i===1?travertine:i===47?oak:i===46?swatch(7,2.617):stone(0x939494)
  const h=floorFinish(m,v,i,floor,ivory)
  if(i===1)research(m,h)
  else if(i===46)executive(m,h)
  else if(i===47)coffee(m,h)
  else utilities(m,h,i)
  levelNumber(m,11.49+1.203,1.529,-15.412,i,0,1.247)
  return h
}
