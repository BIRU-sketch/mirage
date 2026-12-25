import type {Geometry,Surface,XZ} from './mesh.ts'
import type {Relief} from './geo.ts'
import {homeWalls} from './house.ts'
import {storeys,type Building} from './massing.ts'

type Shop={u:number,width:number,threshold:number,ceiling:number,ground:number,lower:number}
type Premises=Pick<Building,'h'|'y'|'seed'|'kind'|'level'>
export function commercial(b:Premises){
  return !b.level&&(b.kind===12||b.kind>=7&&b.kind<=10||b.kind>=4&&b.kind<7&&b.seed%4===0)
}

/** Return the same stepped shop fronts to both the building and detail
 * workers. u increases from wall start to end, opposite the sign basis.
 * The first slab stays level and each entrance follows its own bay. */
export function frontages(b:Premises,start:XZ,end:XZ,relief:Relief){
  const dx=end[0]-start[0],dz=end[1]-start[1]
  const length=Math.sqrt(dx*dx+dz*dz)
  if(length<.04||!commercial(b))return []
  const count=Math.min(24,Math.max(1,Math.round(length/5.35)))
  const step=b.h/storeys(b.h),ceiling=b.y+step
  const c=dx/length,s=dz/length
  const bays:Shop[]=[]
  for(let i=0;i<count;i++){
    const width=length/count,u=(i+.5)*width
    const x=start[0]+u*c+.58*s,z=start[1]+u*s-.58*c
    const span=Math.min(.94,width*.455),l=c*span,r=s*span
    const ground=relief.at(x,z),a=relief.at(x-l,z-r),e=relief.at(x+l,z+r)
    // Allow adjacent tenants to share a landing on near-level ground.
    const raw=Math.max(ground+.143,Math.max(a,e)+.072)
    const threshold=Math.round(raw/.085)*.085
    const lower=Math.min(ground,a,e)-.49
    bays.push({u,width,threshold,ceiling,ground,lower})
  }
  return bays
}

export function walls(m:Geometry,b:Building,points:XZ[],style:Surface,terrain:Relief){
  if(b.kind<4)return homeWalls(m,b,points,style)
  if(!commercial(b)){
    m.walls(points,b.y,b.h,style,b.sink)
    return
  }
  const step=b.h/storeys(b.h)
  const top=b.y+b.h,bottom=b.y-b.sink
  for(let i=0;i<points.length;i++){
    const a=points[i],e=points[(i+1)%points.length],ax=a[0],az=a[1],bx=e[0],bz=e[1]
    const dx=bx-ax,dz=bz-az,len=Math.sqrt(dx*dx+dz*dz)
    if(len<.04)continue
    const bays=frontages(b,a,e,terrain)
    const ceiling=b.y+step
    if(top>ceiling+.001)m.quad([ax,ceiling,az],[ax,top,az],[bx,top,bz],[bx,ceiling,bz],style,len,top-ceiling,0,step)
    let x=ax,z=az,u=0
    for(let j=0;j<bays.length;j++){
      const {width,threshold,lower}=bays[j]
      const p=(j+1)/bays.length
      const X=j===bays.length-1?bx:ax+dx*p,Z=j===bays.length-1?bz:az+dz*p
      const face=Math.min(threshold+4.33,ceiling),lo=Math.min(bottom,lower)
      const rise=face-threshold
      if(rise<1.93){
        // A deep cut in a hillside has a solid retaining wall here.
        m.quad([x,lo,z],[x,ceiling,z],[X,ceiling,Z],[X,lo,Z],[14,2,b.seed,ceiling-lo],width,ceiling-lo,u)
      }else{
        const base=(lo-threshold)*step/rise
        m.quad([x,lo,z],[x,face,z],[X,face,Z],[X,lo,Z],style,width,step-base,u,base)
        if(ceiling>face+.002)m.quad([x,face,z],[x,ceiling,z],[X,ceiling,Z],[X,face,Z],[14,3,b.seed,ceiling-face],width,ceiling-face,u)
      }
      x=X;z=Z;u+=width
    }
  }
}
