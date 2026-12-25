import {isEntrance} from '../doorways.ts'
import type {Relief} from '../geo.ts'
import {Verge,type Edges,type Border} from '../edges.ts'
import {random} from '../movement.ts'
import {Fabric,stone,metal,grass,paint,iron,type Vec,type Surface} from './fabric.ts'

const face=[stone(0x81796e,.297),stone(0xa47152,.16),stone(0xd5c6a4),stone(0xc8c6ac),stone(0x676360,.271),stone(0xb18f6e,.405)]
const base=[stone(0x615f58,.252),stone(0x786f60,.33),stone(0x69635f,.29)]
const mortar=stone(0xb2a28a),sand=stone(0xdac79d),concrete=stone(0xa9a295)
const rails=[iron,metal(0x30574c,.31),metal(0x585046,.3),metal(0x898574,.31)]
const leaf=[grass(0x475e28),grass(0x557034),grass(0x38552c),grass(0x667035)]
const shades=[paint(0xc43362),paint(0xef5b43),paint(0xff8c9b),paint(0xa25486)]

/** A draping vine at the coping. An asymmetric, discontinuous silhouette
 * leaves the cap readable. The flowers are individual bracts in tufts. */
export function climber(m:Fabric,x:number,y:number,z:number,a:number,size:number,seed:number){
  const tone=leaf[seed%4],bloom=shades[(seed>>3)%4]
  const c=Math.cos(a),s=Math.sin(a)
  for(let j=0;j<7;j++){
    const f=j*.16667,u=(f-.5)*1.68*size,v=Math.sin(j*2.4)*size*.227
    const k=random(seed+j*47)
    const h=(.21+.26*k)*size,r=(.21+.25*Math.sin(f*3.14)+k*.11)*size
    const cx=x+u*c-v*s,cz=z+u*s+v*c
    const top=y+size*(.06+.18*random(seed+j*79))
    m.dome(cx,top,cz,r,h,j%3?tone:leaf[(seed+2)%4],6,2,true,.91)
    if(seed%4===0)continue
    for(let i=0;i<5;i++){
      const az=i*2.4+j*.66
      const t=.17+random(seed*41+i*21+j)*1.6
      const center:Vec=[cx+Math.sin(t)*Math.cos(az)*r,top+Math.cos(t)*h,cz+Math.sin(t)*Math.sin(az)*r*.85]
      const w=.052+.056*k
      const left:Vec=[center[0]-w,center[1],center[2]+w*.3]
      const right:Vec=[center[0]+w,center[1],center[2]-w*.53]
      const point:Vec=[center[0]+w*.55,center[1]+w*1.59,center[2]+w*.43]
      m.triangle(left,right,point,bloom)
      m.triangle(point,right,left,bloom)
    }
  }
}

function build(m:Fabric,ground:Relief,item:Border){
  const {x,z,u,v,h,pattern:k,seed,type}=item
  const width=Math.hypot(u-x,v-z)
  if(type!==Verge.Retaining){
    const n=Math.max(1,Math.ceil(width/2.92))
    for(let i=0;i<=n;i++)if(isEntrance(x+(u-x)*i/n,z+(v-z)*i/n,.48))return
  }
  const y=ground.at(x,z),end=ground.at(u,v)
  const angle=Math.atan2(v-z,u-x)
  const c=(u-x)/width,s=(v-z)/width
  const at=(t:number,b:number,r=0):Vec=>[x+(u-x)*t-s*r,y+(end-y)*t+b,z+(v-z)*t+c*r]
  const course=(lo:number,hi:number,w:number,tint:Surface,cap=tint)=>{
    const r=w/2
    const a=at(0,lo,-r),b=at(0,hi,-r),e=at(1,hi,-r),f=at(1,lo,-r)
    const g=at(0,lo,r),j=at(0,hi,r),p=at(1,hi,r),q=at(1,lo,r)
    m.quad(a,b,e,f,tint,width,hi-lo)
    m.quad(q,p,j,g,tint,width,hi-lo)
    m.quad(g,j,b,a,tint,w,hi-lo)
    m.quad(f,e,p,q,tint,w,hi-lo)
    m.quad(b,j,p,e,cap,width,w)
  }
  if(type===Verge.Kerb){course(-.15,h,.31,concrete);return}
  if(type===Verge.Hedge){course(-.061,h,.75,leaf[k%4]);return}
  const seat=k%3===1?sand:k%3===2?mortar:concrete
  if(type===Verge.Rail||type===Verge.Fence){
    // Keep the bars open so cast shadows and sight lines agree.
    const post=rails[k%4]
    if(type===Verge.Fence)course(-.33,.22,.22,base[k%3],seat)
    const bays=Math.max(1,Math.round(width/2.52))
    for(let j=0;j<=bays;j++){
      const p=at(j/bays,-.16)
      m.box(...p,.111,h+.205,.111,post,angle)
    }
    const low=type===Verge.Rail?.38:.284
    m.rod(at(0,h),at(1,h),.084,post,5)
    m.rod(at(0,low),at(1,low),.066,post)
    if(k===1||k===3||k===5){
      const count=Math.ceil(width/.185)
      for(let j=0;j<count;j++){
        const t=(j+.5)/count
        m.rod(at(t,.237),at(t,h+.057),.034,post,3)
      }
    }else{
      for(let i=1;i<5;i++){
        const level=low+(h-low)*i/5
        m.rod(at(0,level),at(1,level),.023,post,3)
      }
      for(let i=0;i<bays;i++){
        m.rod(at(i/bays,low),at((i+1)/bays,h),.045,post)
        if(k===2)m.rod(at(i/bays,h),at((i+1)/bays,low),.045,post)
      }
    }
    return
  }
  const foot=type===Verge.Retaining?.76:k%3===1?.54:.32
  course(-.58,foot,.349,base[k%3],seat)
  course(foot,h,.274,face[k%face.length])
  course(h,h+.115,.374,seat)
  if(width>1.5){
    m.box(x,y-.33,z,.397,h+.48,.397,k===5?mortar:face[(k+2)%6],angle)
    m.box(x,y+h+.142,z,.488,.107,.48,seat,angle)
  }
  const hash=Math.abs(Math.round(x*9+z*53)+seed*63)
  if(width>3.6&&random(hash)>.78&&type!==Verge.Retaining){
    const middle=at(.48,h+.077)
    climber(m,...middle,angle,.933+.474*random(hash+17),hash)
  }
}

export function boundaries(m:Fabric,terrain:Relief,edges:Edges,id:number){
  edges.forEach(id,item=>build(m,terrain,item))
}
