import {Fabric,type Draft,type XZ,type Vec,brass,grass,metal,paint,pane,pearl,
  screen,slate,stone,tile,ivory,iron,TAU,circle,rectangle} from './fabric.ts'
import {slab} from './circulation.ts'
import {openings} from './access.ts'
import {drape,path} from './landscape.ts'
import {palm,rosette} from './planting.ts'
import type {Relief} from '../geo.ts'
import {random} from '../movement.ts'

import {civicHall,mairie,centralBody,topFloor,wingPlan,east,stagePlan,cityFloors,fanDepth,rearArc} from '../municipal.ts'

export const hallSite=[mairie.x,266,mairie.z,mairie.angle] as const
const a=hallSite[3]*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a)
const toWorld=([x,z]:XZ):XZ=>[hallSite[0]+ca*x-sa*z,hallSite[2]+sa*x+ca*z]
const facade=stone(0xe1d9c3)
const frame=metal(0xbab7a5,.29)
const dark=metal(0x4c4c43,.2)
const office=pane(0x283433,4.54)
const flagstone=tile(0xb9ac9c,.78)
const foundation=stone(0x786e61,.55)
const dial: [number,number,number,number]=[11,0xeee6d7,0,0]
const base=1.2

// Local top surface for the stepped forecourt. Ground-height drone
// inspection follows these steps when crossing the portico.
export function forecourt(x:number,z:number){
  const px=x-hallSite[0],pz=z-hallSite[2]
  const u=px*ca+pz*sa,v=pz*ca-px*sa
  if(v>=-14&&v<=58&&Math.abs(u)<24+v*.34)return hallSite[1]+base
  if(v>=58&&v<=86&&Math.abs(u)<38)return hallSite[1]+base-Math.floor((v-58)/.5)*.167
  return -Infinity
}

function offices(m:Fabric,t:Fabric,f:Fabric){
  // Central council offices. Diamond sun screen hung in front of the
  // three long horizontal bands of the gallery above the arcade.
  m.prism(centralBody,-5,base+5.002,foundation)
  m.link(centralBody,base,centralBody,base+4.21,office)
  m.link(centralBody,base+4.21,centralBody,base+17.73,pane(0x19302e,4.54,2))
  // The deep cornice runs right over the gallery and its two shafts.
  const roof=rectangle(0,2.9,48.37,37.99,0),holes=openings(civicHall(),3)
  m.walls(roof,base+17.73,.612,facade)
  slab(m,roof,holes,base+17.73,facade,true)
  slab(m,roof,holes,base+18.342,facade)
  m.link(topFloor,base+18.342,topFloor,base+23.091,office)
  t.edging(topFloor,base+18.366,1.107,.351,facade)
  t.edging(topFloor,base+22.411,.653,.38,facade)
  m.prism(topFloor,base+23.073,.453,facade)
  t.sign(0,base+4.838,16.289,8.731,2.183,screen(265,.66))
  for(let i=-6;i<=6;i++)t.box(i*3.84,base+19.38,7.065,.27,3.03,.36,facade)
  for(let i=-3;i<=3;i++){
    t.cylinder(i*7.28,base,19.38,.56,4.38,10,dark)
    t.cylinder(i*7.28,base,19.38,.774,.71,10,foundation)
    t.cylinder(i*7.28,base+4.01,19.38,.76,.26,10,pearl)
  }
  for(let j=0;j<4;j++){
    const y=base+4.19+4.51*j
    t.box(0,y,19.467,49.14,.437,6.794,facade,0,true)
    if(j>0)t.box(0,y+1.367,21.971,49.11,.087,.117,frame)
    if(j===3)continue
    for(let i=-17;i<17;i++){
      const x=i*1.46
      for(const sign of [-1,1])f.rod(
        [x+(sign<0?1.46:0),y+.37,22.57],[x+(sign>0?1.46:0),y+4.54,22.61],
        .129,frame,5)
      t.box(x+.71,y+.41,21.22,.051,4.08,.26,frame)
    }
  }
  // Mirrored wings converge on the centre of the arc. Continuous
  // projecting concrete piers surround groups of tall paired windows.
  for(const sign of [-1,1]){
    const side=new Fabric(),main=new Fabric(),fine=new Fabric()
    const outline=wingPlan(sign),a=sign*east.a
    main.prism(outline,-12,12+base+.002,foundation)
    main.link(outline,base,outline,base+22.082,pane(0x263d42,4.613))
    main.prism(outline,base+22.081,.623,facade)
    for(const y of cityFloors.slice(1)){
      side.edging(outline,base+y-.493,.783,.626,facade)
      fine.edging(outline,base+y-.583,.086,.571,frame)
    }
    side.edging(outline,base+21.358,1.222,.988,facade)
    for(const x of [6.21,10.012,13.81,17.61,21.62]){
      side.box(sign*x,base,-49.93,.771,21.75,.843,facade)
      side.box(sign*x,base,-35.446-x*.044,.776,21.75,.836,facade)
    }
    for(const s of [-1,1]){
      side.box(s*5.041,base,28,2.773,21.67,1.144,facade)
      for(let j=0;j<=17;j++){
        const z=j*3.113-26.47
        if(sign*s<0&&z< -19.381)continue
        side.box(6.21*s,base+4.03,z,1.04,17.26,1.182,facade)
        side.box(6.78*s,base+5.61,z,.109,15.61,.194,stone(0xc5bfad))
        fine.box(6.136*s,base+4.03,z+1.558,.263,14.31,.106,frame)
        if(j%2===1)side.box(5.891*s,base,z,.741,4.6,.78,dark)
      }
    }
    side.box(0,base+5.1,28.06,.795,16.34,.39,facade)
    side.box(0,base+3.634,28.317,3.823,.982,.177,dark)
    side.sign(0,base+3.66,28.412,3.626,.906,screen(sign>0?269:268,.67))
    main.wash(0,2)
    side.wash(0,2)
    m.copy(main,sign*east.x,0,east.z,a)
    t.copy(side,sign*east.x,0,east.z,a)
    f.copy(fine,sign*east.x,0,east.z,a)
    // Both side entrances open onto the terrace. Each gets its own
    // flight to street level to account for the crossfall of the hill.
    const pad:XZ[]=[[37.97,55.991],[41.646,55.991],[42.038,60.238],[52.721,55.977],
      [54.649,61.672],[48.41,65.071],[37.97,65.071]]
    if(sign<0){for(const p of pad)p[0]*=-1;pad.reverse()}
    m.prism(pad,-14,14+base+.008,foundation,flagstone)
    const n=sign<0?72:44,x=sign*43.174
    for(let i=0;i<n;i++){
      const y=base-.172*i,z=65.071+i*.38
      m.box(x,-14,z+.19,10.37,y+14,.382,flagstone)
      if(i%4===0)t.cylinder(x+4.83*sign,y,z,.054,1.064,6,frame)
    }
    t.rod([x+4.83*sign,base+1.061,65.071],[x+4.83*sign,base+1.061-.172*n,65.071+.38*n],.091,frame)
  }
}

function clock(m:Fabric,t:Fabric,f:Fabric){
  const start=m.data.length
  const z=27.3
  m.box(0,base+6.2,z,4.39,32.32,5.97,stone(0x847e71,.3))
  for(const s of [-1,1]){
    m.box(2.5*s,base,z,.86,39.63,6.631,facade)
    m.box(2.86*s,base,z,.37,40.71,2.57,facade)
    m.box(2.102*s,base,z+2.42,.45,39.26,1.519,stone(0xc4bba8))
    m.box(2.167*s,base+5.04,z+.5,.51,6.2,5.03,facade)
  }
  m.box(0,base+7.13,z+.2,4.712,4.09,6.17,office)
  t.box(0,base+7.06,z+3.43,.286,4.58,.405,facade)
  t.box(0,base+11.34,z+3.192,4.235,.197,.7,ivory)
  m.box(0,base+36.12,z+3.004,3.68,2.7,.21,dark)
  m.box(0,base+39.24,z,5.83,.52,6.47,ivory)
  t.box(0,base+25.18,z+2.964,2.77,2.86,.23,dark)
  m.wash(start)
  t.sign(0,base+25.292,z+3.092,2.57,2.57,dial)
  t.box(0,base+6.437,z+1.486,4.87,.114,3.53,pearl,0,true)
  for(let i=-9;i<=9;i++){
    f.box(i*.182,base+36.12,z+3.163,.072,2.75,.107,frame)
  }
  for(let i=0;i<=30;i++)f.box(0,base+11.76+i*.787,z+3.03,3.59,.012,.079,foundation)
  t.rod([-2.44,40,z],[-2.44,45,z],.087,iron)
  t.rod([2.44,40,z],[2.44,44.1,z],.087,iron)
  t.cylinder(2.44,44,z,.113,.21,7,pearl)
}

function council(m:Fabric,t:Fabric,f:Fabric){
  const wing=new Fabric(),accent=new Fabric()
  wing.prism(stagePlan,-7,7.002,foundation)
  wing.walls(stagePlan,0,15.727,stone(0xcbbaa0,.63))
  wing.prism(stagePlan,15.726,.737,facade)
  const arc=Array.from({length:31},(_,j)=>rearArc(30-j))
  const wide=arc.map(([x,z]):XZ=>[x*1.008,z+.169])
  wing.link(wide,4.179,wide,11.391,office,0,true,false)
  for(let j=0;j<=30;j++){
    const [x,z]=wide[j]
    if(Math.abs(x)>2.24)accent.box(x,.121,z,.471,15.817,.846,facade,.021*(j-15))
  }
  for(let j=0;j<=9;j++)for(const s of [-1,1]){
    const z=j*fanDepth/10
    accent.box(s*(10.241+z*.209),.121,z,.661,15.86,.839,facade,-s*.206)
  }
  accent.box(0,3.098,44.271,4.417,1.176,.232,dark)
  accent.sign(0,3.153,44.396,4.253,1.063,screen(267,.64))
  wing.box(0,-2.7,44.948,8.17,2.707,2.014,flagstone)
  for(let j=0;j<11;j++)wing.box(0,-2.7,46.151+j*.389,8.147,2.701-.163*j,.393,flagstone)
  m.copy(wing,0,base,-16,Math.PI)
  t.copy(accent,0,base,-16,Math.PI)
  for(let j=0;j<2;j++){
    const x=-27-j*8.4,y=base+19.2
    const tip=y+26+j*4.76
    t.rod([x,y,31],[x,tip,31],.29,iron,5,.087)
    for(const s of [-1,1])f.rod([x+3*s,y,31],[x,tip,31],.052,frame)
    t.cylinder(x,tip,31,.168,.249,7,pearl)
  }
}

export const cityHall:Draft=(m,t,f)=>{
  offices(m,t,f)
  clock(m,t,f)
  council(m,t,f)
  const footprint:XZ[]=[[-25,16.24],[25,16.24],[43.83,58],[-43.83,58]]
  const patio=m.data.length
  m.prism(footprint,-14,14+base,foundation,flagstone)
  // Shallow, interrupted stair flights descend to the sloping gardens.
  for(let j=0;j<56;j++){
    const v=58+.5*j,y=base-.167*j
    m.box(0,-13,v+.25,76,y+13,.504,flagstone)
    if(j%7===0){
      t.box(0,y+.01,v+.41,75.97,.02,.18,slate)
      for(const x of [-27.5,-13,0,13,27.5])t.box(x,y-.121,v+.51,3.94,.074,.047,pearl)
    }
  }
  for(let i=0;i<21;i++)m.box(-30,-14,86.196+i*.388,16,base+14-.167*(i+56),.391,flagstone)
  m.wash(patio,2)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const v=24+14*j
      const x=s*(13.4+v*.36)
      t.cylinder(x,base,v,.132,6.32,6,iron)
      t.cylinder(x,base+6.16,v,.578,.45,8,pearl)
      t.cylinder(x,base+6.61,v,.623,.11,8,dark)
    }
    for(const x of [7.61,34]){
      const a:Vec=[s*x,base+.872,58],b:Vec=[s*x,base+.872-.167*56,86]
      f.rod(a,b,.081,frame,6)
      for(let j=0;j<56;j+=4){
        t.cylinder(s*x,base-.167*j,58+j*.5,.047,.96,5,frame)
      }
    }
    for(let j=0;j<7;j++){
      const v=22+j*4.93
      const u=s*(19+v*.36)
      t.cylinder(u,base,v,1.318,.442,12,foundation,grass(0x3c5626))
      rosette(f,u,base+.42,v,1.104,1.5)
    }
  }
  m.rod([-14,base,53],[-14,base+25.71,53],.243,frame,8,.088)
  m.flag(-14,base+21.41,53,8.45)
}

export const hallGardens=(terrain:Relief):Draft=>(m,t,f)=>{
  const lawn:XZ[]=[[-52,49],[49,49],[46,108],[34,122],[2,129],[-42,115],[-52,81]]
  drape(t,terrain,lawn.map(toWorld),grass(0x4b632c),.076)
  drape(t,terrain,path([[-16,71],[-16,124],[-20,135]].map(q=>toWorld(q as XZ)),5.63),flagstone,.13)
  drape(t,terrain,path([[-46,91],[-17,93],[19,93],[47,87]].map(q=>toWorld(q as XZ)),4.25),flagstone,.14)
  const ring=([x,z]:XZ,r:number)=>circle(x,z,r,r,44).map(toWorld)
  drape(t,terrain,ring([6,106],11.72),ivory,.128,[ring([6,106],11.22)])
  for(const p of [[-9,100],[18,100]]){
    const [x,z]=toWorld(p as XZ)
    palm(t,x,terrain.at(x,z),z,6.47)
  }
  for(let i=0;i<12;i++){
    const [x,z]=toWorld([i%2?-19:-13,92+Math.floor(i/2)*6])
    const y=terrain.at(x,z)
    t.cylinder(x,y,z,.105,3.29,6,iron)
    t.dome(x,y+3.36,z,.283,.328,pearl,8,3,true)
  }
}

export function hallTrees(terrain:Relief){
  const points:number[]=[]
  for(const sign of [-1,1]){
    for(let j=0;j<10;j++){
      const [x,z]=toWorld([sign*((j<5?50:34)+7*random(j+36)),65+j*5.174])
      points.push(x,terrain.at(x,z),z,(11+Math.floor(18*random(j+111)))*4+(j%3?1:2))
    }
  }
  return new Float32Array(points)
}
