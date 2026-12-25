import {churchSite,raguelEnclosure,mosquePoint} from '../merkato.ts'
import {type Relief,radians} from '../geo.ts'
import {Fabric,type Draft,TAU,brass,metal,stone,tile,pane,ivory,pearl,paint,type Vec} from './fabric.ts'
import {arch,cross} from './heritage.ts'
import {drape,fence} from './landscape.ts'
import {random} from '../movement.ts'

const travertine=stone(0xd7c9a9,.36),ochre=stone(0xe8c082),lime=stone(0xeee4cd)
const basalt=stone(0x827564,.326),sand=stone(0x9f8b74,.63)
const slate=metal(0x45525b,.26),silver=metal(0xb4bbb8,.412),copper=metal(0x836443,.51)
const glass=pane(0x2f3c48,2.35),wood=paint(0x543421,4)

function drum(m:Fabric,t:Fabric,f:Fabric,x:number,y:number,z:number,r:number,h:number,n:number){
  m.cylinder(x,y,z,r,h,n,ochre)
  m.cylinder(x,y+h-.26,z,r*1.07,.36,n,lime)
  m.dome(x,y+h,z,r*1.038,r*1.105,silver,n*2,7)
  const a=new Fabric()
  arch(a,0,0,r*Math.cos(Math.PI/n)-.062,r*(n===8?.363:.196),h*.666,travertine,glass,r*.026,6)
  for(let j=0;j<n;j++){
    const b=(j+.5)*TAU/n
    t.copy(a,x,y+.17*h,z,b)
    const p=(i:number):Vec=>[x+Math.cos(b)*r*1.04*Math.cos(TAU*i/28),y+h+r*1.115*Math.sin(TAU*i/28),z+Math.sin(b)*r*1.04*Math.cos(TAU*i/28)]
    for(let k=0;k<7;k++)f.rod(p(k),p(k+1),r*.017,slate)
  }
}

export function raguel(terrain:Relief):Draft{
  return (m,t,f)=>{
    m.box(0,-4,0,16.47,15.947,26.85,travertine)
    m.box(0,11.924,0,16.83,.55,27.1,basalt,0,true)
    m.box(0,12.465,0,16.488,.67,26.82,lime)
    for(const side of [-1,1]){
      m.box(side*9.36,-3,-7.42,4.66,14.6,4.99,travertine)
      m.box(side*9.36,11.6,-7.42,5.01,.66,5.42,lime,0,true)
      t.box(side*5.82,-.36,13.567,4.19,11.98,.339,sand)
      arch(t,side*5.82,.201,13.893,2.392,7.58,ivory,glass,.249)
      for(let k=0;k<3;k++)f.box(side*5.82-.66+k*.66,.544,14.19,.084,6.662,.116,slate)
      for(let k=0;k<7;k++)f.box(side*5.82,.619+k*.929,14.197,2.281,.064,.126,copper)
      const wing=new Fabric()
      for(let j=0;j<5;j++)arch(wing,j*4.42-9,.89,8.361,1.81,7.27,basalt,glass,.164,7)
      t.copy(wing,0,0,0,side*Math.PI*.5)
      t.box(side*8.34,10.89,0,.462,.681,26.85,lime)
    }
    drum(m,t,f,0,13,-1.66,6.13,3.864,16)
    drum(t,f,f,0,23.45,-1.66,1.079,1.891,8)
    cross(t,0,26.36,-1.66,2.14)
    // West belfry. Open loggia on two levels and a separate domed crown.
    m.box(0,-4,12.6,6.259,17.82,4.597,basalt)
    t.box(0,0,14.947,4.609,7.309,.784,travertine)
    arch(t,0,.12,15.42,3.181,6.25,basalt,wood,.195)
    for(let j=-1;j<2;j++){
      t.box(j*1.19,9.49,14.996,.967,1.858,.14,glass)
      f.box(j*1.19,1.31,15.62,.911,3.66,.114,copper)
      f.box(j*1.19,5.03,15.612,.98,.52,.12,brass)
    }
    t.box(0,7.51,15.051,3.63,1.299,.147,ivory)
    for(let j=0;j<2;j++){
      const h=13.74+j*5.54,w=4.907-j*.961
      m.box(0,h,12.622,w+.79,.586,w+.79,travertine,0,true)
      m.box(0,h+.581,12.622,w+.584,.221,w+.579,copper)
      for(let i=0;i<4;i++){
        const side=new Fabric()
        side.box(w*.459,h+.773,w*.459,.669,4.84,.669,ochre)
        side.box(0,h+.773,w*.45,.315,4.84,.362,lime)
        side.box(0,h+5.059,w*.45,w,.558,.578,ochre)
        m.copy(side,0,0,12.622,i*TAU/4)
      }
      t.rod([0,h+5.73,12.622],[0,h+3.374,12.622],.113,copper,5)
      t.lathe(0,12.622,[[.835,h+2.13],[.549,h+2.418],[.403,h+3.195],[.189,h+3.38]],10,copper)
      t.dome(0,h+2.085,12.622,.11,.22,brass,8,3,true)
    }
    m.box(0,24.821,12.622,4.56,.428,4.56,ivory,0,true)
    drum(m,t,f,0,25.18,12.622,1.95,3.72,8)
    cross(t,0,30.92,12.622,2.46)
    for(let j=0;j<6;j++)t.box(0,-2,15.943+j*.416,7.42,2.1-j*.185,.424,lime)
    for(const s of [-1,1]){
      t.box(s*2.85,-.88,16.2,.423,2,.44,basalt)
      t.dome(s*2.85,1.11,16.2,.236,.339,pearl,8,3,true)
    }
    const [x,y,z,a]=churchSite
    for(const g of [m,t,f]){
      g.place(x,y,z,a*radians+Math.PI*.5)
      g.wash()
    }
    drape(m,terrain,raguelEnclosure,tile(0xa99d88,1.11),.12)
    fence(t,f,terrain,[...raguelEnclosure.slice(0,3),[-2183,-5738]],sand,lime,slate,1.925,4.87)
    fence(t,f,terrain,[[-2194,-5731],raguelEnclosure[3],raguelEnclosure[0]],sand,lime,slate,1.925,4.87)
  }
}

export function merkatoTrees(terrain:Relief){
  const data:number[]=[]
  function point(x:number,z:number,i:number){
    data.push(x,terrain.at(x,z)+.15,z,Math.floor(14+random(i)*17)*4+(i%4))
  }
  for(let i=0;i<7;i++)point(...mosquePoint(-67+2.65*i,13.5*i-5),i)
  for(let i=0;i<6;i++)point(...mosquePoint(-48+9.7*i,84+random(i)*6),i+21)
  for(let j=0;j<4;j++){
    const [x,z]=raguelEnclosure[j],[u,v]=raguelEnclosure[(j+1)%4]
    for(let i=0;i<8;i++){
      const k=i/8
      const dx=(1-k)*x+k*u,dz=(1-k)*z+k*v
      point(dx*.87+churchSite[0]*.13,dz*.87+churchSite[2]*.13,j*31+i)
    }
  }
  return new Float32Array(data)
}

