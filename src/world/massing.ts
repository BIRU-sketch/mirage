import type {XZ} from './mesh.ts'
import {inside} from './geo.ts'
import {random} from './movement.ts'

export type Building={
  x:number,y:number,z:number,w:number,d:number,h:number,a:number,
  kind:number,roof:number,seed:number,sink:number,pitch:number,
  ring:XZ[],corners:number,level:number,terrace:boolean,
}

export const storeys=(height:number)=>Math.max(1,Math.floor(height/3.45+.46))

/** Find a point from which every outline vertex is visible. Shrinking
 * around this point avoids projecting a setback over the outside of
 * concave floor plates. Skip shapes with no usable kernel. */
function kernel(b:Building):XZ|undefined{
  const p=b.ring
  if(!p.length)return [b.x,b.z]
  let x=0,z=0
  for(const q of p){x+=q[0];z+=q[1]}
  x/=p.length;z/=p.length
  for(let attempt=0;attempt<5;attempt++){
    let moved=false
    for(let i=0;i<p.length;i++){
      const [u,v]=p[i],to=p[(i+1)%p.length]
      const dx=to[0]-u,dz=to[1]-v,l=Math.sqrt(dx*dx+dz*dz)
      if(l<.04)continue
      const distance=((z-v)*dx-(x-u)*dz)/l
      if(distance<.04){
        const scale=(.06-distance)/l
        moved=true
        x-=dz*scale;z+=dx*scale
      }
    }
    if(!moved)return inside(x,z,p)?[x,z]:undefined
  }
  return undefined
}

// Coarse and detailed shells share storey count, base, roof elevation and
// terrace breaks. Only regular plates receive asymmetric steps. An upper
// level has no foundation and cannot introduce a shop or a new street lot.
export function tiers(b:Building):Building[]|undefined{
  if(b.h<20.6||b.roof!==0||b.pitch||b.kind<5||b.kind>10||b.corners>14||Math.min(b.w,b.d)<10.54||Math.max(b.w,b.d)>122)return
  const seed=b.seed*1559+Math.floor(b.x*3.3)-Math.floor(b.z*1.07)
  const style=Math.floor(8*random(seed+502))
  if(style===7||b.h<29&&style>=5)return
  const focus=kernel(b)
  if(!focus)return
  const [cx,cz]=focus
  const floors=storeys(b.h)
  const floor=b.h/floors
  const tall=floors>=13
  const rect=!b.corners
  const steps:Building[]=[]
  const terrace=(from:number,to:number,w:number,d:number,u=0,v=0,kind=b.kind)=>{
    if(!rect){u=v=0;w=d=Math.max(w,d*.925)}
    const ring=from?b.ring.map(([x,z]):XZ=>[cx+(x-cx)*w,cz+(z-cz)*d]):b.ring
    const c=Math.cos(b.a),s=Math.sin(b.a)
    steps.push({...b,
      x:cx+(b.x-cx)*w+u*b.w*c-v*b.d*s,
      y:b.y+floor*from,
      z:cz+(b.z-cz)*d+u*b.w*s+v*b.d*c,
      w:b.w*w,d:b.d*d,h:floor*(to-from),
      ring,kind,level:from,sink:from?0:b.sink,terrace:to<floors,
    })
  }
  const sign=random(seed+37)>.5?1:-1,other=random(seed+47)>.5?1:-1
  const office=b.kind>=8
  const glass=office?b.kind:8+b.seed%3
  const trim=office?(b.kind===10?8:10):b.kind
  if(style===0||style===1){
    // Short recessed penthouse, sometimes two storeys of roof apartments.
    const cap=style===0?1:tall?3:2
    terrace(0,floors-cap,1,1)
    terrace(floors-cap,floors,.73,.69,.062*sign,.046*other,style===1?glass:b.kind)
  }else if(style===2){
    // Two terraces which walk back from the same street edge.
    const shelf=tall?3:2
    terrace(0,floors-shelf-1,1,1)
    terrace(floors-shelf-1,floors-1,.868,.866,.053*sign,.042*other)
    terrace(floors-1,floors,.681,.674,.12*sign,.099*other,trim)
  }else if(style===3&&rect&&b.w>30.7&&b.d>12.6&&floors>=9){
    // Parallel bars joined by a retail podium. The shorter wing can
    // accommodate a public terrace, keeping the primary wing at full height.
    const base=Math.min(5,Math.ceil(floors*.28)),low=floors-Math.max(1,Math.floor(floors*.226))
    terrace(0,base,1,1,0,0,trim)
    terrace(base,floors,.449,.879,.218*sign,.004)
    terrace(base,low,.315,.727,-.286*sign,.082*other,trim)
    steps[2].terrace=false
  }else{
    // Shops around the original parcel, set-back residential or office bar.
    const base=Math.min(5,Math.max(2,Math.floor(floors*(.2+random(seed+17)*.264))))
    const low=style===6&&tall?floors-2:floors
    const w=style===4?.664:style===5?.832:.806
    const d=style===5?.697:.847
    terrace(0,base,1,1,0,0,style===3||style===6?trim:b.kind)
    terrace(base,low,w,d,(1-w)*.36*sign,(1-d)*.27*other)
    if(low<floors)terrace(low,floors,w*.791,d*.796,(1-w)*.33*sign,(1-d)*.23*other,trim)
  }
  return steps
}
