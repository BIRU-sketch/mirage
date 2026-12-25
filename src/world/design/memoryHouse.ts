import {Fabric,screen,light,stone,ivory,timber,metal,paint,brass,silver,iron,TAU,type Vec} from './fabric.ts'
import {levelNumber,counter,floorFinish,soft,dark,spot,officeRow,hangingSign} from './offices.ts'
import {bookcase,readingLamp,chair,table,notebooks} from './joinery.ts'
import {decor,parlourPlant,settee,walnut,coffeeTable} from './furnishings.ts'
import {vitrine,caption} from './exhibition.ts'
import {skin} from './glazing.ts'
import {portrait} from './unionArt.ts'
import {reliefMap} from './registry.ts'
import type {Venue} from '../venues.ts'

const green=paint(0x334c44),chamois=paint(0xb16c45),stonework=decor(14,1.64,0x634c42)
const bronze=metal(0xb18a59,.518),bone=stone(0xefe4cd),leaf=timber(0xbb8859,true)
const rattan=decor(3,1.241,0xc8af8c),fawn=decor(13,1.321,0xcec1ba)
const strip=light(0xffebca,1.378,.716)
const pi=Math.PI

/** Reel-to-reel recorders displayed behind glass, with tape guides,
 * reels, VU meters and loosely wound dark leader. */
function recorder(m:Fabric,x:number,y:number,z:number,a:number){
  const k=m.data.length
  m.box(0,0,0,.671,.57,.269,walnut)
  m.box(0,.024,.141,.619,.519,.034,metal(0xabaaa0,.31))
  m.box(0,.056,.166,.611,.072,.039,dark)
  m.box(0,.161,.177,.219,.082,.086,dark)
  for(const s of [-1,1]){
    const u=s*.148
    m.box(u,.152,.161,.071,.063,.011,ivory)
    m.rod([u,.151,.178],[u-.009,.194,.178],.005,dark)
    const axis=(h:number):Vec=>[u,.393,.15+h]
    m.rod(axis(.011),axis(.082),.244,iron,18,.244,true)
    m.rod(axis(.08),axis(.098),.26,silver,18,.26,true)
    m.rod(axis(.098),axis(.105),.054,dark,7,.054,true)
    for(let j=0;j<3;j++){
      const a=TAU*j/3+.33*s,b=.077*Math.cos(a),c=.077*Math.sin(a)
      m.rod([u+b,.393+c,.248],[u+b,.393+c,.255],.062,dark,8,.062,true)
    }
    m.rod([s*.248,.168,.156],[s*.248,.168,.223],.047,brass,9,.047,true)
    m.rod([s*.277,.394,.19],[s*.215,.197,.19],.009,dark)
  }
  for(let i=-4;i<=4;i++)m.box(i*.056,.082,.191,.045,.038,.04,i===2?chamois:bone)
  m.place(x,y,z,a,1,k)
}

function listeningStation(m:Fabric,x:number,z:number,a:number,h:number,id:number){
  const k=m.data.length
  m.box(0,0,0,4.091,h,.289,walnut)
  m.box(0,.084,.144,3.967,h-.164,.06,stonework)
  for(const s of [-1,1]){
    m.box(1.97*s,.019,1.214,.135,h,2.492,leaf)
    m.box(1.897*s,.032,1.331,.045,h-.101,2.172,rattan)
    m.box(1.793*s,.106,.271,.041,h-.218,.061,strip)
  }
  portrait(m,.33,1.024,.213,1.864,1.912,id)
  table(m,0,.021,.728,0,3.547,.862,.794,leaf)
  // Stand with wired headphones, a short curved yoke and ear cups.
  m.cylinder(-.986,.816,.889,.115,.027,9,iron)
  m.cylinder(-.986,.843,.889,.024,.4,7,brass)
  const pt=(j:number):Vec=>[-.986+.166*Math.cos(pi*j/10),1.082+.191*Math.sin(pi*j/10),.931]
  for(let i=0;i<10;i++)m.rod(pt(i),pt(i+1),.027,dark)
  for(const s of [-1,1])m.rod([-.986+s*.106,1.066,.931],[-.986+s*.178,1.066,.931],.133,dark,9,.13,true)
  m.box(.017,.823,.934,.472,.061,.246,dark)
  for(let j=0;j<6;j++)m.box(-.154+.061*j,.882,.982,.049,.019,.06,j===0?soft:bronze)
  notebooks(m,1.262,.819,.991,4337+id)
  chair(m,0,.021,1.671,pi,green)
  spot(m,0,h,1.128,.114)
  caption(m,-1.147,1.699,.196,.896,243)
  m.place(x,0,z,a,1,k)
}

function reading(m:Fabric,x:number,z:number,k:number){
  table(m,x,.023,z,0,7.821,1.791,.768,walnut)
  for(let j=-2;j<=2;j++){
    const u=x+j*1.422
    readingLamp(m,u,.797,z,0)
    for(const s of [-1,1]){
      chair(m,u,.019,z+s*1.211,s===1?pi:0,k%2?green:chamois)
      if((j+s+k)%2===0)notebooks(m,u+.253,.794,z+.461*s,j*377+s)
    }
  }
}
function history(m:Fabric,h:number,i:number){
  for(let j=0;j<4;j++){
    const x=-22.423+j*5.871
    if(!i||i===2)listeningStation(m,x,13.719,0,h,(i?4:12)+j)
    else bookcase(m,x,.021,14.134,4.846,0,2*j+i*9,7)
  }
  for(const x of [-18.874,-6.176])reading(m,x,22.86,i)
  if(!i){
    // Reels, tapes and portraits run together along the north wall.
    for(let j=0;j<4;j++){
      const x=-34.44+j*9.521
      m.box(x,0,-26.018,7.606,h,.306,green)
      portrait(m,x,1.251,-25.796,2.735,2.588,4+j)
      spot(m,x,h,-24.749,.091)
      vitrine(m,x,.022,-23.758,3.347,1.158,1.672,.795,walnut)
      recorder(m,x-.699,.847,-23.759,.027)
      for(let k=0;k<3;k++){
        m.cylinder(x+.297+k*.391,.838,-23.751,.174,.086,14,dark,silver)
        m.cylinder(x+.297+k*.391,.923,-23.751,.071,.021,9,bronze)
      }
      caption(m,x+.363,1.051,-25.792,.725,243)
    }
  }else{
    for(let j=0;j<10;j++)bookcase(m,-40.037+j*4.892,.022,-19.161,5.976,pi/2,j*777+i*423,7)
    for(let j=0;j<4;j++)reading(m,-34.72+j*11.824,-25.61,j+i)
  }
}

export function archiveInterior(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,!i?fawn:i<3?decor(4,1.829,0xb69a7c):decor(5,.632,0xaba091),bone)
  skin(m,v,i,h)
  for(const [j,[x,z]] of v.perimeter.entries()){
    const [u,w]=v.perimeter[(j+1)%v.perimeter.length],a=Math.atan2(w-z,u-x)
    const n=Math.ceil(Math.hypot(w-z,u-x)/3.96)
    for(let l=0;l<n;l++){
      const p=x+(u-x)*l/n,q=z+(w-z)*l/n
      if(i||!v.entries.some(g=>Math.hypot(g.x-p,g.z-q)<g.w*.5+.543))m.box(p,.019,q,.197,h,.267,leaf,a)
    }
  }
  levelNumber(m,14.013,1.497,5.898,i)
  hangingSign(m,8.247,2.754,8.17,h,2.411,i?244:242)
  for(let j=0;j<10;j++){
    const x=30.897-j*7.494
    for(const s of [-1,1]){
      if(x< -22&&s===1)continue
      m.box(x,h-.183,s*20.127,.229,.233,14.334,leaf,0,true)
      for(const k of [-1,1])m.box(x+.328,h-.169,s*20.127+k*3.515,.123,.137,4.454,strip,0,true)
      if(x>0)m.box(x,h-.225,s*6.547,.176,.277,12.803,leaf,0,true)
    }
  }
  history(m,h,i)
  for(let j=0;j<3;j++){
    const z=-7.766+j*6.441
    m.box(24.376,0,z,.472,h,5.776,stonework)
    portrait(m,24.096,.783,z,2.347,2.335,(i*3+j+8)%16,pi*.5)
    spot(m,22.822,h,z,.111)
  }
  if(!i){
    m.box(9.722,.02,14.391,8.014,h,.381,green)
    for(let j=-6;j<=6;j++)m.box(9.722+j*.611,.045,14.698,.559,h-.081,.127,leaf)
    m.box(9.722,.035,14.787,4.578,h,.122,stonework)
    m.sign(9.722,2.142,14.866,4.121,1.033,screen(242,.475))
    counter(m,9.72,.022,17.516,7.314,0,walnut,fawn)
    for(const s of [-1,1])parlourPlant(m,9.722+s*4.515,.026,17.072,.425)
    m.box(24.133,.022,20.33,10.361,.815,7.384,walnut)
    m.box(24.133,.838,20.33,10.498,.072,7.478,fawn,0,true)
    reliefMap(m,24.133,.912,20.111,1.505)
    for(let j=0;j<4;j++)listeningStation(m,26.813,9.487-j*5.436,-pi/2,h,j+12)
    for(let j=0;j<4;j++)spot(m,9.72,h,16.051+j*3.237,.174)
    hangingSign(m,-2.442,2.973,19.536,h,2.469,243,-pi/2)
  }else{
    for(let j=0;j<3;j++)officeRow(m,30.619,9.861-j*9.194,4,7.229,pi/2,walnut)
    for(let j=0;j<2;j++)reading(m,11.732+j*11.482,21.497,i+j)
    for(let j=0;j<2;j++)bookcase(m,7.974+j*8.771,.022,14.051,6.953,0,i*151+j)
    for(const x of [3.626,20.435])parlourPlant(m,x,.024,14.156,.359)
  }
  for(let j=0;j<2;j++){
    const x=13.579+j*13.238
    for(const s of [-1,1])settee(m,x+2.147*s,.024,-20.463,3.831,s*pi/2,green)
    coffeeTable(m,x,.032,-20.482,.148)
    m.box(x,.029,-24.291,6.251,h,.396,walnut)
    for(let k=-1;k<=1;k++)portrait(m,x+1.916*k,.918,-24.043,1.707,1.724,8+((i+k+4)%4))
  }
}
