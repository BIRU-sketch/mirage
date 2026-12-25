import earcut from 'earcut'
import {Fabric,type Surface,type Vec,type XZ} from './fabric.ts'
import type {Relief} from '../geo.ts'

/** Cut a polygon against the planes of the DEM triangles. Unlike bilinear
 * sampling at the polygon's vertices, this keeps large garden beds, plazas
 * and paths touching undulating ground all the way across their footprint.
 * Each input triangle is convex, even with courtyards in the outer outline.
 */
type Side=(p:XZ)=>number
function clip(points:XZ[],distance:Side){
  const out:XZ[]=[]
  if(!points.length)return out
  let a=points[points.length-1],d=distance(a)
  for(const b of points){
    const e=distance(b)
    if(e<0&&d>0||e>0&&d<0){
      const t=d/(d-e)
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
    }
    if(e>=0)out.push(b)
    a=b;d=e
  }
  return out
}

export function drape(dest:Fabric,terrain:Relief,outline:XZ[],s:Surface,lift=.075,holes:XZ[][]=[]){
  const xy=outline.slice(),cuts:number[]=[]
  for(const hole of holes){
    cuts.push(xy.length);xy.push(...hole)
  }
  const ids=earcut(xy.flat(),cuts).reverse()
  function fill(points:XZ[]){
    if(points.length<3)return
    const world=points.map(([x,z]):Vec=>[x,terrain.at(x,z)+lift,z])
    for(let q=2;q<world.length;q++){
      const a=world[0],b=world[q-1],c=world[q]
      const area=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
      if(area>.0001)dest.triangle(a,b,c,s)
    }
  }
  for(let k=0;k<ids.length;k+=3){
    const tri=[xy[ids[k]],xy[ids[k+1]],xy[ids[k+2]]]
    const xx=tri.map(p=>p[0]),zz=tri.map(p=>p[1])
    const endX=Math.max(...xx),endZ=Math.max(...zz)
    for(let x=Math.floor(Math.min(...xx)/32)*32;x<endX;x+=32){
      const row=clip(clip(tri,p=>p[0]-x),p=>x+32-p[0])
      if(row.length<3)continue
      for(let z=Math.floor(Math.min(...zz)/32)*32;z<endZ;z+=32){
        const tile=clip(clip(row,p=>p[1]-z),p=>z+32-p[1])
        if(tile.length<3)continue
        fill(clip(tile,p=>p[1]-z-(p[0]-x)))
        fill(clip(tile,p=>p[0]-x-(p[1]-z)))
      }
    }
  }
}
export function path(points:XZ[],width:number){
  const a:XZ[]=[],b:XZ[]=[]
  points.forEach(([x,z],i)=>{
    const l=points[Math.max(0,i-1)],r=points[Math.min(points.length-1,i+1)]
    const dx=r[0]-l[0],dz=r[1]-l[1]
    const k=.5*width/Math.max(.0001,Math.hypot(dx,dz))
    a.push([x-dz*k,z+dx*k])
    b.push([x+dz*k,z-dx*k])
  })
  return a.concat(b.reverse())
}


// Subdivide at fence posts, keeping the masonry on grade. The caller can
// omit whole sections for pedestrian and vehicle gates.
export function fence(g:Fabric,detail:Fabric,terrain:Relief,p:XZ[],plinth:Surface,cap:Surface,bars:Surface,height=1.96,spacing=3.4){
  for(let k=1;k<p.length;k++){
    const [x,z]=p[k-1],[u,v]=p[k],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
    const n=Math.ceil(len/spacing),angle=Math.atan2(dz,dx)
    const a=Math.cos(angle),b=Math.sin(angle),w=len/n
    for(let j=0;j<=n;j++){
      const xx=x+dx*j/n,zz=z+dz*j/n
      const y=terrain.at(xx,zz)
      g.box(xx,y-.26,zz,.42,height+.43,.43,plinth,angle)
      g.box(xx,y+height+.17,zz,.51,.119,.53,cap,angle)
      if(j===n)break
      const step=terrain.at(xx+a*w,zz+b*w)-y
      const rx=xx+a*w*.5,rz=zz+b*w*.5,m=y+.5*step
      g.box(rx,m-.51,rz,w,.96,.24,plinth,angle)
      g.box(rx,m+.45,rz,w,.107,.36,cap,angle)
      g.box(rx,m+height-.2,rz,w,.084,.092,bars,angle)
      const total=Math.ceil(w/.187)
      for(let i=1;i<total;i++){
        const o=i*w/total
        detail.box(xx+a*o,m+.53,zz+b*o,.036,height-.54,.043,bars,angle)
      }
    }
  }
}
