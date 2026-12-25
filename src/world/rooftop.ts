import type {Building} from './massing.ts'
import type {XZ} from './mesh.ts'
import {inside} from './geo.ts'
import {random} from './movement.ts'

export type ModuleType='stair'|'tank'|'panel'|'vent'
export type Unit={type:ModuleType,u:number,v:number,w:number,d:number,h:number}

/** Test a padded rectangle against the actual exterior. Corner inclusion
 * alone misses a notch entering and leaving the same side. Clip each
 * polygon segment against the interior of the proposed footprint. */
export function supported(p:XZ[],u:number,v:number,w:number,d:number){
  const x0=u-w*.5,x1=u+w*.5,z0=v-d*.5,z1=v+d*.5
  if(!inside(u,v,p))return false
  for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[c,e]=p[(i+1)%p.length]
    if(Math.min(a,c)>x1||Math.max(a,c)<x0||Math.min(b,e)>z1||Math.max(b,e)<z0)continue
    if(Math.abs(c-a)<1e-6||Math.abs(e-b)<1e-6)return false
    const t0=(x0-a)/(c-a),t1=(x1-a)/(c-a),t2=(z0-b)/(e-b),t3=(z1-b)/(e-b)
    if(Math.max(0,Math.min(t0,t1),Math.min(t2,t3))<=Math.min(1,Math.max(t0,t1),Math.max(t2,t3)))return false
  }
  return true
}

export function roofPlan(b:Building){
  const units:Unit[]=[]
  const {x,z,a,w,d}=b
  if(b.terrace||b.roof||b.pitch||w<6.5||d<4.7||b.ring.length>64)return units
  const key=b.seed+17*Math.round(Math.abs(x)*12+Math.abs(z)*14)
  const c=Math.cos(a),s=Math.sin(a)
  const plate=b.ring.map(([X,Z]):XZ=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s])
  const add=(type:ModuleType,u:number,v:number,W:number,D:number,h:number)=>{
    if(Math.abs(u)+(W+.78)*.5>w*.5||Math.abs(v)+(D+.78)*.5>d*.5)return false
    for(const t of units)if(Math.abs(t.u-u)<.5*(t.w+W)+.42&&Math.abs(t.v-v)<.5*(t.d+D)+.42)return false
    if(plate.length&&!supported(plate,u,v,W+.77,D+.77))return false
    units.push({type,u,v,w:W,d:D,h})
    return true
  }
  const anchor=(type:ModuleType,W:number,D:number,h:number,u:number,v:number,tries:number)=>{
    if(add(type,u*w,v*d,W,D,h))return true
    const salt=key+units.length*931+Math.floor(h*127)
    for(let i=0;i<tries;i++){
      const p=(random(salt+4*i)-.5)*(w-W-1.04)
      const q=(random(salt+4*i+1)-.5)*(d-D-1.04)
      if(add(type,p,q,W,D,h))return true
    }
    return false
  }
  const high=b.level>0||b.h>=17.5
  if(high||b.h>5.3&&w*d>90&&key%5!==0){
    const W=Math.min(7.5,w*.29,2.32+.15*d)
    const D=Math.min(6.46,d*.416,1.58+.12*w)
    const H=high?3.18:2.36
    if(!anchor('stair',W,D,H,(random(key+300)-.5)*.35,(random(key+113)-.5)*.32,9)&&high){
      anchor('stair',2.46,2.63,H,0,0,13)
    }
  }
  if(key%3===0||high&&key%3===1){
    const diam=high?1.88:1.24
    anchor('tank',diam,diam,high?2.23:1.59,.332,.293,6)
  }
  if(high||b.h>8&&w*d>385){
    for(let i=0;i<(w*d>435?2:1);i++)anchor('vent',2.13,1.82,1.044,(i-.5)*2.64/w,-.331,4)
  }
  if(w*d>82&&(high||key%4!==0)){
    const count=Math.min(w*d>325?4:2,Math.ceil(w/13.8))
    for(let j=0;j<count;j++){
      const W=Math.min(7.84,w*.235),D=Math.min(j<2?8.16:4.18,d*(j<2?.54:.246))
      const k=j%2===0?-1:1
      if(!anchor('panel',W,D,.576,k*.315,j<2?-.019:.333,4)&&high)anchor('panel',2.28,2.66,.484,k*.29,.148,3)
    }
  }
  return units
}
