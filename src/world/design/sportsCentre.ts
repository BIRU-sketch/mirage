import {fields,type Terrace} from '../sportPark.ts'
import {Fabric,type Draft,type Vec,type Surface,rounded,stone,tile,paint,metal,pane,light,pool,screen,ivory,slate,silver,iron,pearl} from './fabric.ts'
import {court,type Sport} from './court.ts'

const eggshell=metal(0xeee9d9,.23),jade=metal(0x215044,.31)
const peacock=pane(0x164450,3.74,1),teak=stone(0x936342,.29)
const paving=tile(0xd0c7b4,.66),base=stone(0x858272,.38)
const net=metal(0xa3baba,.13),edge=paint(0xdddccc)
const lamp=light(0xf7f9ff,4.1,.032),courtLights=light(0xffefda,3.81,.027)
const pv=paint(0x253d52,4)
const pi=Math.PI

export function onTerrace(layers:[Fabric,Fabric,Fabric],b:Terrace,draft:Draft,s:Surface=paving){
  const k=layers.map(g=>g.data.length)
  layers[0].prism(rounded(0,0,b.w,b.d,.64,2),-3.36,b===fields.stand?2.117:3.36,base,s)
  draft(...layers)
  if(b===fields.pitch||b===fields.pool||
    b===fields.court1||b===fields.court2||b===fields.court3||b===fields.court4){
    for(let i=0;i<2;i++)layers[i].wash(k[i],3)
  }
  layers.forEach((g,i)=>g.place(b.x,b.y,b.z,b.a,1,k[i]))
}

// Tiered, shaded benches sit against the higher western retaining wall.
const bleachers:Draft=(m,t,f)=>{
  for(let j=0;j<10;j++){
    const x=4.1-j*.881,y=-1.147+j*.412
    m.box(x,-2.64,0,.898,y+2.64,56.1,stone(0xddd8ce,.41))
    for(let i=0;i<4;i++){
      const z=-21+i*14
      t.box(x+.24,y+.04,z,.31,.25,12.6,j<3?paint(0x248665,5):j<6?paint(0xce9444,5):paint(0x217256,5))
      f.box(x+.235,y+.261,z,.39,.088,12.7,seatEdge(i))
    }
  }
  m.box(-4.6,2.725,0,1.68,.246,58,eggshell)
  for(let j=-4;j<=4;j++){
    const z=j*7
    t.box(-4.76,0,z,.31,7.45,.35,jade)
    t.rod([-4.76,5.74,z],[1.86,7.66,z],.261,jade)
    t.rod([-4.76,7.16,z],[6.26,7.95,z],.317,eggshell)
  }
  m.box(.437,7.824,0,11.89,.28,59.7,eggshell,0,true)
  for(let i=-3;i<=3;i++){
    t.box(.1,8,8.05*i,10.27,.14,7.95,pv)
    f.box(4.37,7.657,8.05*i,.191,.171,4.9,pearl)
  }
  for(const x of [-4.87,4.65])for(const z of [-28.73,28.73]){
    t.rod([x,-1.32,z],[x,3.99,z],.156,net)
  }
}
function seatEdge(i:number){return paint(i%2?0x3d6657:0x255950)}

const pitch:Draft=(m,t,f)=>{
  m.quad([-22.14,.129,-39.5],[-22.14,.129,39.5],[22.14,.129,39.5],[22.14,.129,-39.5],
    paint(0x49813c,1),73.8,114.2,-36.9,-57.1)
  for(const side of [-1,1]){
    const z=36.33*side
    for(const a of [-1,1]){
      const x=a*2.52
      t.rod([x,.12,z],[x,2.48,z],.126,eggshell)
      t.rod([x,2.45,z],[x,.13,z+side*1.7],.085,net)
      t.box(a*20.47,.111,z,.061,1.44,.061,eggshell)
      f.box(a*20.47+.19,1.296,z,.39,.27,.051,paint(0xf2b222))
    }
    t.box(0,2.4,z,5.16,.129,.128,eggshell)
    for(let j=0;j<24;j++){
      const x=-2.52+j*5.04/23
      f.rod([x,2.39,z],[x,.151,z+side*1.68],.019,net,3)
    }
    for(let j=1;j<=9;j++){
      f.box(0,2.39-j*.222,z+side*j*.166,5.04,.019,.021,net)
    }
    for(let i=-4;i<=4;i++){
      t.box(i*5.48,0,side*39.9,.129,4.74,.124,jade)
    }
    for(let i=0;i<4;i++)f.box(0,.34+i*1.412,side*39.85,43.84,.035,.036,net)
    for(let i=-1;i<=1;i++){
      const x=side*22.36,v=i*37
      m.rod([x,0,v],[x,16.12,v],.32,slate,6,.142)
      t.box(x,15.89,v,.436,1.21,3.86,iron)
      for(let n=-1;n<=1;n++)t.box(x-side*.244,15.984,v+1.28*n,.08,.929,1.19,lamp)
      t.box(x,16.942,v,1.189,.119,3.908,pv)
    }
    t.box(side*22.52,.07,0,.19,.657,77.81,jade)
    for(let j=-7;j<=7;j++)f.box(side*22.4,.09,j*5.091,.095,.507,4.97,j%2?ivory:paint(0xdcaf42))
  }
}

function practiceCourt(type:Sport):Draft{
  return (m,t,f)=>{
    const layers=[m,t,f],start=layers.map(g=>g.data.length)
    const [w,d]=type==='basketball'?[15,28]:type==='football'?[16,28]:[10.97,23.77]
    court(m,t,f,type,0,0,w,d,19.4,34.67)
    layers.forEach((g,i)=>g.place(0,0,0,.5*pi,1,start[i]))
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++)t.box(17.286*side,0,j*4.84,.116,3.4,.118,jade)
      t.box(17.286*side,3.327,0,.116,.126,19.45,jade)
      for(let j=0;j<5;j++)f.box(17.286*side,.31+j*.618,0,.045,.032,19.45,net)
      for(const z of [-9.67,9.67]){
        t.rod([15.86*side,0,z],[15.86*side,7.8,z],.143,silver,5,.094)
        t.box(15.86*side,7.67,z,1.76,.412,.299,courtLights)
      }
    }
    // Three portable seating rows along the upper terrace.
    for(const x of [-7,4])for(let j=0;j<3;j++){
      const y=.17+.293*j,z=8.07+j*.618
      t.box(x,.138,z,9.1,y,.62,base)
      t.box(x,y+.17,z,9.06,.081,.59,j===1?eggshell:jade)
    }
  }
}

const sand:Draft=(m,t,f)=>{
  m.box(0,.002,0,15.42,.12,33.4,stone(0xdec798))
  for(const side of [-1,1]){
    t.box(side*4,.124,0,.098,.026,16.101,paint(0x305276))
    t.box(0,.124,8*side,8.1,.026,.095,paint(0x305276))
    t.rod([5.1*side,0,0],[5.1*side,2.747,0],.104,eggshell)
    t.box(side*5.1,.09,0,.232,1.39,.231,paint(0x24635b))
    for(let i=0;i<8;i++)f.box(side*(.36+i*.6),1.58,0,.035,.98,.032,iron)
  }
  for(const side of [-1,1]){
    t.rod([6.68*side,0,10.2*side],[6.68*side,7.41,10.2*side],.159,iron,5,.111)
    t.box(6.68*side,7.232,10.2*side,1.15,.327,.391,courtLights)
  }
  for(let i=0;i<=6;i++)f.box(0,1.58+i*.15,0,10.2,.027,.029,iron)
  t.box(0,2.475,0,10.2,.083,.072,edge)
}

const swim:Draft=(m,t,f)=>{
  // Ten 2.5 m lanes. The buoy strings divide a single animated water
  // sheet, with the sprint zone and backstroke flags at both ends.
  m.box(0,.016,0,51.77,.093,26.77,tile(0xf4e7cb,.3))
  m.quad([-25,.135,-12.5],[-25,.135,12.5],[25,.135,12.5],[25,.135,-12.5],[8,0x109bb6,4,0],50,25)
  const red=paint(0xce493e),blue=paint(0x225a84),yellow=paint(0xf0c22f)
  for(let i=0;i<=10;i++){
    const z=-12.5+i*2.5
    t.rod([-20,.175,z],[20,.175,z],.11,i===0||i===10?jade:i>=4&&i<=6?yellow:blue,5)
    for(const side of [-1,1]){
      t.rod([20*side,.18,z],[25*side,.18,z],.12,red,5)
      if(i<10){
        f.box(25.49*side,.107,z+1.25,.532,.489,.513,ivory)
        f.box(25.46*side,.592,z+1.25,.64,.089,.64,blue)
      }
    }
  }
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      t.box(side*20,0,end*13.3,.087,3.44,.087,silver)
      t.rod([side*19,0,end*15.19],[side*19,8.36,end*15.19],.173,iron,5,.109)
      t.box(side*19,8.23,end*15.19,1.882,.487,.394,courtLights)
    }
    t.box(side*20,3.32,0,.05,.041,26.6,iron)
    for(let j=-21;j<=21;j++){
      const z=.608*j,x=side*20
      const a:Vec=[x,3.33,z-.281],b:Vec=[x+.04,2.961,z],c:Vec=[x,3.33,z+.281]
      const flag=[jade,yellow,red][(j+21)%3]
      f.triangle(a,b,c,flag);f.triangle(c,b,a,flag)
    }
    if(side===1)for(const z of [-14.86,14.86]){
      t.box(0,.03,z,56,.3,.28,ivory)
      t.box(0,1.03,z,56,.068,.082,silver)
      for(let i=-9;i<=9;i++)f.box(3*i,.26,z,.07,.8,.074,iron)
    }
    for(let j=-3;j<=3;j++){
      f.box(28.2*side,.021,j*3.05,1.42,.289,2.34,teak)
      f.box(28.2*side,.31,j*3.05,1.36,.082,2.18,eggshell)
    }
  }
}

const club:Draft=(m,t,f)=>{
  m.box(0,0,0,54,7.81,18.87,ivory)
  m.box(0,.07,0,54.53,3.49,19.37,peacock)
  m.box(0,4.54,0,54.17,1.88,19.08,peacock)
  for(let j=-8;j<=8;j++)for(const v of [-1,1]){
    t.box(j*3.21,0,v*9.78,.29,7.36,.48,eggshell)
    f.box(j*3.21,3.4,v*10.032,.208,.172,.081,pearl)
  }
  m.box(0,3.47,0,55.42,.38,20.87,ivory,0,true)
  // Barrel roof over the pool building. North-facing glass slots bring
  // daylight down between the solar strips.
  const arch=(j:number):[number,number]=>[j*1.795,8.076+3.425*(1-(j/6)**2)]
  for(let i=-6;i<6;i++){
    const [a,y]=arch(i),[b,h]=arch(i+1)
    const u:Vec=[-28.77,y,a],v:Vec=[28.77,y,a],p:Vec=[28.77,h,b],q:Vec=[-28.77,h,b]
    m.quad(u,q,p,v,i%4===0?peacock:eggshell,57.54,1.81)
    for(const side of [-1,1]){
      const x=26.96*side
      m.triangle([x,7.62,0],[x,side<0?y:h,side<0?a:b],[x,side<0?h:y,side<0?b:a],ivory)
    }
    if(i>0)t.quad([-24,y+.06,a],[-24,h+.06,b],[24,h+.06,b],[24,y+.06,a],pv,48,1.71)
    for(let j=-4;j<=4;j++)f.rod([6.93*j,y+.12,a],[6.93*j,h+.12,b],.196,eggshell)
  }
  t.box(0,7.47,0,56.5,.59,20.74,ivory,0,true)
  t.sign(0,6.502,9.82,12.56,1.268,screen(103,.694))
}

function gallery(width:number,depth:number):Draft{
  return (m,t,f)=>{
    m.box(0,.012,0,width,7.73,depth,ivory)
    m.box(0,.062,0,width+.23,3.75,depth+.191,peacock)
    m.box(0,4.357,0,width+.16,2.61,depth+.12,peacock)
    m.box(0,7.423,0,width+1.121,.366,depth+1.22,eggshell,0,true)
    const n=Math.round(width/4.37)
    for(let j=0;j<=n;j++){
      const x=(j/n-.5)*width
      for(const side of [-1,1]){
        const z=side*(depth*.5+.293)
        t.box(x,0,z,.34,7.423,.58,jade)
        if(j===n)continue
        if(j%3===0){
          const u=(j/n+.5/n-.5)*width
          t.sign(u,3.851,z,3.846,.688,screen([17,39,18,16][(j/3)%4],.81),side>0?0:pi)
        }
        f.box(x+.4,4.543,z,.168,2.51,.274,teak)
        f.box(x+.754,4.543,z,.168,2.51,.274,teak)
      }
    }
    for(const side of [-1,1]){
      t.box(0,3.627,side*(depth*.5+.65),width+1.03,.239,1.52,eggshell,0,true)
      t.box(0,3.561,side*(depth*.5+.923),width-.4,.057,.101,pearl)
      t.box(0,7.87,side*depth*.276,width-.71,.153,depth*.392,pv)
    }
  }
}

const gate:Draft=(m,t,f)=>{
  for(const x of [-6.47,0,6.47]){
    m.box(x,-1.293,0,1.64,8.71,2.351,slate)
    t.box(x,5.86,0,.823,.975,2.62,peacock)
    t.box(x,.72,0,.686,3.614,2.44,iron)
    f.box(x,.55,0,.729,.115,2.45,pearl)
  }
  m.box(0,4.487,0,15.53,1.184,2.631,ivory,0,true)
  for(const side of [-1,1]){
    t.sign(0,4.607,1.336*side,10.92,1.028,screen(103,.728),side>0?0:pi)
    t.box(0,4.412,side*1.235,15.364,.087,.096,pearl)
  }
  for(const x of [-4.81,-3.25,-1.71,1.71,3.25,4.81]){
    f.box(x,0,0,.167,.92,1.08,iron)
    f.box(x,.92,0,.15,.061,1.062,light(0x62c4ba,1.2,.32))
  }
}

export const centre:Draft=(m,t,f)=>{
  const layers:[Fabric,Fabric,Fabric]=[m,t,f]
  onTerrace(layers,fields.pitch,pitch,paint(0x1e7a50))
  onTerrace(layers,fields.stand,bleachers)
  onTerrace(layers,fields.court1,practiceCourt('basketball'))
  onTerrace(layers,fields.court2,practiceCourt('tennis'))
  onTerrace(layers,fields.court3,practiceCourt('tennis'))
  onTerrace(layers,fields.court4,practiceCourt('football'))
  onTerrace(layers,fields.shop,gallery(68,8.97))
  onTerrace(layers,fields.gym,gallery(34,12.07))
  onTerrace(layers,fields.sand,sand)
  onTerrace(layers,fields.pool,swim,tile(0x57a4b6,.44))
  onTerrace(layers,fields.club,club)
  onTerrace(layers,fields.gate,gate)
}
