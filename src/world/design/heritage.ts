import {carvedDoor,pediment,finial,archRim} from './churchStone.ts'
import {octagon,apothem} from '../sanctuaries.ts'
import {
  type Draft,type Vec,type Surface, Fabric,rounded,at,rectangle,TAU,metal,stone,paint,
  screen,tile,pane,grass,ivory,brass,iron,silver,slate,pearl,amber,teal,cream,
} from './fabric.ts'

const clay=paint(0x98412b,4),sun=stone(0xe2b56b),lime=stone(0xede1ba)
const frame=stone(0x55473b,.3),wood=paint(0x4d2c1f,4)
const window=pane(0x17282b,2.8,1),dark=metal(0x313534)
const aged=metal(0x44958b,.31),lead=metal(0x717878,.42)
// A rounded arch in a vertical plane facing +Z, with a recessed opening,
// projecting springers, rim, keystone and imposts.
export function arch(m:Fabric,x:number,y:number,z:number,w:number,h:number,trim:Surface,inside:Surface,rim=.21,n=10){
  const r=w*.5,s=y+h-r
  m.box(x,y,z,w,s-y,.28,inside)
  for(const hand of [-1,1]){
    m.box(x+hand*(r+rim*.5),y,z+.17,rim,s-y,.56,trim)
    m.box(x+hand*(r+rim*.5),s-rim*.57,z+.27,rim*1.48,rim*.89,.68,trim)
  }
  const p=(j:number,d:number,depth:number):Vec=>[x+Math.cos(Math.PI*j/n)*d,s+Math.sin(Math.PI*j/n)*d,z+depth]
  for(let i=0;i<n;i++){
    m.triangle([x,s,z+.14],p(i,r,.14),p(i+1,r,.14),inside)
    m.quad(p(i,r,.41),p(i,r+rim,.41),p(i+1,r+rim,.41),p(i+1,r,.41),trim)
    m.quad(p(i,r,.14),p(i,r,.41),p(i+1,r,.41),p(i+1,r,.14),trim)
  }
  m.box(x,y+h-rim*.47,z+.35,rim*1.55,rim*2,.34,trim)
}
export function cross(m:Fabric,x:number,y:number,z:number,h:number){
  m.cylinder(x,y,z,h*.046,h,6,brass)
  for(const a of [0,Math.PI*.5]){
    m.box(x,y+h*.61,z,h*.72,h*.084,h*.064,brass,a)
    for(const k of [-1,1]){
      m.box(x+k*h*.34*Math.cos(a),y+h*.56,z+k*h*.34*Math.sin(a),h*.074,h*.2,h*.074,brass)
    }
  }
  m.dome(x,y+h*.06,z,h*.137,h*.12,brass,8,3,true)
}
export function hip(m:Fabric,x:number,y:number,z:number,w:number,d:number,h:number,s:Surface){
  const outer=rectangle(x,z,w,d,0)
  const inner=rectangle(x,z,Math.max(.16,w-d*.88),.14,0)
  m.link(outer,y,inner,y+h,s)
  m.cap(inner,y+h,s)
  m.box(x,y-.19,z,w,.19,d,frame,0,true)
}
export const station:Draft=(m,t,f)=>{
  const stonework=stone(0x7d5940)
  m.box(0,-1.5,0,68,1.96,17,tile(0xb2a493,1))
  m.box(0,.43,0,49,9.6,13.24,sun)
  m.box(0,.43,0,66,5.56,9.84,lime)
  m.box(0,0,0,16,14,15,sun)
  hip(m,0,10,0,52,15.4,2.88,clay)
  hip(m,0,14.69,0,18.4,17.12,3.64,clay)
  for(const k of [-1,1])hip(m,28*k,5.98,0,12.78,11.8,2.14,clay)
  for(let j=0;j<2;j++){
    const g=new Fabric(),fine=new Fabric()
    for(const i of [-30.7,-25.8,-20,-16,-12,-8.18,-6.67,-2.26,2.26,6.67,8.18,12,16,20,25.8,30.7]){
      const wall=Math.abs(i)<8?8.21:Math.abs(i)>24?5.89:7.58
      g.box(i,3.784,wall-.34,.103,.109,1.019,iron)
      g.cylinder(i,3.204,wall+.108,.193,.602,6,pearl)
      g.cylinder(i,3.153,wall+.108,.221,.098,6,iron)
      g.cylinder(i,3.789,wall+.108,.223,.092,6,iron)
    }
    for(const k of [-1,1]){
      for(let i=0;i<4;i++){
        const x=(10+i*4)*k
        arch(g,x,.47,6.7,3.09,4.75,lime,wood,.24)
        arch(fine,x,6.73,6.7,1.77,2.43,stonework,window,.12)
        fine.box(x,.45,7.09,.09,3.8,.1,stonework)
        fine.box(x,3.3,7.1,2.8,.11,.1,stonework)
      }
      arch(g,28.2*k,.48,5.1,2.77,4.7,stonework,wood)
      g.box(k*16.2,5.69,7.64,16.3,.3,2.72,stonework,0,true)
      for(let i=0;i<18;i++)fine.box((i*.91+8.2)*k,5.97,8.92,.065,1.06,.084,iron)
      fine.box(k*16.3,6.94,8.92,16.3,.081,.094,iron)
    }
    for(let i=-1;i<=1;i++){
      const x=i*4.52
      arch(g,x,.5,7.58,3.61,5.25,lime,wood,.29)
      arch(g,x,6.81,7.55,1.8,3.33,lime,window,.17,8)
      fine.box(x,6.48,7.8,2.53,.29,.64,stonework)
      fine.box(x,11.94,7.6,2.83,1.74,.36,window)
    }
    g.box(0,10.66,7.68,16.6,.43,.72,lime)
    g.sign(0,11.2,8,9,2.26,screen(1,.25))
    for(let i=-8;i<=8;i++)g.box(i*.93,13.48,8.07,.27,1.14,1.51,stonework)
    t.copy(g,0,0,0,Math.PI*j)
    f.copy(fine,0,0,0,Math.PI*j)
  }
  m.cylinder(0,18,0,.08,4.4,6,silver)
  m.flag(0,20.96,0,2.76)
  for(const hand of [-1,1])for(let i=0;i<4;i++){
    const x=hand*(5.3+i*7.15)
    f.box(x,.45,-8.13,.69,.25,.47,iron)
    f.box(x,.698,-8.13,.59,.113,.36,amber)
  }
  // Paired timber canopies on the old platform.
  for(const k of [-1,1]){
    m.box(38*k,3.56,-5,11,.31,6.1,clay,0,true)
    for(let j=0;j<4;j++)t.box(k*(33+j*3.4),-1,-6,.19,4.56,.19,iron)
  }
}
function drum(m:Fabric,t:Fabric,x:number,y:number,z:number,r:number,h:number,top:Surface,body:Surface,trim:Surface,spokes=12,ornate=false){
  m.cylinder(x,y,z,r,h*.42,spokes,body)
  m.ring(x,y+h*.4,z,r*1.074,r*.19,h*.057,spokes,trim)
  m.dome(x,y+h*.45,z,r*1.035,h*.54,top,spokes,6)
  for(let k=0;k<spokes;k++){
    const a=(k+.5)*TAU/spokes
    const wall=new Fabric()
    arch(wall,0,y+.073*h,r*Math.cos(Math.PI/spokes)+.036,r*.29,h*.29,trim,window,.125,5)
    t.copy(wall,x,0,z,a-Math.PI/2)
    const p=(j:number):Vec=>{
      const l=Math.cos(j*TAU/24)*r*1.04
      return [x+Math.cos(a)*l,y+h*(.45+.54*Math.sin(j*TAU/24)),z+Math.sin(a)*l]
    }
    for(let j=0;j<6;j++)t.rod(p(j),p(j+1),.11,brass)
  }
  if(!ornate)cross(m,x,y+h,z,Math.max(1.92,h*.27))
}

export const saintGeorge:Draft=(m,t,f)=>{
  const ashlar=stone(0x908476,.436),granite=stone(0x766657,.447),buff=stone(0xb49f82)
  const oct=octagon,p=apothem
  for(let i=0;i<=12;i++)m.prism(oct(21.613-.346*i),-2.348+i*.179,.196,i===12?buff:granite)
  m.walls(oct(17),-.06,10.896,ashlar)
  m.prism(oct(17.61),10.806,.62,granite)
  m.lathe(0,0,[[17.82,11.397],[14.9,12.797],[9.5,15.357],[8.1,15.457]],8,lead,1,Math.PI/8)
  for(const [y,w,h,s] of [[.018,17.292,.391,granite],[.434,17.14,.171,buff],[9.14,17.227,.246,buff],[10.314,17.294,.333,buff],[10.628,17.523,.158,ashlar]] as const){
    t.walls(oct(w),y,h,s)
    t.link(oct(w),y+h,oct(17),y+h,s)
    t.link(oct(17),y,oct(w),y,s)
  }
  for(let k=0;k<8;k++){
    const angle=k*TAU/8,side=new Fabric(),fine=new Fabric()
    for(const i of [-1,0,1]){
      const x=i*3.943
      if(i===0&&k%2===0){
        arch(side,0,0,p+.163,2.311,6.084,buff,wood,.231)
        pediment(fine,7.136,p+.804,4.31,1.115,granite)
        archRim(fine,0,4.912,p+.516,1.041,.072,brass)
        carvedDoor(fine,0,.014,p+.541,2.272,4.839,k!==6)
        for(const s of [-1,1]){
          side.cylinder(s*1.591,.034,p+.399,.274,6.362,10,granite)
          fine.box(s*1.591,0,p+.387,.647,1.067,.648,buff)
          fine.box(s*1.591,6.241,p+.421,.692,.432,.762,buff)
        }
        side.box(0,6.553,p+.356,4.133,.342,1.188,buff,0,true)
        finial(fine,0,8.371,p+.865,.743)
      }else{
        arch(side,x,1.867,p+.162,2.015,5.154,buff,window,.196)
        fine.box(x,1.59,p+.319,2.819,.277,.833,granite)
        fine.box(x,7.253,p+.341,2.874,.336,.716,buff)
        for(const j of [-1,0,1]){
          fine.box(x+j*.48,1.852,p+.333,.053,5.117-Math.abs(j)*.146,.057,iron)
          fine.box(x,5.971-j*1.271,p+.34,2.01,.051,.05,brass)
        }
      }
    }
    for(const i of [-1,1]){
      side.box(i*5.912,.013,p+.15,.667,10.691,.545,granite)
      fine.box(i*5.912,9.761,p+.252,.927,.527,.735,buff)
    }
    for(let i=-11;i<=11;i++)fine.box(i*.538,10.49,p+.432,.218,.312,.33,granite)
    t.copy(side,0,0,0,angle);f.copy(fine,0,0,0,angle)
  }
  drum(m,t,0,14.8,0,7.9,9.65,metal(0xacb7b8,.64),ashlar,granite,16,true)
  finial(m,0,24.653,0,3.041)
  m.wash();t.wash()
}

export const trinity:Draft=(m,t,f)=>{
  m.box(0,-2,0,58,3.32,30,slate)
  m.box(0,1.32,0,47,15.7,25.5,lime)
  m.box(22,1.31,0,10,12.7,11,cream)
  hip(m,0,17.01,0,49.6,26.97,4.62,metal(0x547364))
  drum(m,t,7,17.43,0,9.5,16.5,lead,lime,frame,20)
  for(const sign of [-1,1]){
    const part=new Fabric()
    for(let i=-4;i<=4;i++){
      const x=i*4.84
      arch(part,x,3,12.89,2.89,10.2,frame,window,.28)
      part.box(x,7.08,13.09,.16,5.44,.11,silver)
      part.box(x,8.72,13.12,2.84,.18,.12,frame)
      part.box(x+2.26,1.34,13.08,.8,15.5,1.19,frame)
      part.cylinder(x+2.26,16.93,13.06,.77,1.57,6,frame)
    }
    part.box(0,14.86,12.95,47,.67,1.14,frame)
    t.copy(part,0,0,0,sign===1?0:Math.PI)
    m.box(-21,1.35,sign*10.1,5.71,21.4,5.73,frame)
    drum(m,t,-21,22.52,sign*10.1,2.67,6.7,frame,cream,frame,8)
  }
  const facade=new Fabric()
  facade.box(0,1.21,0,16.4,18,1.2,lime)
  facade.triangle([-8.2,19.2,.58],[8.2,19.2,.58],[0,23,.58],lime)
  for(let i=-1;i<=1;i++){
    arch(facade,4.6*i,1.4,.67,3.76,i?6.63:8.1,frame,wood,.26)
    arch(facade,4.6*i,11,.62,2.39,5.45,frame,window,.27)
  }
  m.copy(facade,-23.64,0,0,Math.PI/2)
  cross(t,-23.4,22.24,0,3.48)
}

export const medhane:Draft=(m,t,f)=>{
  for(let k=0;k<7;k++)m.box(0,-1.64+k*.5,0,53.2-k*.7,.5,74.6-k*.7,stone(0xb7b2a1))
  m.box(0,1.7,-2,32,18.7,54,lime)
  m.box(0,1.7,-7,48,16.3,17,sun)
  m.box(0,1.7,23,45,21.81,13,sun)
  m.box(0,22.91,25,49,1.73,17.1,ivory,0,true)
  m.box(0,19.15,-3,36,1.67,49,ivory)
  drum(m,t,0,19,-5,13.25,20.1,aged,cream,lime,22)
  const chapel=new Fabric()
  for(let i=-2;i<=2;i++){
    const x=i*8.62
    arch(chapel,x,1.84,29.65,7.09,15.84,lime,i===0?wood:window,.41)
    arch(chapel,x,2.07,33.14,7.18,16.73,ivory,i===0?wood:frame,.5)
    for(const s of [-1,1]){
      t.cylinder(x+4.24*s,1.75,33.83,.63,19.97,10,ivory)
      t.cylinder(x+4.24*s,18,33.83,.98,1.14,10,cream)
      t.cylinder(x+4.24*s,2,33.83,1,1.35,10,lime)
    }
  }
  t.copy(chapel,0,0,0)
  for(const k of [-1,1]){
    m.box(19.2*k,1.76,27.8,8.25,24.9,9.6,sun)
    drum(m,t,k*19.2,25.43,27.8,4.61,10.23,aged,lime,ivory,12)
    drum(m,t,k*17.6,17.84,-7,4.9,8.87,aged,lime,ivory,12)
    const wing=new Fabric()
    for(let i=-3;i<=3;i++)arch(wing,i*6.2,3.33,16.12,3.73,12,ivory,window,.32)
    t.copy(wing,0,0,-4,k*Math.PI/2)
  }
  cross(t,0,24.59,32.3,4.72)
  for(const i of [-1,1])f.rod([i*5.62,24.66,33.4],[0,27.47,33.4],.52,ivory)
}
