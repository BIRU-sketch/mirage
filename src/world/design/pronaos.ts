import {Fabric,ivory,brass,paint,screen,metal,rectangle,type Surface} from './fabric.ts'
import {south,north,apartments,ceremonial} from '../centenary.ts'
import {stairs} from './stairs.ts'
import {bouquet,lacquer,chairOfState,roundTable,stateDining,mantleClock} from './heirloom.ts'
import {bulb,opal,cream,green,gold,teak,marble,black,birch,cognac,rice,partition,statePainting,column,
  sconce,chandelier,carpet,standingGlass,sample,ceiling} from './regency.ts'
import {spot,hangingSign} from './offices.ts'
import {heirloom} from './relics.ts'
import {settee} from './furnishings.ts'

const pi=Math.PI,half=pi/2,dark=metal(0x313834,.236)
const bronze=metal(0x996731,.57),parapet=paint(0xe2d7c2)
const emerald=paint(0x235445),wine=paint(0x9d2737)

export function trimFloor(m:Fabric,x:number,z:number,w:number,d:number,mat:Surface=black){
  for(const [q,b] of [[0,.321],[.34,.03],[.428,.071]]){
    m.edging(rectangle(x,z,w-2*q,d-2*q,0),.017,.011,b,q===0?mat:brass)
  }
}

export function coffer(m:Fabric,x:number,z:number,w:number,d:number,h:number,lit=true){
  m.edging(rectangle(x,z,w,d,0),h-.239,.246,.28,cream)
  m.edging(rectangle(x,z,w-.154,d-.154,0),h-.261,.051,.224,ivory)
  m.edging(rectangle(x,z,w-.311,d-.311,0),h-.217,.051,.076,gold)
  m.edging(rectangle(x,z,w-.593,d-.593,0),h-.037,.041,.084,lit?opal:ivory)
  m.edging(rectangle(x,z,w-1.019,d-1.019,0),h-.109,.119,.16,rice)
}

function rail(m:Fabric,x:number,z:number,u:number,v:number,y:number){
  const k=m.data.length,d=Math.hypot(x-u,z-v)
  m.box(d/2,y,0,d,.101,.164,parapet)
  m.box(d/2,y+.993,0,d,.114,.152,teak,0,true)
  m.box(d/2,y+.974,0,d,.036,.164,gold,0,true)
  const n=Math.ceil(d/.296)
  for(let i=0;i<=n;i++){
    const p=d*i/n
    if(i%9===0||i===n){
      m.box(p,y,0,.203,1.243,.213,marble)
      m.box(p,y+1.154,0,.243,.087,.255,gold)
      m.dome(p,y+1.23,0,.096,.132,brass,8,3,true)
    }else{
      m.lathe(p,0,[[.087,y+.084],[.073,y+.312],[.047,y+.411],[.068,y+.631],[.033,y+.74],[.076,y+.988]],6,cream)
      m.cylinder(p,y+.565,0,.072,.057,7,gold)
    }
  }
  m.place(x,0,z,Math.atan2(v-z,u-x),1,k)
}

/** Return flights flank the wide central flight. No portal between
 * rooms. The view from the landing is straight out to the south doors. */
export function stateStairs(m:Fabric,h:number,upper=false){
  if(upper){
    for(const s of [-1,1])rail(m,south+s*5.397,-8.57,south+s*5.397,3.19,.019)
    rail(m,south-5.397,-8.57,south+5.397,-8.57,.019)
    rail(m,south-2.089,3.191,south+2.089,3.191,.019)
    coffer(m,south,-2.406,11.788,13.192,h)
    chandelier(m,south,h,-3.928,{r:1.471,drop:3.218,n:18})
    statePainting(m,south,.924,-11.842,4.903,3.269,13)
    for(const s of [-1,1])sconce(m,south+3.537*s,2.118,-11.82)
    return
  }
  const rise=apartments-ceremonial,mid=3.579,z=-5.294
  const finish={tread:marble,nosing:brass,soffit:parapet,rail:teak,posts:bronze}
  stairs(m,{from:[south,2.954],to:[south,z],base:.019,rise:mid-.019,width:4.16,steps:21},finish)
  m.box(south,mid-.314,-6.87,10.323,.314,3.157,marble,0,true)
  m.box(south,mid-.089,-5.293,10.365,.064,.097,brass)
  m.box(south,mid+.002,-6.87,9.991,.017,2.377,wine)
  rail(m,south-5.127,-8.386,south+5.127,-8.386,mid)
  for(const s of [-1,1]){
    const x=south+s*3.645
    stairs(m,{from:[x,z],to:[x,3.128],base:mid,rise:rise+.019-mid,width:2.64},finish)
    rail(m,south+s*5.127,-8.386,south+s*5.127,z,mid)
    column(m,south+4.479*s,-7.732,mid-.301,.33)
    column(m,south+5.936*s,2.273,h,.339)
    column(m,south+5.936*s,-8.781,h,.339)
    sconce(m,south+1.719*s,2.341,-11.826)
    m.box(south+s*2.103,0,3.119,.44,1.244,.419,marble)
    m.box(south+s*2.103,1.139,3.119,.47,.112,.451,gold)
    m.dome(south+s*2.103,1.404,3.119,.177,.232,opal,11,5,true)
  }
  for(let j=0;j<21;j++){
    const d=(2.954-z)/21
    m.box(south,.025+(mid-.019)*j/21,2.956-(j+.5)*d,2.419,(mid-.019)/21+.006,d+.007,wine)
    for(const s of [-1,1])m.box(south+s*1.079,.028+(mid-.019)*j/21,2.96-(j+.5)*d,.039,(mid-.019)/21+.006,d+.008,gold)
  }
}

function vestibule(m:Fabric,x:number,h:number){
  for(const s of [-1,1]){
    const u=x+s*7.11
    sconce(m,x+s*1.934,2.127,13.251,pi)
    sconce(m,x+s*5.199,2.127,13.251,pi)
    for(const z of [6.707,9.665])spot(m,u,h,z,.119)
    m.box(x+s*3.563,.115,13.21,2.216,h-.519,.225,birch)
    m.box(x+s*3.563,.257,13.067,1.914,h-.967,.084,ivory)
    m.sign(x+s*3.563,.334,13.022,1.791,h-1.134,sample(2,-1),pi)
  }
  trimFloor(m,x,8.273,16.112,7.238)
  coffer(m,x,8.176,16.094,7.319,h)
  chandelier(m,x,h,8.136,{r:1.049,n:14,drop:2.213})
  roundTable(m,x,8.143,1.026)
  bouquet(m,x,.866,8.143,.316,23)
  const s=x===south?-1:1
  for(const t of [-1,1]){
    const a=half*t,U=t===-1?(x===south?-34.605:16.753):(x===south?-16.753:34.715)
    m.box(U,.023,8.61,.213,h-.482,7.306,birch)
    lacquer(m,U-.612*t,.024,8.626,3.481,.93,.742,a)
    standingGlass(m,U-.142*t,1.124,8.626,2.343,2.786,a)
    mantleClock(m,U-.601*t,.954,8.738,a)
    for(const q of [-1,1]){
      sconce(m,U-.152*t,2.312,8.626+q*1.871,a)
      heirloom(m,U-.628*t,.959,8.626+q*1.36,t+2)
    }
  }
  hangingSign(m,x,4.144,12.913,h,3.418,s===-1?200:202,pi)
}

export function banquet(m:Fabric,h:number){
  for(const s of [-1,1]){
    partition(m,s*16.641,4.717,17.385,h,half,3.172,-1.161,birch,3.987)
    for(const z of [-.421,10.774]){
      for(const u of [3.689,11.11])column(m,u*s,z,h,.335)
    }
    m.box(s*16.483,.049,8.738,.174,5.339,5.401,green)
    statePainting(m,s*16.387,1.417,8.738,2.921,2.871,9,s*half)
    for(const t of [-1,1])sconce(m,s*16.336,2.207,8.738+t*2.078,s*half)
    lacquer(m,s*15.853,.022,8.781,4.64,.973,.764,s*half)
    for(let j=-2;j<=2;j++)heirloom(m,s*15.829,.996,8.781+j*.864,Math.abs(s*2+j),1.32)
    chandelier(m,8.924*s,h,6.912,{r:.834,n:12,drop:2.321})
  }
  partition(m,13.647,-3.919,5.981,h,0,2.782)
  for(let j=-1;j<=1;j++){
    const u=j*7.427
    coffer(m,u,5.226,7.112,10.982,h,false)
    spot(m,u,h,1.037,.278)
  }
  trimFloor(m,0,5.141,30.987,13.873)
  carpet(m,0,6.967,24.138,5.397)
  stateDining(m,0,6.967,16)
  chandelier(m,0,h,6.912,{r:1.152,n:14,drop:2.477})
  for(const s of [-1,1])chandelier(m,s*4.438,h,6.912,{r:.749,n:10,drop:2.12})
}

export function audienceRooms(m:Fabric,h:number){
  vestibule(m,south,h)
  stateStairs(m,h)
  vestibule(m,north,h)
  // A visual guide to the 1957 opening and restored collections.
  partition(m,34.827,4.741,17.353,h,half,3.236,-1.217)
  partition(m,25.817,-3.885,18.012,h,0,4.736)
  for(const s of [-1,1]){
    const x=north+s*5.427
    m.box(x,0,-3.707,5.82,h-.364,.192,emerald)
    statePainting(m,x,1.228,-3.589,3.934,2.672,s===1?15:9)
    lacquer(m,x,.022,-2.964,5.03,.846,.797)
    for(const t of [-1,1])bouquet(m,x+t*1.832,.869,-2.97,.182,11)
    column(m,north+s*3.232,-3.012,h,.276)
  }
  m.box(north,3.879,-3.647,4.384,1.059,.113,dark)
  m.sign(north,3.911,-3.583,4.201,.974,screen(201,.442))
  chandelier(m,north,h,.057)
  for(let j=-1;j<=1;j++){
    column(m,17.32,-11.37+j*4.103,h,.33)
    column(m,34.2,-11.37+j*4.103,h,.33)
    coffer(m,25.771+j*8.731,-11.383,7.724,13.426,h,j===0)
    chandelier(m,25.771+j*5.921,h,-11.336,{r:.791,n:10,drop:2.449})
    carpet(m,25.793+j*8.731,-11.648,6.911,7.211)
    if(j===0){
      roundTable(m,25.771,-11.957,1.088)
      bouquet(m,25.771,.861,-11.957,.394,28)
    }else{
      for(const s of [-1,1]){
        settee(m,25.771+j*10.992,.031,-11.583+3.437*s,2.467,s===1?pi-.36*j:.36*j,green)
        chairOfState(m,25.771+j*13.174,.032,-11.64+1.353*s,half*j-.39*s)
      }
      roundTable(m,25.771+j*11.186,-11.547,.688)
    }
  }
  // Lift lobby beyond the columned room.
  for(let i=0;i<5;i++){
    for(let j=0;j<4;j++)spot(m,43.647+i*5.653,h,-6.336-j*6.336,.178)
  }
  hangingSign(m,59.462,3.402,-19.442,h,3.076,204)
  trimFloor(m,56.246,-10.946,22.657,9.736)
  for(const j of [-1.5,-.5,.5,1.5]){
    const x=55.892+j*3.887
    column(m,x,-22.918,h,.367)
    column(m,x,-7.321,h,.334)
    m.box(x,h-.426,-15.143,.989,.445,16.671,marble,0,true)
    for(const s of [-1,1])m.box(x+s*.423,h-.461,-15.143,.103,.069,16.732,opal,0,true)
  }
  for(const s of [-1,1]){
    settee(m,55.89+s*7.433,.027,-12.479,4.836,s*half,green)
    roundTable(m,55.89+s*5.376,-12.479,.821)
  }
  for(const z of [-17.614,-11.74,-5.997])sconce(m,69.907,2.214,z,half)
}
