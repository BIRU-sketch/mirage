import {Fabric,ivory,metal,paint,silver,stone} from './fabric.ts'
import {crystal} from './exhibition.ts'
import {carve} from './openings.ts'
import type {Venue} from '../venues.ts'

const pearl=metal(0xdce2dd,.306),stripe=metal(0x839093,.437),dark=paint(0x313846)
const sill=stone(0xbebbb1)
export function glazing(m:Fabric,v:Venue,i:number,h:number){
  const from=m.indices.length
  for(const s of [-1,1]){
    m.box(95.761*s,0,0,.221,h+.025,119.92,ivory)
    m.box(95.574*s,.013,0,.157,.438,119.843,stripe)
    const z=59.71*s
    m.box(0,0,z,191.663,.271,.284,sill)
    const x=95.837
    m.quad([-x,.259,z],[-x,h,z],[x,h,z],[x,.259,z],crystal,2*x,h)
    m.box(0,.249,z,191.762,.117,.219,stripe)
    if(i)for(let j=1;j<=5;j++)m.box(0,j*h/5-.141,z,191.631,.179,.313,pearl,0,true)
    for(let j=-25;j<=25;j++){
      const u=j*3.823
      const span=j%5===0?.268:.122
      m.box(u,.049,z,span,h-.036,.387,pearl)
      if(i&&j%4===3)m.rod([u,0,z-s*.13],[u+4.248,h,z-s*.566],.484,pearl,6)
    }
    if(i)for(let j=0;j<5;j++){
      m.box(95.591*s,j*3.507+.747,0,.141,.091,119.467,stripe)
    }
  }
  for(const e of v.entries){
    if(Math.abs((e.y??0)-v.levels[i])>.046)continue
    carve(m,{x:e.x,z:e.z,w:e.w,h:e.h+.062,d:e.d+.658,a:e.a??0,y:-.056},from)
  }
}
export function balcony(m:Fabric){
  function rail(x:number,z:number,w:number,a:number){
    const from=m.data.length
    m.box(0,.046,0,w,.139,.152,stripe)
    m.box(0,1.115,0,w,.087,.113,silver,0,true)
    m.quad([-w/2,.139,0],[-w/2,1.142,0],[w/2,1.142,0],[w/2,.139,0],crystal,w,1)
    const n=Math.ceil(w/2.206)
    for(let k=0;k<=n;k++)m.box((k/n-.5)*w,.036,0,.044,1.128,.057,dark)
    m.place(x,.016,z,a,1,from)
  }
  rail(0,6.736,15.39,0)
  for(const s of [-1,1]){
    rail(s*7.671,14.214,14.951,Math.PI/2)
    rail(s*6.035,21.71,3.26,0)
  }
  rail(0,21.71,.981,0)
}
