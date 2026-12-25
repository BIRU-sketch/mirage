import {type Tower} from '../towerPlan.ts'
import {floorPlate} from '../venues.ts'
import {Fabric,light,metal,paint,tile,stone,brass,screen,type Surface,type XZ} from './fabric.ts'
import {graphite,opal,carrara,swatch,oak,travertine,walnut,cloth,flax,lightTray,mat,sectional,nestingTables,ringLamp} from './contemporary.ts'
import {floorFinish,levelNumber,officeRow,deskKit,spot} from './offices.ts'
import {carve} from './openings.ts'
import {skin} from './glazing.ts'
import {crystal} from './exhibition.ts'
import {parlourPlant,decor} from './furnishings.ts'
import {chair,table,notebooks} from './joinery.ts'
import {inside} from '../geo.ts'

const floor=tile(0xafa9a3,1.116),dove=paint(0xeeeae4)
const black=metal(0x24272c,.292)
export const paper=paint(0xf7f5f0)
const officeCarpet=swatch(9,1.21,0xb6bac0)

export function towerFinish(m:Fabric,v:Tower,i:number){
  const {tower:t,stair:s,car:c}=v
  const trim=metal(t.metal,.523),special=i===v.levels.length-1
  const mat=i===0?[carrara,swatch(6,2.394,0xc8c8cb),travertine,swatch(6,1.713,0xe6e7e2),floor,swatch(7,2.3),carrara][t.seed%7]:
    t.use==='mall'?(i<4?carrara:i<7?oak:swatch(9,1.415,0x62485a)):
    t.use==='conference'?(i>=5?swatch(9,1.623,0x906a75):travertine):
    special?oak:i<t.podium?travertine:i%4===0?oak:i%3===0?swatch(7,2.078,0xd9d2c9):officeCarpet
  const h=floorFinish(m,v,i,mat,dove)
  const outline=floorPlate(v,i)
  const head=t.end&&i>=t.podium?(i+1<v.levels.length?floorPlate(v,i+1):t.end):undefined
  skin(m,v,i,h,graphite)
  // Windows are one-sided on the street, with a clear pane and vertical
  // structure inside. Skip mullions across all doors, including side gates.
  const gaps=v.entries.filter(g=>Math.abs((g.y??0)-v.levels[i])<.08)
  const start=m.indices.length
  for(let j=0;j<outline.length;j++){
    const [x,z]=outline[j],[u,r]=outline[(j+1)%outline.length]
    const n=Math.max(1,Math.round(Math.hypot(u-x,r-z)/2.479))
    const a=Math.atan2(r-z,u-x)
    for(let b=0;b<n;b++){
      const q=x+(u-x)*b/n,k=z+(r-z)*b/n
      if(gaps.some(g=>Math.hypot(g.x-q,g.z-k)<g.w*.5+.522))continue
      if(head){
        const [l,r]=head[j],[o,d]=head[(j+1)%head.length]
        m.rod([q,0,k],[l+(o-l)*b/n,h+.093,r+(d-r)*b/n],.167,graphite)
      }else m.box(q,0,k,.102,h,.192,graphite,a)
    }
    if(i&&!head&&Math.hypot(u-x,r-z)>.644){
      m.box((x+u)*.5,.008,(z+r)*.5,Math.hypot(u-x,r-z)+.047,.397,.154,dove,a)
      m.box((x+u)*.5,.404,(z+r)*.5,Math.hypot(u-x,r-z)+.057,.047,.184,graphite,a)
    }
  }
  if(i)for(const g of gaps)carve(m,{...g,y:-.023,a:g.a??0},start)
  // Wrap each lift landing in its tower finish. No decoration crosses
  // the moving door leaves or the call area.
  const face=c.z+c.d*.5
  for(const side of [-1,1]){
    m.box(c.x+side*(c.w*.5+.064),0,c.z,.148,h,c.d+.053,trim)
    m.box(c.x+side*(c.w*.5+.027),.131,face+.053,.026,h-.376,.055,opal,0,true)
  }
  m.box(c.x,2.393,face+.021,c.w,h-2.389,.139,graphite)
  const w=Math.min(1.43,(h-2.47)*3.57)
  if(w>.31)m.sign(c.x,2.45,face+.097,w,w*.25,screen(285,.61))
  levelNumber(m,c.x+c.w*.496,1.549,face+.075,i,0,.836)
  if(t.project!==undefined){
    const g=Math.min(1.438,c.w*.568)
    for(const s of [-1,1])m.box(c.x+(g*.5+.034)*s,.018,face+.018,.071,2.381,.072,trim)
    m.box(c.x+c.w*.398,.933,face+.045,.14,.301,.054,black)
    for(const y of [1.019,1.148])m.box(c.x+c.w*.398,y,face+.079,.048,.045,.021,opal)
  }
  const mark=i===v.levels.length-1?-1:1
  const x=s.x-s.w*.5-.163,z=s.z+mark*(s.d*.5-.15)
  m.box(x,.017,z,.173,h,.139,trim)
  const ledge=Math.min(2.23,h-.402)
  m.box(x,ledge,z,1.074,.307,.154,black,0,true)
  m.sign(x,ledge+.022,z+.084,1.033,.258,screen(286,.56))
  m.sign(x,ledge+.022,z-.084,1.033,.258,screen(286,.56),Math.PI)
  return h
}

export type Suite={x:number,z:number,w:number,d:number}
const clear=(a:Suite,b:Suite,gap:number)=>Math.abs(a.x-b.x)>(a.w+b.w)*.5+gap||Math.abs(a.z-b.z)>(a.d+b.d)*.5+gap
export function floorBounds(points:XZ[]){
  const us=points.map(p=>p[0]),vs=points.map(p=>p[1])
  const l=Math.min(...us),r=Math.max(...us),b=Math.min(...vs),f=Math.max(...vs)
  return {x:(l+r)/2,z:(b+f)/2,w:r-l,d:f-b,l,r,b,f}
}

/** Aisles stay between these modules and a protected path at the
 * service core. Fit to the actual current floor, including setbacks. */
export function bays(v:Tower,i:number,small=false){
  const plate=floorPlate(v,i),{x,z,w,d}=floorBounds(plate)
  const {car,stair}=v
  const limits=[{...car,z:car.z+.76,d:car.d+1.794},{...stair,d:stair.d+3.264,w:stair.w+.54}]
  const cols=Math.max(1,Math.floor(w/(small?6.47:8.92))),rows=Math.max(1,Math.floor(d/(small?5.03:6.632)))
  const slots:Suite[]=[]
  const fits=(r:Suite)=>{
    if(limits.some(g=>!clear(r,g,.66)))return false
    for(const u of [-.5,0,.5])for(const t of [-.5,0,.5])if(!inside(r.x+r.w*u,r.z+r.d*t,plate))return false
    return true
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const a=x+w*((k+.5)/cols-.5),b=z+d*((j+.5)/rows-.5)
    for(const [dx,dz] of [[0,0],[.79,0],[-.79,0],[0,.849],[0,-.849]]){
      const suite={x:a+dx,z:b+dz,w:Math.min(9.471,w/cols-1.82-2*Math.abs(dx)),d:Math.min(6.211,d/rows-1.61-2*Math.abs(dz))}
      if(suite.w>=3.176&&suite.d>=3.179&&fits(suite)){slots.push(suite);break}
    }
  }
  return slots
}

export function meeting(m:Fabric,r:Suite,h:number,accent:Surface,glazed=false){
  const {x,z,w,d}=r,span=Math.min(w-1.242,6.147),n=Math.max(2,Math.round(span/1.297))
  table(m,x,.019,z,0,span,1.28,.759,walnut)
  for(let j=0;j<n;j++)for(const side of [-1,1]){
    const q=x+span*((j+.5)/n-.5)
    chair(m,q,.019,z+side*.941,side>0?Math.PI:0,accent)
    if((j+side)%2===0)notebooks(m,q,.78,z+side*.461,617+j+side)
  }
  if(glazed&&d>4.358){
    m.box(x,.022,z-d*.5,w,h,.088,crystal)
    for(const s of [-1,1]){
      m.box(x+s*w*.5,.022,z,.053,h,d,crystal)
      for(const k of [-1,1])m.box(x+s*w*.5,0,z+k*d*.5,.095,h,.087,graphite)
    }
    m.box(x,.732,z-d*.5+.079,2.472,1.473,.094,black)
    m.sign(x,.809,z-d*.5+.134,2.339,1.311,swatch(13))
  }
  m.box(x,h-.204,z,span*.813,.092,.107,opal,0,true)
}

export function rest(m:Fabric,r:Suite,h:number,colour:number,id:number){
  const {x,z,w,d}=r
  mat(m,x,.034,z,w*.874,d*.897,id%4)
  const width=Math.min(w-1.04,3.542)
  sectional(m,x,.034,z-d*.5+.589,width,0,flax,cloth(colour))
  nestingTables(m,x,.036,z+.086,.079,id)
  if(d>4.432)sectional(m,x,.034,z+d*.5-.589,width,Math.PI,cloth(colour),flax)
  if(w>4.115)parlourPlant(m,x+w*.5-.255,.02,z-d*.5+.606,.245)
  ringLamp(m,x,h-.592,z,Math.min(w*.177,.821),h)
}

export function workFloor(m:Fabric,v:Tower,i:number,h:number){
  const t=v.tower,top=i===v.levels.length-1
  const {x,z,w,d}=floorBounds(floorPlate(v,i)),shade=cloth(t.accent)
  const slots=bays(v,i)
  const limit=top?6:8
  for(let j=0;j<slots.length&&j<limit;j++){
    const slot=slots[j],n=(i*13+t.seed*7+j)
    if(top||n%6===0){
      if(j%3===0&&slot.w>4.415)meeting(m,slot,h,shade,!top)
      else rest(m,slot,h,t.accent,n)
    }else if(n%5===1&&slot.w>4.161)meeting(m,slot,h,shade,true)
    else{
      const count=Math.max(1,Math.floor(slot.w/1.78))
      officeRow(m,slot.x,slot.z,count,slot.w-.634,0,n%2?oak:paper)
      m.box(slot.x,h-.135,slot.z,slot.w*.752,.083,.107,opal,0,true)
    }
  }
  if(slots.length===0){
    // Narrow crowns use a compact desk and the central observation aisle.
    const pos=smallDesk(v,i)
    if(pos){
      table(m,pos.x,.02,pos.z,0,1.787,.732,.75,oak)
      deskKit(m,pos.x,.774,pos.z,0,i)
      chair(m,pos.x,.023,pos.z+.68,Math.PI,shade)
    }
  }
  const plate=floorPlate(v,i)
  for(let a=-2;a<=2;a++)for(const b of [-1,1]){
    const u=x+w*.183*a,k=z+d*.329*b
    if(inside(u,k,plate))spot(m,u,h,k,.067)
  }
}
function smallDesk(v:Tower,i:number){
  const p=floorPlate(v,i),b=floorBounds(p)
  for(let z=b.b+1.53;z<b.f-1.36;z+=1.71)for(let x=b.l+1.83;x<b.r-1.666;x+=2.039){
    const r={x,z,w:2.16,d:2.114}
    if(clear(r,v.car,1.476)&&clear(r,v.stair,1.481)&&[-1,1].every(a=>[-1,1].every(s=>inside(x+1.16*a,z+1.147*s,p))))return r
  }
}
