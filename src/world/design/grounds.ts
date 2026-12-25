import {Fabric,type XZ,type Draft,pearl,stone,metal,ivory,grass,pane,brass,paint,slate,screen,rectangle,tile,iron,circle,TAU} from './fabric.ts'
import {historyMuseum} from '../venues.ts'
import {carve} from './openings.ts'
import {drape,fence,path} from './landscape.ts'
import {palm,rosette} from './planting.ts'
import type {Relief} from '../geo.ts'
import {random} from '../movement.ts'

const basalt=stone(0x746b59,.42)
const cream=stone(0xcfc1a3)
const verdigris=metal(0x355154,.21)
const courtyard=tile(0xb4a699,.85)
const compound:XZ[]=[[273,-6404],[263,-6452],[254,-6456],[251,-6466],[257,-6476],
  [243,-6532],[105,-6501],[77,-6471],[185,-6390],[268,-6399]]
const mainWalk:XZ[]=[[278,-6425],[265,-6425],[241,-6422],[229,-6420],[222,-6419]]
const backWalk:XZ[]=[[242,-6423],[238,-6460],[231,-6473],[209,-6481],[185,-6488],[164,-6481],[149,-6474]]

// The adjoining wings and garden are a design interpretation inside the
// mapped museum grounds, not surveyed individual architectural elevations.
export const museumGrounds=(terrain:Relief):Draft=>(m,t,f)=>{
  drape(t,terrain,compound,grass(0x465523),.036)
  drape(t,terrain,path(mainWalk,6.57),courtyard,.107)
  drape(t,terrain,path(backWalk,3.3),courtyard,.119)
  drape(t,terrain,path([[179,-6426],[189,-6431],[223,-6433],[238,-6435]],3.53),courtyard,.106)
  const {frame,base,excavation}=historyMuseum
  carve(t,{x:frame.x,z:frame.z,a:frame.a,w:2*excavation![0],d:2*excavation![1],y:base-.37,h:3.81})
  fence(t,f,terrain,[[268,-6430],...compound.slice(1,3)],basalt,cream,verdigris)
  fence(t,f,terrain,[...compound.slice(3),compound[0],[270,-6419]],basalt,cream,verdigris)
  const gates=new Fabric()
  for(const side of [-1,1]){
    gates.box(side*5,-.72,0,1.14,5.63,1.24,basalt)
    gates.box(side*5,4.9,0,1.28,.23,1.36,cream)
    gates.dome(side*5,5.27,0,.27,.29,pearl,8,4,true)
  }
  gates.box(0,3.84,0,10.03,.88,.96,cream,0,true)
  gates.sign(0,3.86,.51,6.34,.832,screen(61,.61))
  gates.box(0,3.74,0,9.14,.07,.21,pearl,0,true)
  t.copy(gates,268.81,terrain.at(268.81,-6424.6),-6424.6,-1.786)
  // Late-modern collection wing.
  const annex=new Fabric(),detail=new Fabric()
  annex.box(0,-1.82,0,31,2.75,17.2,basalt)
  annex.box(0,.87,0,29.6,10.18,16.06,pane(0x314446,3.37))
  annex.box(0,11,0,31.88,.68,17.69,cream,0,true)
  for(let j=0;j<3;j++){
    detail.box(0,3.45+3.38*j,0,30.24,.87,16.71,stone(0x9b9b8e,.44))
  }
  for(const s of [-1,1]){
    for(let k=-8;k<=8;k++)detail.box(k*1.847,.79,8.192*s,.37,10.53,.76,cream)
    for(let k=-4;k<=4;k++)detail.box(14.92*s,.79,k*1.816,.84,10.5,.55,cream)
    detail.box(s*10,11.64,0,5.14,.89,6.7,verdigris)
  }
  m.copy(annex,197.81,265.08,-6442.72,-.0693)
  t.copy(detail,197.81,265.08,-6442.72,-.0693)
  // Courtyard house, open arcade, plastered piers and hipped tile roof.
  const wing=new Fabric(),rails=new Fabric()
  wing.box(0,-2,0,38,2.96,12.1,basalt)
  wing.box(0,.94,0,36.71,8.74,10.37,stone(0xc8b290))
  wing.box(0,9.56,0,37.32,.54,13.25,cream)
  for(let j=0;j<2;j++){
    wing.box(0,4.94+j*4.12,0,38,.38,12.17,cream)
    for(let k=-5;k<=5;k++){
      rails.box(k*3.36,1.51+j*4.09,5.21,2.15,2.91,.24,pane(0x3b3224,2.9))
      rails.box(k*3.36,1.31+j*4.09,5.33,2.59,.18,.46,ivory)
      for(const side of [-1,1])rails.box(k*3.36+side*1.026,1.51+j*4.09,5.39,.23,2.9,.28,paint(0x5f493d))
    }
  }
  for(let k=-6;k<=5;k++)rails.cylinder((k+.5)*3.36,.77,6,.26,8.87,8,cream)
  const roof=rectangle(0,0,39.12,13.76,0),ridge=rectangle(0,0,26,.26,0)
  wing.link(roof,10.09,ridge,13.23,paint(0x834537,4))
  wing.cap(ridge,13.23,slate)
  m.copy(wing,187.25,266.11,-6473.88,.987)
  t.copy(rails,187.25,266.11,-6473.88,.987)
  // Shaded outdoor exhibit with overlapping courses of woven thatch.
  const x=222,z=-6501,y=terrain.at(x,z)
  t.cylinder(x,y-.82,z,8.48,1.43,26,basalt,courtyard)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    t.cylinder(x+Math.cos(a)*6.44,y+.31,z+Math.sin(a)*6.44,.133,3.41,6,paint(0x60442c))
  }
  for(let j=0;j<8;j++){
    const r=7.93*Math.cos(.167*j)
    m.link(circle(x,z,r,r,24),y+3.1+j*.923,circle(x,z,r-.89,r-.89,24),y+4.53+j*.925,stone(j%2?0x90704b:0x7b6037,.173))
  }
  m.dome(x,y+10.33,z,2.06,1.26,stone(0x8b673a),24,4)
  m.rod([x,y+10,z],[x,y+12.93,z],.32,paint(0x40291d),8,.11)
  for(let j=0;j<=4;j++){
    const a=248+3.42*j,b=-6443
    palm(t,a,terrain.at(a,b),b,4.2+random(j+41)*2.86)
    rosette(f,a,terrain.at(a,b),b,1.23,1.76)
  }
}

export function museumTrees(terrain:Relief){
  const list:number[]=[]
  for(const [x,z,n,dx,dz] of [[247,-6406,4,5.15,-.48],[219,-6436,5,3.79,-.87],
    [249,-6482,7,-1,-6.66],[202,-6494,5,3.23,2.61],[164,-6421,6,4.55,3.15],[225,-6470,7,-.7,4.11]]){
    for(let i=0;i<n;i++){
      const xx=x+dx*i,zz=z+dz*i
      const h=15+Math.round(random(xx|0)*11)
      list.push(xx,terrain.at(xx,zz),zz,h*4+(i%3?0:1))
    }
  }
  return new Float32Array(list)
}

