import {
  Fabric,TAU,metal,stone,pane,paint,screen,iron,silver,light,tile,
  type Vec,type Surface,type Draft,
} from './fabric.ts'
import type {Relief} from '../geo.ts'

const white=metal(0xe9eae6,.39),glass=pane(0x256071,3.78,1),seam=metal(0x738486)
const green=paint(0x147556),red=paint(0xc23731),yellow=paint(0xf0c238)
const lamp=light(0xffe8c0,2.6,.02)
const cabin=pane(0x152e3a)
import {bole} from '../terminalPlan.ts'
export {bole}
const angle=bole.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export function airfield(x:number,z:number){
  return {x:bole.x+c*x-s*z,z:bole.z+s*x+c*z}
}
export const stands=[-264,-213,-162,-111,-60,-9,42,93,144,195,246]
export const lots=[-217,-204,-188]
export const bays=Array.from({length:64},(_,i)=>i*3.42-124)

// The terminal alignment follows the apron seen in T37PDK. The west end
// stays clear of the separately mapped, older domestic passenger building.
export function terminal(terrain:Relief):Draft{
  const height=(x:number,z:number)=>{
    const p=airfield(x,z)
    return terrain.at(p.x,p.z)-bole.y
  }
  return (m,t,f)=>{
    const apron=tile(0xaaa7a1,6)
    for(let x=-300;x<276;x+=12)for(let z=4;z<148;z+=12){
      const at=(a:number,b:number):Vec=>[a,height(a,b)+.094,b]
      m.quad(at(x,z),at(x,z+12),at(x+12,z+12),at(x+12,z),apron,12,12)
    }
    const wing=(cx:number,w:number,front:number,h:number,stride:number)=>{
      const d=18-front,mid=(18+front)*.5
      m.box(cx,-10,mid,w,h+10,d,glass)
      m.box(cx,h-2.4,mid,w+2.2,1,d+2,white)
      m.box(cx,5.1,mid,w+1.32,1.46,d+1.1,seam)
      const count=Math.round(w/stride)
      for(let i=0;i<count;i++){
        const x=cx-w*.5+(i+.5)*w/count,b=w/count*.5
        // Repeating pitched trusses, standing seams and a skylight strip.
        const z=front-9,top=h+.195*stride
        for(const k of [-1,1]){
          const edge=x+k*b
          const a:Vec=[edge,h,z],q:Vec=[edge,h,23],u:Vec=[x,top,z],v:Vec=[x,top,23]
          if(k<0){
            m.quad(a,q,v,u,white,b,d+14)
            t.quad(u,v,q,a,seam,b,d+14)
          }else{
            m.quad(u,v,q,a,white,b,d+14)
            t.quad(a,q,v,u,seam,b,d+14)
          }
          t.rod(a,u,.54,white)
          t.rod([x,h-.44,z],[edge,h-.44,z],.34,seam)
          t.rod([x,h-.44,z],[x+.58*b*k,top-stride*.112,z],.21,silver)
          t.rod([x,h-2,z+3.2],[edge,h-.3,z+.55],.37,silver)
          if(k===1)t.rod([edge,-6,z+4.6],[edge,h-.11,z+3],1.22,white,8)
          t.rod(a,q,.31,white)
          t.rod([x,h-.65,22],[edge,h-.22,22],.44,white)
          t.rod([edge,h-.22,21],[edge,-4,21],.92,silver,6)
          for(let j=1;j<=5;j++){
            const xx=x+b*k*j/6,yy=top+(h-top)*j/6
            f.rod([xx,yy,z],[xx,yy,23],.089,seam)
          }
        }
        t.rod([x,top,z],[x,top,23],1.18,glass)
        t.rod([x-b,h-.8,z],[x+b,h-.8,z],.18,lamp)
        f.box(x,6.82,front-.51,6.19,3.52,1.6,pane(0x24404b,3.52,1))
        f.box(x,10.3,front-1.45,10.8,.37,3.6,white)
      }
    }
    wing(-216,148,-55,20,14.8)
    wing(-46,192,-102,26,19.2)
    wing(128,156,-72,21,15.6)
    wing(238,64,-42,16,16)
    for(const k of [-1,1]){
      const z=k<0?-113.3:23.25
      const y=k<0?16:13.3
      m.box(-46,y,z,89.4,7.3,.45,iron,0,true)
      for(let i=0;i<4;i++){
        const w=i%2===0?38:50
        const x=i%2===0?-25:19
        m.sign(-46+x*k,y+(i<2?3.63:.17),z+.26*k,w,3.51,screen(44+i,.96),k<0?Math.PI:0)
      }
      for(let i=-4;i<=4;i++)t.rod([-46+i*9.6,y+4,z],[-46+i*9.6,y+9,z-k*5],.31,iron)
    }
    // Elevated drop-off lanes and shelter on the city-facing side.
    t.box(-46,5.94,-112,204,1.05,18,stone(0xa29e95),0,true)
    for(const z of [-119.45,-106.5]){
      t.box(-46,6.95,z,205,.8,.37,silver)
      for(let x=-144;x<56;x+=11)t.cylinder(x,-6,z,1,12,8,white)
    }
    for(const x of [-120,-46,28]){
      t.cylinder(x,7,-119,.115,8.6,7,silver)
      t.flag(x,13.65,-119,3.35)
    }
    // Public arrivals court. The parking aisles follow the service lanes
    // immediately north of the main entrance, with canopies for shade.
    const pavement=stone(0x6c7173,.93),rail=metal(0xa3a5a1),cell=pane(0x182c41,1.1,2)
    for(let x=-156;x<132;x+=8)for(let z=-234;z< -106;z+=8){
      const at=(x:number,z:number):Vec=>[x,height(x,z)+.064,z]
      t.quad(at(x,z),at(x,z+8),at(x+8,z+8),at(x+8,z),z>-144?apron:pavement,8,8)
    }
    for(const z of lots)for(const [i,x] of bays.entries()){
      if(i%16===0||i%16===1)continue
      const h=height(x,z)
      f.rod([x,h+.15,z-2.8],[x,h+.15,z+2.8],.153,white)
      if(z===-204)continue
      if(i%2===0){
        t.rod([x,h-.2,z],[x,h+3.28,z],.206,rail)
        const a:Vec=[x,h+3,z-2.8],b:Vec=[x,h+3.72,z+2.8]
        const p=x+6.82,q=height(p,z)
        const d:Vec=[p,q+3,z-2.8],e:Vec=[p,q+3.72,z+2.8]
        t.quad(a,b,e,d,cell,6.82,5.6)
        t.quad(d,e,b,a,rail,6.82,5.6)
        t.rod(b,e,.167,rail)
        t.rod(a,d,.14,lamp)
      }
    }
    for(const z of [-168,-232]){
      for(let i=0;i<=9;i++){
        const x=-118+i*24,h=height(x,z)
        t.rod([x,h-1,z],[x,h+10.8,z],.29,seam,6,.131)
        for(const k of [-1,1]){
          t.rod([x,h+10,z],[x,h+10.8,z+2*k],.1,seam)
          t.box(x,h+10.7,z+2*k,.44,.143,1.03,lamp)
        }
        if(i%3===0){
          t.cylinder(x,h-.3,z,1.4,1.1,12,white)
          t.dome(x,h+.8,z,1.43,.98,paint(0x395036),9,3)
        }
      }
    }
    for(const k of [-1,1]){
      let previous=0
      for(let j=0;j<12;j++){
        const x=-46+k*(102+6*j),p=x+6*k
        const y=j===0?6.99:previous
        previous=7+(height(p,-112)+.13-7)*(j+1)/12
        const l:Vec=[x,y,-120],r:Vec=[x,y,-104],u:Vec=[p,previous,-120],v:Vec=[p,previous,-104]
        if(k===1)t.quad(l,r,v,u,pavement,16,6)
        else t.quad(u,v,r,l,pavement,16,6)
        t.rod(l,u,.54,rail)
        t.rod(r,v,.54,rail)
        if(j%2===1)t.box(x,height(x,-112)-2,-112,.81,Math.max(1,y-height(x,-112)+2),13,rail)
      }
    }
    for(const [j,x] of stands.entries()){
      const deck=7.5
      m.box(x,deck-1.46,28,3.4,3.2,21,glass,0,true)
      m.box(x,deck+1.7,28,3.9,.29,21.22,silver)
      t.rod([x,deck,38],[x-5.3,5.19,48],3.6,white,8)
      t.cylinder(x,-3,38,.93,10.69,8,seam)
      t.cylinder(x,5.11,38,2.68,4.75,10,white)
      t.box(x-5.1,3.55,48,3.78,3.28,3.6,iron,0,true)
      t.box(x,14.3,19,5,.46,.32,lamp)
      t.box(x,10,38,6.91,1.82,.4,iron)
      t.sign(x,10.07,38.24,6.72,1.64,screen(48+j,.86))
      for(let z=45;z<138;z+=6){
        const y=height(x-8,z)+.21
        t.rod([x-8,y,z],[x-8,height(x-8,z+6)+.21,z+6],.29,yellow)
      }
      f.box(x+8,height(x+8,63),63,3.18,2.85,7.19,white)
      f.box(x+8,height(x+8,63)+1.57,63,3.26,.7,7.25,green)
    }
  }
}

// Original fictional airframe. Longitudinal profiles run from the tail
// to the cockpit along +X. One instanced mesh serves all aircraft.
export function jet(){
  const m=new Fabric()
  const profile=[
    [-23,5,.14],[-20,4.82,.85],[-14,4.31,1.68],[-10,4.13,2.03],
    [14,4.13,2.03],[17.6,4,1.7],[19.1,3.74,1.18],[20.5,3.64,.59],[21,3.63,.15],
  ]
  const sections=profile.map(([x,y,r])=>Array.from({length:16},(_,j):Vec=>{
    const a=TAU*j/16
    return [x,y+r*Math.cos(a),r*Math.sin(a)]
  }))
  for(let i=0;i<sections.length-1;i++){
    const a=sections[i],b=sections[i+1]
    for(let j=0;j<16;j++){
      const k=(j+1)%16
      m.quad(a[j],a[k],b[k],b[j],i===5&&[1,2,13,14].includes(j)?cabin:j>=6&&j<10?metal(0xb6c1bf):white)
    }
  }
  // Positive and negative faces of the fins and swept wings.
  const foil=(a:Vec,b:Vec,d:Vec,e:Vec,mat:Surface)=>{
    m.quad(a,b,d,e,mat)
    m.quad(e,d,b,a,mat)
  }
  foil([-21,5,0],[-23,13.7,0],[-20,13.7,0],[-11.6,5,0],green)
  foil([-21.8,10,0],[-22.1,11.4,0],[-18.2,11.8,0],[-16.7,10.29,0],yellow)
  foil([-22.1,11.4,0],[-22.7,13.7,0],[-20,13.7,0],[-18.2,11.8,0],red)
  for(const k of [-1,1]){
    foil([5,3.24,k],[-6.5,3.34,k],[-10.72,5,19*k],[-9.33,5,19*k],silver)
    foil([-9.33,5,19*k],[-10.72,5,19*k],[-11.7,6.89,19.58*k],[-10.94,6.89,19.58*k],green)
    foil([-15.53,4.43,k*.71],[-20.57,4.63,k*.71],[-22,5.89,k*7.56],[-20.34,5.89,k*7.56],silver)
    for(let i=0;i<27;i++)m.box(i*.83-8,4.46,1.974*k,.34,.46,.104,cabin)
    for(const x of [-9.35,14.53])m.box(x,3.7,1.94*k,.93,1.7,.085,metal(0xc7cfca))
    m.box(2,3.68,k*1.982,22,.18,.056,green)
    const z=k*6.31
    m.box(.82,2.31,z,4.4,1.59,.65,white)
    m.rod([-.82,2.23,z],[3.83,2.23,z],2.95,white,14,2.56,true)
    m.rod([3.83,2.23,z],[4,2.23,z],2.46,iron,14,2.45,true)
    m.rod([4,2.23,z],[4.11,2.23,z],.51,silver,10,.23,true)
    m.rod([-.82,2.23,z],[-2,2.23,z],2.04,seam,12,1.64,true)
    m.box(-2.7,.54,k*2.49,.42,2.5,.45,iron)
    m.rod([-2.7,.57,k*2],[-2.7,.57,k*3],1.15,iron,9,1.15,true)
    m.box(-10.63,6.83,k*19.5,.32,.21,.26,light(k<0?0xf42e20:0x0de877,4,.52))
  }
  m.box(14,.36,0,.38,2.52,.37,seam)
  m.rod([14,.41,-.39],[14,.41,.39],.86,iron,8,.86,true)
  return m
}

