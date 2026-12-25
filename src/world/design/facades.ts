import {fascia} from '../business.ts'
import type {HomePlan} from '../floorplan.ts'
import {roofDetails} from './roofs.ts'
import type {Building as Block} from '../massing.ts'
import type {Relief} from '../geo.ts'
import {commercial,frontages} from '../storefront.ts'
import {Fabric,type XZ,type Surface,type Vec,metal,paint,screen,light,stone,slate,silver,brass,iron,pane,ivory} from './fabric.ts'
import {random} from '../movement.ts'
import {rectangle} from '../mesh.ts'

const weathered=stone(0x908574),cement=stone(0xb6afa2),drain=metal(0x666260)
const trims=[0xb0835e,0x536663,0xc8b69a,0xb7ada1,0x78818b,0x404851,0x395776,0x764029,0x695144,0x917559]
const canopies=[0x175053,0xb33c2c,0x245478,0x9f5239,0xbe862e,0x266244,0x426980,0xdfb688]
const tin=metal(0x877f76,.148),rail=metal(0x363938,.36)
const cloth=[0xe7e2ce,0x488998,0xaa5339,0x283949,0x7c2841,0xe7b152,0x635473]
const leaves=paint(0x405534)
const lamp=light(0xffcd89,1.51)
const acrylic=pane(0x364340,3.6,2)
function face(m:Fabric,b:Block,start:XZ,end:XZ,seed:number,index:number,terrain:Relief,entrance?:HomePlan){
  const {h,y,kind}=b
  const len=Math.hypot(end[0]-start[0],end[1]-start[1])
  if(len<3.61)return
  const a=Math.atan2(start[1]-end[1],start[0]-end[0])
  const x=(start[0]+end[0])*.5,z=(start[1]+end[1])*.5
  const c=Math.cos(a),s=Math.sin(a),left=-len*.5,right=len*.5
  const X=(u:number,v:number)=>x+u*c-v*s,Z=(u:number,v:number)=>z+u*s+v*c
  function point(u:number,dy:number,v:number):Vec{return [X(u,v),y+dy,Z(u,v)]}
  function box(u:number,dy:number,v:number,w:number,H:number,d:number,mat:Surface,under=false){
    m.box(X(u,v),y+dy,Z(u,v),w,H,d,mat,a,under)
  }
  const floors=Math.max(1,Math.floor(h/3.45+.46)),step=h/floors
  if(commercial(b)&&(index<2||kind===12)){
    const slots=frontages(b,start,end,terrain)
    for(let j=0;j<slots.length;j++){
      const {u,width:w,ground,lower,ceiling,threshold}=slots[j]
      const rise=Math.min(ceiling-threshold,4.33)
      if(rise<1.93)continue
      const id=seed+127*j
      const mid=right-u,dy=threshold-y
      if(entrance){
        const f=entrance.frame,px=X(mid,0),pz=Z(mid,0)
        if(Math.abs(f.v(px,pz))<.201&&Math.abs(f.u(px,pz))<(entrance.door+w)*.5+.362)continue
      }
      const height=dy+rise*(.711+.042*random(id+187))
      const material=paint(canopies[id%8])
      const reach=.671+random(id+56)*.66
      // Treads extend down into the local grade. Every riser stays
      // paired with the correct facade section at changes of level.
      const steps=Math.min(5,Math.max(1,Math.ceil((threshold-ground-.021)/.171)))
      for(let k=0;k<steps;k++){
        const depth=.658+.275*k
        const landing=threshold-k*(threshold-ground)/steps
        box(mid,lower-y,depth*.48,w-.038,landing-lower,depth,k?cement:weathered)
      }
      box(mid,height-.147,reach*.52,w-.062,.116,reach,material,true)
      box(mid,height-.297,reach,w-.058,.225,.046,material)
      box(mid,height,.103,w-.031,rise*.221,.189,iron,true)
      m.sign(X(mid,.206),y+height+.037,Z(mid,.206),w-.105,rise*.211,screen(16+id%16,.712),a)
      box(mid,height-.153,reach*.76,w*.68,.054,.136,lamp,true)
      if(id%3===1&&w>3.14){
        box(mid-w*.35,dy,.429,.42,.77,.434,material)
        m.cylinder(X(mid-w*.35,.429),threshold+.77,Z(mid-w*.35,.429),.234,.064,6,cement)
      }
      if(id%2===0)box(mid-w*.458,lower-y,reach-.101,.074,height-lower+y-.109,.074,iron)
      if(j>0&&Math.abs(slots[j-1].threshold-threshold)>.22){
        const h=Math.max(ceiling-lower-.11,1.31)
        box(mid+w*.5,lower-y,.077,.188,h,.217,cement)
      }
    }
  }
  if(kind<4){
    if(index>1||len<4.8)return
    const zinc=kind===0||kind===1||kind===3
    if(seed%4===0)box(left+.28,-.81,.062,.077,h+.789,.068,drain)
    if(!zinc&&h>4){
      box(0,h*.524,.176,len,.17,.479,ivory,true)
      box(0,h-.191,.163,len+.14,.26,.462,cement,true)
    }
    return
  }
  if(kind===11&&index===0){
    box(0,Math.min(h-.4,3.9),.886,len*.94,.163,1.679,tin,true)
    for(let i=0;i<len/5;i++)box(left+.253+i*5,-.7,.066,.22,h+.69,.234,drain)
  }
  if(kind<4||kind>10||h<5)return
  const tone=metal(trims[b.seed%trims.length],.21)
  const mode=b.seed%5
  // Slab nosings, service shafts, pilasters and projecting balconies.
  if(kind>=8){
    if(mode<3){
      const n=Math.min(9,Math.max(2,Math.ceil(len/(mode===0?4:7))))
      for(let j=0;j<=n;j++)box(left+len*j/n,step,.241,.36,h-step+.448,.535,mode===2?brass:mode===1?slate:tone)
    }
    for(let i=1;i<floors+1;i+=mode===3?1:3){
      box(0,i*step-.121,.235,len+.19,.246,.624,mode===3?ivory:tone,true)
      if(i===1&&mode%2===0)box(0,i*step-.184,.556,len-.13,.071,.085,lamp,true)
    }
    if(index===0&&h>32&&len>16){
      box(0,h-2.911,.563,11.74,2.9,.19,slate)
      m.sign(X(0,.68),y+h-2.87,Z(0,.68),11.58,2.81,screen(entrance?.tenant?.sign??8+(b.seed%3),.9),a)
    }
    return
  }
  if(index>2)return
  const startLevel=1
  if((seed%3===0||kind===7)&&len>7.31){
    const span=Math.min(6,len*.52)
    const origin=(len-span)*((seed%3)*.39-.373)
    for(let i=startLevel;i<floors;i++){
      const base=step*i
      box(origin,base-.17,.627,span,.205,1.298,cement,true)
      box(origin,base+.186,1.235,span,.557,.085,mode%2===0?acrylic:tone)
      box(origin,base+.91,1.235,span,.052,.066,rail)
      for(const side of [-1,1]){
        box(origin+side*(span*.5-.028),base,1.235,.064,.936,.079,rail)
        box(origin+side*(span*.5-.028),base+.912,.615,.064,.052,1.26,rail)
      }
      if((seed+i)%4===1){
        const pos=origin+span*.28
        box(pos,base,.869,.716,.612,.421,clay)
        m.dome(X(pos,.869),y+base+.924,Z(pos,.869),.427,.445,leaves,5,2,true,.73)
      }else if((seed+i)%4===3){
        m.rod(point(origin-span*.44,base+2.1,.84),point(origin+span*.44,base+2.1,.84),.019,iron)
        for(let j=0;j<4;j++){
          const J=i*11+j+seed
          const length=.637+.56*random(J)
          box(origin+(j-1.56)*span*.202,base+2.1-length,.819,span*.136,length,.054,paint(cloth[J%7]))
        }
      }
    }
  }else if(len>5){
    for(let i=1;i<floors;i+=2){
      box(right-1.1,i*step+.24,.182,.94,.605,.348,cement,true)
      box(right-1.13,i*step+.343,.367,.722,.33,.031,iron)
    }
  }
  if(seed%2===0)box(left+.134,-.33,.089,.121,h+.24,.148,drain)
}
const clay=paint(0xa55d43)
export function dress(m:Fabric,b:Block,terrain:Relief,entrance?:HomePlan){
  const points=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
  const seed=b.seed+17*Math.round(Math.abs(b.x)*12+Math.abs(b.z)*14)
  if(points.length>46||b.w<3||b.d<2.5)return
  if(!b.terrace)roofDetails(m,b,seed)
  const faces=points.map((p,i)=>{
    const end=points[(i+1)%points.length]
    return {p,end,d:(end[0]-p[0])**2+(end[1]-p[1])**2}
  }).sort((a,b)=>b.d-a.d)
  const n=Math.min(b.h>20?6:4,faces.length)
  for(let j=0;j<n;j++)face(m,b,faces[j].p,faces[j].end,seed+57*j,j,terrain,entrance)
}

/** Leave the brand visible before the near interior has streamed.
 * Both the permanent fascia and the fine canopy share one threshold. */
export function markAddress(m:Fabric,p:HomePlan){
  const {frame:f,tenant}=p,board=fascia(p)
  if(!board||!tenant)return
  const {y,w}=board
  const k=m.data.length,trim=metal(tenant.color,.352)
  m.box(0,y-.044,.371,w+.163,w*.25+.128,.415,trim,0,true)
  m.sign(0,y,.589,w,w*.25,screen(tenant.sign,.771))
  for(const s of [-1,1])m.box(s*(w/2+.078),y-.053,.406,.049,w*.25+.145,.391,brass)
  m.place(f.x,p.base,f.z,f.a,1,k)
}
