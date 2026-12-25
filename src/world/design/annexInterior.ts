import {Fabric,brass,metal,screen,paint,rounded} from './fabric.ts'
import type {Tower} from '../towerPlan.ts'
import {battens,cove,opal,oak,walnut,travertine,cloth,sectional,flax,ringLamp,lightTray,print,graphite} from './contemporary.ts'
import {crystal} from './exhibition.ts'
import {hangingSign,levelNumber,counter,spot} from './offices.ts'
import {meeting,rest} from './towerStorey.ts'
import {parlourPlant} from './furnishings.ts'
import {table,chair} from './joinery.ts'
import {cup,cafePair,coffeeBar} from './cafe.ts'
import {boutique} from './showrooms.ts'
import {plenary} from './plenary.ts'
import {multiplex,club} from './leisure.ts'

const half=Math.PI/2,back=Math.PI
const wool=cloth(0x604658),champagne=metal(0xcba077,.479)
const colours=[0x9d694d,0x406155,0x484768,0x39303c]
function passage(m:Fabric,h:number,width:number,depth:number){
  for(const side of [-1,1]){
    for(const s of [-1,1]){
      const u=side*width/2,z=s*depth/2
      m.cylinder(u,.019,z,.408,h,14,travertine)
      m.cylinder(u,.023,z,.426,.183,14,champagne)
      m.ring(u,h-.329,z,.472,.116,.091,14,cove)
      if(s>0)m.box(u,h-.119,0,.136,.106,depth-1.231,opal,0,true)
      if(side>0)m.box(0,h-.119,z,width-1.191,.106,.135,cove,0,true)
    }
  }
}
export function concourse(m:Fabric,v:Tower,h:number){
  if(v.tower.use==='mall'){
    for(const s of [-1,1]){
      boutique(m,22.453*s,-7.946,s*half,8.312,6.363,h,s===1?9:1)
      boutique(m,6.996*s,17.118,back,8.109,5.754,h,s===1?2:5)
    }
    boutique(m,1.652,-21.222,0,9.131,6.546,h,3)
    hangingSign(m,-1.29,2.993,13.821,h,3.352,319)
  }else{
    for(const s of [-1,1]){
      meeting(m,{x:s*7.283,z:-17.78,w:9.076,d:5.856},h,wool,true)
      print(m,6.116*s,1.039,-20.812,2.133,1.548,back,s<0?14:12)
    }
    hangingSign(m,.376,2.902,11.813,h,3.873,368)
  }
}
function shopping(m:Fabric,h:number,i:number){
  // Island shops on both sides of the atrium leave a full-width
  // connection between the lifts and the east-facing first-floor bridge.
  const start=(i-1)*4
  for(let j=0;j<4;j++)boutique(m,(j-1.5)*9.81,15.075,back,9.44,8.652,h,start+j)
  for(let j=-1;j<=1;j++)boutique(m,j*9.214,-18.435,0,8.838,6.937,h,start+j+5)
  for(const s of [-1,1]){
    boutique(m,22.813*s,-6.771,half*s,8.427,7.672,h,start+7+(s+1)/2)
    if(i!==1||s<0)boutique(m,23.181*s,4.568,half*s,9.278,7.946,h,start+(s<0?9:10))
    rest(m,{x:7.694*s,z:3.076,w:6.729,d:6.263},h,colours[i],i)
    parlourPlant(m,10.615*s,.043,3.008,.459)
  }
  for(let j=-2;j<=2;j++)ringLamp(m,j*.934,h-1.041+.179*Math.cos(j*1.715),-.787,1.269,h,champagne)
  hangingSign(m,14.923,2.912,-3.026,h,3.18,319,back)
  if(i===1)hangingSign(m,18.78,2.746,3.388,h,3.107,318,half)
  passage(m,h,22.88,16.67)
}

function meetings(m:Fabric,h:number,i:number){
  const fabric=cloth(colours[i%4])
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      const x=j*11.521,z=s*15.503
      const from=m.data.length
      meeting(m,{x:0,z:0,w:10.664,d:7.23},h,fabric,true)
      m.box(0,h-1.012,3.603,10.732,1.012,.134,oak)
      levelNumber(m,0,h-.72,3.672,i*10+j+(s<0?2:5),0,1.351)
      for(const k of [-1,1]){
        m.box(3.357*k,.02,3.603,3.946,h-1.036,.047,crystal)
        m.box(3.357*k,1.073,3.603,3.946,.071,.053,oak)
        m.box(1.389*k,.02,3.603,.079,h-1.036,.091,graphite)
      }
      m.place(x,0,z,s<0?0:back,1,from)
    }
    rest(m,{x:s*20.564,z:5.993,w:7.276,d:6.731},h,colours[(i+1)%4],i)
    hangingSign(m,s*11.581,2.719,8.013,h,3.505,288)
    lightTray(m,s*20.445,h,5.961,7.381,6.852)
  }
  if(i===4){
    table(m,0,.026,1.691,0,14.487,2.045,.786,walnut)
    for(const s of [-1,1])for(let j=-5;j<=5;j++)chair(m,1.26*j,.025,1.69+s*1.363,s>0?back:0,fabric)
    for(let j=-2;j<=2;j++)ringLamp(m,j*2.617,h-.813,1.637,.876,h)
  }else{
    for(const s of [-1,1])rest(m,{x:6.497*s,z:5.689,w:6.32,d:5.338},h,colours[i],i)
    counter(m,0,.021,-3.647,7.885,0,walnut,travertine)
    hangingSign(m,0,2.714,-4.48,h,4.213,291)
  }
  passage(m,h,24.472,18.32)
}

export function diningHall(m:Fabric,h:number,i:number){
  const trim=i===4?oak:walnut,jade=cloth(colours[i%4])
  m.box(0,.012,-15.361,14.769,h,.396,trim)
  coffeeBar(m,0,.025,-15.123,0,346)
  hangingSign(m,0,2.92,-12.74,h,3.412,346)
  for(const s of [-1,1]){
    battens(m,s*5.384,.021,-15.127,3.051,h-.031,0,trim)
    print(m,s*5.421,.942,-14.986,1.827,2.192,0,s<0?12:15)
    parlourPlant(m,s*5.361,.023,-13.143,.348)
    for(let k=0;k<4;k++){
      const x=(k*4.116+2.207)*s
      for(const z of [8.914,14.871]){
        cafePair(m,x,.025,z,k%2?0:.236*s,k%2,jade)
        const drop=2.593+.206*Math.cos(k*1.239)
        m.cylinder(x,drop,z,.263,.251,9,champagne)
        m.cylinder(x,drop-.031,z,.251,.037,9,opal)
        m.rod([x,drop,z],[x,h,z],.017,graphite)
      }
    }
    for(let k=-2;k<=2;k++){
      const x=s*20.482,z=k*4.967
      table(m,x,.023,z,0,1.696,1.024,.761,trim)
      for(const u of [-1,1])for(const d of [-1,1]){
        chair(m,x+.471*u,.023,z+.813*d,d>0?back:0,jade)
        if(k===0)cup(m,x+.466*u,.793,z+.298*d)
      }
      m.box(x,h-.142,z,2.738,.131,.161,opal,0,true)
    }
    const x=8.619*s
    m.prism(rounded(x,.776,4.771,3.724,.864,4),.027,.211,walnut)
    m.prism(rounded(x,.776,4.901,3.852,.876,4),.236,.232,travertine)
    for(let j=-2;j<=2;j++)parlourPlant(m,x+j*.724,.468,.774,.422)
    ringLamp(m,x,h-.813,.759,1.764,h,champagne)
  }
  passage(m,h,30.832,9.384)
  hangingSign(m,14.091,2.94,-3.621,h,2.972,i===2?377:344,back)
}

export function annexInterior(m:Fabric,v:Tower,i:number,h:number){
  if(v.tower.use==='conference'){
    if(i>=5)plenary(m,v,i,h)
    else if(i===2)diningHall(m,h,2)
    else meetings(m,h,i)
    return
  }
  if(i<=3)shopping(m,h,i)
  else if(i<=5)diningHall(m,h,i)
  else if(i===6)club(m,h)
  else multiplex(m,v,i,h)
}
