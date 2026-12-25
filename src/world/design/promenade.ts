import {Fabric,type Vec,type Surface,stone,metal,iron,brass,tile,paint,light,ivory} from './fabric.ts'
import {keyAt} from '../network.ts'
import {bridges,railOpenings,shorePoint,walkStops} from '../promenade.ts'
import type {Relief} from '../geo.ts'

const border=stone(0x8f8a74,.6),walk=tile(0xb1a588,.68),timber=tile(0x9b7249,.29)
const petrol=metal(0x245053),ochre=metal(0xb45121,.61),line=light(0xffc671,1.17)
const lantern=light(0xffdc95,4.5,.164),guide=light(0xffaa4a,1.68,.185)
const stripe=paint(0x695e45)
export const walkRise=.15

export function promenade(m:Fabric,ground:Relief,id:number){
  const owns=(d:number)=>keyAt(...shorePoint(d,0))===id
  function at(d:number,s:number,h=0):Vec{
    const [x,z]=shorePoint(d,s)
    return [x,ground.at(x,z)+walkRise+h,z]
  }
  function panel(a:number,b:number,s:number,t:number,h:number,mat:Surface){
    m.quad(at(a,s,h),at(a,t,h),at(b,t,h),at(b,s,h),mat,t-s,b-a,s,a)
  }
  // An overhanging walkway keeps the shop doors connected to the street.
  // A second path on the east bank runs beside a permeable planting bed.
  for(let i=1;i<walkStops.length;i++){
    const a=walkStops[i-1],b=walkStops[i],center=(a+b)/2
    if(!owns(center))continue
    for(const side of [-1,1]){
      const s=side>0?3.825:-5.78,t=side>0?6.41:-9.74
      const x=Math.min(s,t),z=Math.max(s,t)
      panel(a,b,x,z,0,side>0?timber:walk)
      panel(a,b,x,x+.213,.012,border)
      panel(a,b,z-.216,z,.012,border)
      if(side===-1)panel(a,b,-6.41,-6.269,.011,stripe)
      const p=at(a,s),q=at(b,s),r=at(a,s,-.37),w=at(b,s,-.37)
      if(side>0)m.quad(p,q,w,r,iron)
      else m.quad(q,p,r,w,border)
      m.quad(at(a,x,-.369),at(b,x,-.369),at(b,z,-.369),at(a,z,-.369),iron)
      if(side>0&&i%2===1){
        m.rod(at(a,5.424,-2.42),at(a,5.424,-.31),.273,iron)
        m.rod(at(a,5.424,-1.59),at(a,4.08,-.335),.188,ochre)
      }
      if(railOpenings.some(([u,v])=>center>u&&center<v)){
        m.rod(at(a,s),at(a,s,1.091),.113,petrol)
        continue
      }
      m.rod(at(a,s,-.26),at(b,s,-.26),.079,line)
      m.rod(at(a,s),at(a,s,1.091),.113,petrol)
      m.rod(at(a,s,1.094),at(b,s,1.094),.108,petrol)
      m.rod(at(a,s,.561),at(b,s,.561),.046,brass)
      m.rod(at(a,s,.281),at(b,s,.281),.031,iron)
    }
    if(i%6===2&&bridges.every(d=>Math.abs(a-d)>7)&&Math.abs(a-645)>8){
      const s=-9.497
      const [x,y,z]=at(a,s)
      m.rod([x,y,z],[x,y+3.684,z],.173,petrol,6,.081)
      m.rod(at(a,s,3.194),at(a,s+1.368,3.989),.118,ochre)
      const [u,v,w]=at(a,s+1.117,3.78)
      const [cx,cz]=shorePoint(a+1,s+1.117)
      const angle=Math.atan2(cz-w,cx-u)
      m.box(u,v,w,.71,.084,.865,iron,angle,true)
      m.box(u,v-.084,w,.376,.11,.587,lantern,angle,true)
      m.rod(at(a,s,.568),at(a,s,.872),.214,brass)
      m.rod(at(a,s,.881),at(a,s,1.102),.177,guide)
      if(i%12===2){
        for(let j=0;j<4;j++){
          const [u,l,v]=at(a+2,-9.19-j*.133,.403)
          m.box(u,l,v,2.067,.079,.11,ochre,angle)
        }
        for(const d of [a+1.234,a+2.766]){
          const [u,l,v]=at(d,-9.39)
          m.box(u,l,v,.14,.414,.512,border,angle)
        }
      }
    }
  }
  for(const d of bridges){
    if(!owns(d))continue
    // Two outward-canted arches held together by a woven brace.
    const start=-5.83,end=3.94,n=18
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      const s=start+(end-start)*a,t=start+(end-start)*b
      panel(d-1.876,d+1.876,s,t,.033,walk)
      for(const sign of [-1,1]){
        const f=d+sign*1.849
        const arch=(k:number,h=0):Vec=>{
          const rise=4*Math.sqrt(k*(1-k))
          return at(f+sign*.135*rise,start+(end-start)*k,.317+rise+h)
        }
        m.rod(at(f,s,-.144),at(f,t,-.144),.369,petrol)
        m.rod(at(f,s,1.099),at(f,t,1.099),.098,brass)
        m.rod(at(f,s,.47),at(f,t,.47),.04,iron)
        if(i%2===0)m.rod(at(f,s,.035),at(f,s,1.097),.076,iron)
        m.rod(arch(a),arch(b),.266,ochre,6,.268,true)
        m.rod(arch(a,-.128),arch(b,-.128),.083,guide)
        if(i>0&&i%2===0)m.rod(arch(a),at(f,s,.16),.05,petrol)
        if(i>=3&&i<n-3&&i%2===1){
          const top=at(d,t,4.64-Math.abs(.5-b)*2.88)
          m.rod(arch(a),top,.122,i%4===1?ivory:brass)
          m.rod(arch(b),top,.081,petrol)
        }
      }
    }
    // Carry the underside across the open span.
    m.quad(at(d-1.853,start,-.218),at(d+1.853,start,-.218),
      at(d+1.853,end,-.218),at(d-1.853,end,-.218),iron)
  }
}
