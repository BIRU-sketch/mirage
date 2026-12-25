import {Fabric,stone,brass,silver,iron,ivory,metal,paint,timber,light,screen,rounded,rectangle,TAU,type Vec,type Surface} from './fabric.ts'
import {decor,walnut,parlourPlant,settee,picture} from './furnishings.ts'
import {chair,table,notebooks} from './joinery.ts'
import {slab,coreStairs} from './circulation.ts'
import {openings} from './access.ts'
import {floorPlate,type Venue} from '../venues.ts'

export const soft=light(0xffebc4,1.7,.593),task=light(0xfff8e6,1.61,.825)
export const bronze=metal(0xb8955d,.63),dark=metal(0x292a2c,.307)
const monitor=paint(0x273037)
export function deskKit(m:Fabric,x:number,y:number,z:number,a:number,seed:number){
  const start=m.data.length
  m.box(0,0,0,.224,.018,.168,dark)
  m.box(0,.016,0,.044,.278,.036,silver)
  m.box(0,.141,0,.534,.316,.061,iron,0,true)
  m.box(0,.159,.033,.502,.277,.012,monitor)
  m.box(-.028,.016,.27,.398,.023,.13,iron)
  m.box(.26,.001,.278,.068,.027,.098,dark)
  m.box(.221,.149,.041,.012,.009,.007,soft)
  for(let i=0;i<4;i++)m.box(-.087,.349-i*.034,.041,.224-.032*((i+seed)%3),.008,.006,paint(0x638a93))
  m.place(x,y,z,a,1,start)
}
export function counter(m:Fabric,x:number,y:number,z:number,w:number,a:number,face:Surface=ivory,cap:Surface=dark){
  const start=m.data.length
  m.box(0,0,0,w-.21,.16,.65,dark)
  m.box(0,.149,0,w-.04,.837,.84,face)
  m.box(0,.948,0,w+.064,.081,.938,cap,0,true)
  m.box(0,.16,.438,w-.076,.024,.041,soft)
  const n=Math.max(1,Math.floor(w/2.13))
  for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*w/n
    deskKit(m,u,1.03,.075,Math.PI,j)
    chair(m,u,0,-.815,0)
    if(j%2===0)notebooks(m,u+.591,1.03,.119,571+j)
  }
  m.place(x,y,z,a,1,start)
}
export function spot(m:Fabric,x:number,y:number,z:number,r=.082){
  m.cylinder(x,y-.059,z,r+.018,.059,7,dark)
  m.cylinder(x,y-.071,z,r,.026,7,soft)
  m.cap(rounded(x,z,r*1.45,r*1.45,.6*r,2),y-.073,soft,true)
}
export function hangingSign(m:Fabric,x:number,y:number,z:number,top:number,w:number,slot:number,a=0){
  const k=m.data.length
  m.box(0,y-.037,0,w+.087,w*.25+.074,.128,dark,0,true)
  for(const sign of [-1,1]){
    m.sign(0,y,sign*.067,w,w*.25,screen(slot,.54),sign>0?0:Math.PI)
    if(top-y>w*.25)m.rod([w*.366*sign,y+w*.25,0],[w*.366*sign,top,0],.037,iron)
  }
  m.place(x,0,z,a,1,k)
}

/** Fast architectural shell for one inhabited storey. The static level
 * beneath this trim remains solid while the dressings stream in. */
export function floorFinish(m:Fabric,v:Venue,i:number,mat:Surface,ceiling:Surface){
  const y=v.levels[i],top=(v.levels[i+1]??v.ceiling+.286)-y-.305
  if(!v.hall){
    slab(m,floorPlate(v,i),openings(v,i),.019,mat)
    const topFace=v.tower?.end&&i>=v.tower.podium?(i+1<v.levels.length?floorPlate(v,i+1):v.tower.end):floorPlate(v,i)
    slab(m,topFace,i===v.levels.length-1?[]:openings(v,i+1,i),top,ceiling,true)
    if(v.stair&&i<v.levels.length-1)coreStairs(m,v.stair,.018,(v.levels[i+1]??v.ceiling)-y,i===v.levels.length-2)
  }
  return top
}

/** Floor-number display with strokes set into a brass-edged reveal.
 * Used above doors and on permanent landing markers. */
const digits=[0x3f,6,0x5b,0x4f,0x66,0x6d,0x7d,7,0x7f,0x6f]
export function levelNumber(m:Fabric,x:number,y:number,z:number,value:number,a=0,size=1){
  const k=m.data.length
  const text=String(value).padStart(2,'0')
  m.box(0,0,0,.167+.142*text.length,.272,.027,dark)
  for(let j=0;j<text.length;j++){
    const x=(j-(text.length-1)*.5)*.142,bits=digits[Number(text[j])]
    const strokes=[[0,.229],[.049,.183],[.049,.09],[0,.043],[-.049,.09],[-.049,.183],[0,.136]]
    strokes.forEach(([u,h],b)=>{
      if(!(bits&(1<<b)))return
      const flat=b%3===0
      m.box(x+u,h-.008,.019,flat?.084:.025,flat?.022:.078,.014,soft)
    })
  }
  m.place(x,y,z,a,size,k)
}
function conference(m:Fabric,x:number,z:number,a:number){
  const start=m.data.length
  table(m,0,.021,0,0,5.814,1.697,.764,walnut)
  for(const side of [-1,1]){
    for(let j=-2;j<=2;j++){
      chair(m,j*1.093,.023,side*1.196,side===1?Math.PI:0,paint(0x673941))
      if(j%2===0)notebooks(m,j*1.093,.789,side*.48,521+j)
    }
    chair(m,3.29*side,.019,0,side*Math.PI/2)
    m.box(side*1.745,.789,0,.432,.018,.134,dark)
  }
  m.place(x,0,z,a,1,start)
}
export function officeRow(m:Fabric,x:number,z:number,n:number,span:number,a:number,finish:Surface=ivory){
  const start=m.data.length
  const s=span/n
  for(const side of [-1,1]){
    table(m,0,.019,side*.419,0,span,.806,.749,finish)
    for(let i=0;i<n;i++){
      const u=s*(i-(n-1)*.5)
      deskKit(m,u,.77,side*.309,side>0?0:Math.PI,i)
      chair(m,u,.021,side*1.171,side>0?Math.PI:0)
      if((i+side)%3===0)notebooks(m,u+.42,.768,side*.59,92+i)
    }
  }
  m.box(0,.758,0,span-.059,.437,.065,stone(0x7c8784))
  m.place(x,0,z,a,1,start)
}
export function rail(m:Fabric,x:number,z:number,u:number,v:number,y:number,h=1.101){
  const n=Math.ceil(Math.hypot(u-x,v-z)/1.78)
  for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n
    m.rod([a,y,b],[a,y+h,b],.052,silver,5)
  }
  for(const d of [.117,.462,.794,h])m.rod([x,y+d,z],[u,y+d,v],d===h?.083:.034,d===h?brass:silver,5)
}
export function office(m:Fabric,v:Venue,index:number){
  const floor=decor(5,.414,0xaea79b)
  const ceiling=floorFinish(m,v,index,floor,stone(0xede9e1))
  // Common 2057 office fit-out. Across all 47 intermediate levels only
  // the storeys close to the pilot are actually loaded.
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    m.box(9.524*j,ceiling-.081,6.9*k,.11,.081,4.49,task,0,true)
  }
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++)m.box(19.83*side,.005,i*7.044,.594,ceiling,.602,ivory)
    for(const k of [-1,1]){
      officeRow(m,side*11.83,k*10.193,5,9.66,0)
      parlourPlant(m,side*22.52,.02,k*12.389,.463)
    }
    officeRow(m,side*21.49,0,5,10.53,Math.PI*.5)
    m.box(side*5.53,0,0,.157,ceiling,8.173,walnut)
    picture(m,side*5.437,1.018,0,2.564,1.427,-side*Math.PI*.5)
    conference(m,0,side*10.18,0)
  }
  settee(m,0,.018,-3.821,3.25,0)
  settee(m,0,.018,3.821,3.25,Math.PI)
  if(v.car)levelNumber(m,v.car.x+v.car.w*.35,1.394,v.car.z+v.car.d/2+.057,index,0,1.063)
}
