import {Fabric,metal,stone,paint,iron,type Surface,type Vec} from './fabric.ts'
import {random} from '../movement.ts'
import {seat} from '../atHome.ts'
const coffee=paint(0x2a130a),espresso=paint(0x251c17)
const white=paint(0xf3eae0),copper=metal(0xa87432,.36),red=paint(0xb5281f)
const cedar=paint(0x714029),grass=paint(0x5e712c)
const legs:Surface=[10,0,0,0]

export function jebena(m:Fabric,x:number,y:number,z:number){
  const fired=metal(0x332320,.188)
  m.cylinder(x,y,z,.084,.073,9,cedar)
  const start=m.data.length
  m.lathe(0,0,[[.048,.026],[.096,.078],[.117,.141],[.108,.19],[.061,.228],
    [.033,.262],[.021,.36],[.026,.39],[.035,.399],[.031,.412],[.022,.412],[.019,.369]],12,fired)
  m.cylinder(0,.36,0,.021,.003,8,espresso)
  const spout:Vec=[-.143,.309,0]
  m.rod([-.066,.18,0],[-.103,.234,0],.034,fired,8,.023)
  m.rod([-.104,.228,0],spout,.024,fired,8,.013)
  let previous:Vec=[.026,.358,0]
  for(let i=1;i<=7;i++){
    const a=i*Math.PI/7
    const q:Vec=[.038+.088*Math.sin(a)+.037*i/7,.27+.085*Math.cos(a),0]
    m.rod(previous,q,.012,fired,5,.011)
    previous=q
  }
  m.place(x,y,z,.347,1,start)
}

export function buna(near:boolean){
  const m=new Fabric()
  // Low stools and the finely decorated box table (rekebot).
  for(const s of [-1,1]){
    const x=s*seat
    if(near){
      for(let i=0;i<3;i++){
        const a=i*2.094-.4,c=Math.cos(a),d=Math.sin(a)
        m.rod([x+c*.177,-.094,d*.177],[x+c*.11,.433,d*.11],.037,cedar,5,.047)
      }
      m.cylinder(x,.367,0,.121,.067,7,cedar)
      m.cylinder(x,.422,0,.234,.047,10,legs)
    }else m.cylinder(x,-.095,0,.173,.558,5,legs)
  }
  m.box(0,.045,.119,.74,.219,.537,espresso)
  m.box(0,.264,.119,.787,.036,.574,cedar)
  for(const k of [-1,1])m.box(k*.298,-.078,.119,.079,.167,.481,iron)
  if(!near){
    m.cylinder(.083,.301,.11,.105,.166,6,espresso)
    for(const x of [-.231,-.098,.27])m.cylinder(x,.301,.24,.056,.068,6,white)
    return m
  }
  for(const sign of [-1,1]){
    for(let i=-2;i<3;i++){
      const x=i*.139,y=.151,z=.119+sign*.269
      const front:Vec=[x,y+.074,z],low:Vec=[x,y-.074,z]
      const a:Vec=[x-.049*sign,y,z],b:Vec=[x+.049*sign,y,z]
      m.triangle(a,b,front,copper)
      m.triangle(b,a,low,copper)
    }
    m.box(0,.299,.119+sign*.277,.769,.026,.021,espresso)
  }
  for(let a=0;a<5;a++)for(let b=0;b<3;b++){
    if(a>2&&b<2)continue
    const x=(a-2)*.14,z=.114+(b-1)*.154
    m.cylinder(x,.302,z,.059,.008,8,white)
    m.lathe(x,z,[[.022,.309],[.028,.327],[.041,.374],[.035,.374],[.032,.356]],9,white)
    m.cylinder(x,.356,z,.033,.003,9,b===1&&a<2?coffee:white)
    m.cylinder(x,.352,z,.036,.007,9,red,white)
  }
  jebena(m,.203,.302,.05)
  for(let i=0;i<92;i++){
    const a=6.283*random(i+72),x=(random(i+12)-.5)*1.34,z=(random(i+132)-.5)*1.05
    const u=.177*Math.cos(a),v=.177*Math.sin(a)
    m.triangle([x-.014,.037,z],[x+u,.052,z+v],[x+.014,.037,z+.021],i%4?grass:paint(0x899039))
  }
  return m
}

const spice=[0x991f10,0xb53319,0xdc4c2a,0x691c13,0xbd2e17,0xb86b26]
export function berbere(near:boolean){
  const m=new Fabric()
  const canvas=stone(0xd4bc8f)
  m.box(0,-.096,0,2.32,.122,1.343,canvas)
  m.box(0,.025,0,2.15,.034,1.16,paint(0x9b311c))
  if(near){
    for(let i=0;i<656;i++){
      const x=(random(i+29)-.5)*2.067,z=(random(i+211)-.5)*1.061,angle=random(i+291)*6.283
      const c=Math.cos(angle),s=Math.sin(angle)
      const y=.053+.032*random(i+522)
      const hull=paint(spice[i%spice.length])
      const p=(u:number,v:number,h=0):Vec=>[x+c*u-s*v,y+h,z+s*u+c*v]
      const cap=p(-.026,0,.021),tip=p(.081,-.008,-.013)
      m.triangle(cap,tip,p(-.052,-.024),hull)
      m.triangle(p(-.052,.021),tip,cap,hull)
    }
  }
  m.cylinder(1.123,.033,.566,.194,.19,near?10:5,cedar)
  m.dome(1.123,.219,.566,.193,.094,red,near?9:5,2)
  return m
}
