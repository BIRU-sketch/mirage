import type {GeometryPacket} from './mesh.ts'

export type Point={x:number,y:number,z:number}
type Panel=Point&{a:number,b:number,w:number,h:number}
export type LookingGlass=Panel&{id:number}
type Occluder=Panel&{u:number,v:number,d:number,weight:number}

/** Keep only large, complete vertical rectangles of opaque material.
 * The input is post-clipping, so a removed (or partly removed) doorway
 * cannot reappear as a solid wall here. Glazing has its own index range. */
export function walls(packet:GeometryPacket,end:number){
  const {data:p,indices:r}=packet
  const panels:Panel[]=[]
  for(let j=0;j+5<end;j+=3){
    const index=r[j]
    if(r[j+1]!==index+1||r[j+2]!==index+2||r[j+3]!==index||r[j+4]!==index+2||r[j+5]!==index+3)continue
    const k=index*12,h=(p[k+13]-p[k+1])*.5
    if(h<.959||p[k]!==p[k+12]||p[k+2]!==p[k+14])continue
    if(p[k+24]!==p[k+36]||p[k+26]!==p[k+38]||p[k+1]!==p[k+37]||p[k+13]!==p[k+25])continue
    const dx=p[k+36]-p[k],dz=p[k+38]-p[k+2],length=Math.hypot(dx,dz)
    if(length<1.683)continue
    panels.push({a:dx/length,b:dz/length,w:length*.5-.027,h:h-.027,
      x:p[k]+dx*.5,y:p[k+1]+h,z:p[k+2]+dz*.5})
    j+=3
  }
  return panels
}

/** Reflective panels come from the same final world-space vertices as
 * the door clipping and depth geometry. The sheet faces local +Z. */
export function mirrors(packet:GeometryPacket){
  const list:LookingGlass[]=[],v=packet.data
  for(let k=0;k+47<v.length;k+=12){
    if(v[k+10]!==-24||v[k+8]%16!==5)continue
    const dx=v[k]-v[k+36],dz=v[k+2]-v[k+38],width=Math.hypot(dx,dz)
    list.push({id:v[k+11],x:v[k]-.5*dx,z:v[k+2]-.5*dz,y:.5*(v[k+1]+v[k+13]),
      w:.5*width,h:.5*(v[k+13]-v[k+1]),a:dx/width,b:dz/width})
    k+=36
  }
  return list
}

/** For a fixed eye and a finite opaque rectangle the region in its
 * shadow is a clipped pyramid. Bound a whole AABB and the *next*
 * motion of the eye against each of its five half-spaces. */
export class Occlusion{
  private active:Occluder[]=[]
  private spare:Occluder[]=[]
  private slack=0
  set(eye:Point,panels:Panel[],movement=0){
    const list=this.active,pool=this.spare
    this.slack=movement+.028
    pool.push(...list)
    list.length=0
    for(const wall of panels){
      const {a,b,h,w}=wall
      const dx=eye.x-wall.x,dz=eye.z-wall.z
      const d=dx*b-dz*a
      if(d<movement+.15)continue
      const u=dx*a+dz*b,v=eye.y-wall.y
      const r=d*d+Math.max(0,Math.abs(u)-w)**2+Math.max(0,Math.abs(v)-h)**2
      if(r>48**2)continue
      const occluder=pool.pop()??{} as Occluder
      occluder.x=wall.x;occluder.y=wall.y;occluder.z=wall.z
      occluder.w=w;occluder.h=h;occluder.a=a;occluder.b=b
      occluder.u=u;occluder.v=v;occluder.d=d
      occluder.weight=w*h*d/(r*Math.sqrt(r))
      list.push(occluder)
    }
    list.sort((p,q)=>q.weight-p.weight)
  }
  hides(x:number,y:number,z:number,rx:number,h:number,rz:number,thorough=false){
    const s=this.slack
    const count=thorough?this.active.length:Math.min(18,this.active.length)
    for(let i=0;i<count;i++){
      const {a,b,w,h:H,d,u,v,x:X,y:Y,z:Z}=this.active[i]
      const du=x-X,dv=z-Z
      const depth=dv*a-du*b,range=Math.abs(rx*b)+Math.abs(rz*a)
      if(depth-range<=.034)continue
      const x0=du*a+dv*b,y0=y-Y
      const inside=w-Math.abs(rx*a)-Math.abs(rz*b),high=H-h
      if(bound(inside-x0,w-u,depth,range,d,s)&&bound(inside+x0,w+u,depth,range,d,s)&&
        bound(high-y0,H-v,depth,range,d,s)&&bound(high+y0,H+v,depth,range,d,s))return true
    }
    return false
  }
}
function bound(axis:number,intercept:number,z:number,r:number,d:number,s:number){
  const b=intercept-s
  return d*axis-s*Math.abs(axis)+z*b-r*Math.abs(b)>.001
}
