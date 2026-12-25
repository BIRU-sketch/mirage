import {Fabric,iron,stone,metal,timber,paint,light,TAU,type Surface} from './fabric.ts'
import {random} from '../movement.ts'

const oak=timber(0xb18b64),side=timber(0xb18b64,true)
const wool=paint(0x5f686e),frame=metal(0x3c3e3f,.22)
const paper=stone(0xffeedd),led=light(0xffebc3,.94,.58)
const finishes=[0x314952,0x895040,0xad8340,0x9b3442,0x466750,0x314d77]

export function bookcase(m:Fabric,x:number,y:number,z:number,w:number,a:number,id:number,levels=6){
  const k=m.data.length,h=.088+levels*.346
  const material:Surface=[5,0xe3dac6,8,(id*7)%158]
  // Slim reveals and textured spines are kept even when a bookcase is
  // seen end-on. Both sides remain readable on freestanding shelves.
  m.box(0,0,0,w,.089,.713,frame)
  m.box(0,.088,0,w-.067,h-.088,.532,material)
  for(const sign of [-1,1])m.box((w-.072)*.5*sign,.052,0,.072,h-.018,.695,side)
  m.box(0,h,0,w+.043,.049,.724,oak,0,true)
  for(let j=1;j<levels;j++)m.box(0,.062+j*.346,0,w,.026,.641,oak,0,true)
  m.place(x,y,z,a,1,k)
}
export function chair(m:Fabric,x:number,y:number,z:number,a:number,hue=wool){
  const first=m.data.length
  m.box(0,.399,0,.474,.061,.454,hue,0,true)
  m.box(0,.527,-.209,.465,.327,.069,hue,0,true)
  for(const s of [-1,1]){
    for(const end of [-1,1])m.box(.193*s,.003,end*.173,.028,.396,.031,frame)
    m.box(.193*s,.338,0,.024,.045,.372,frame)
    m.box(.193*s,.394,-.189,.022,.288,.031,iron)
  }
  m.place(x,y,z,a,1,first)
}
export function table(m:Fabric,x:number,y:number,z:number,a:number,w:number,d:number,h=.749,material=oak){
  const first=m.data.length
  m.box(0,h-.061,0,w,.061,d,material,0,true)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    m.box(sx*(w*.5-.079),0,sz*(d*.5-.089),.056,h-.061,.056,frame)
  }
  m.place(x,y,z,a,1,first)
}
export function notebooks(m:Fabric,x:number,y:number,z:number,seed:number){
  const n=1+Math.floor(random(seed+134)*3)
  let h=y
  for(let j=0;j<n;j++){
    const ink=paint(finishes[Math.abs(Math.trunc(j+seed))%finishes.length])
    const a=(random(seed+j*575)-.5)*.394
    const tall=.026+.018*random(j+seed)
    const w=.218+random(seed+j*733)*.061
    m.box(x,h,z,w,tall,.289,ink,a)
    m.box(x,h+.004,z,w+.004,tall-.01,.292,paper,a)
    h+=tall
  }
}

export function readingLamp(m:Fabric,x:number,y:number,z:number,a:number){
  const k=m.data.length
  m.cylinder(0,0,0,.116,.027,7,iron)
  m.rod([0,.026,0],[0,.475,0],.039,iron)
  m.box(0,.425,0,.467,.086,.134,iron,0,true)
  m.box(0,.413,0,.439,.017,.122,led,0,true)
  m.place(x,y,z,a,1,k)
}

export function softSeat(m:Fabric,x:number,y:number,z:number,a:number,shade:Surface,h=.435){
  const k=m.data.length
  const rim=stone(0x323438)
  const n=10
  m.cylinder(0,0,0,.324,.077,n,rim)
  m.lathe(0,0,[[.286,.055],[.406,.091],[.406,h-.041],[.367,h],[.007,h+.007]],n,shade)
  m.place(x,y,z,a,1,k)
}
export function lampPole(m:Fabric,x:number,y:number,z:number){
  m.cylinder(x,y,z,.327,.052,12,iron)
  m.cylinder(x,y,z,.036,1.824,7,frame)
  m.lathe(x,z,[[.146,y+1.41],[.297,y+1.42],[.242,y+1.859],[.003,y+1.869]],14,light(0xffda93,1.71,.262))
}
export function curvedSofa(m:Fabric,x:number,y:number,z:number,a:number,r:number,shade:Surface,count=5){
  for(let i=0;i<count;i++){
    const t=a+(i-(count-1)*.5)*(.739/r)
    softSeat(m,x+r*Math.sin(t),y,z+r*Math.cos(t),TAU-t,shade)
  }
}
