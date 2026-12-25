import type {Venue,Entry} from '../world/venues.ts'

export type Facade=Pick<Venue,'key'|'frame'|'base'|'entries'|'entryGlazing'|'enclosed'>

type Point={x:number,y:number,z:number}
type Plane={normal:Point,constant:number}
type WindowCone={
  near:number,lower:number,upper:number,left:number,right:number,c:number,s:number
}

/** Measure from an actual opening. Interior clusters often share
 * a centre despite facing different streets and spanning many floors.
 * Keep a band of hysteresis for flight parallel to a facade. */
export function approach(site:Venue,eye:Point,inside:boolean,resident:boolean,speed:number){
  const f=site.frame,x=f.u(eye.x,eye.z),z=f.v(eye.x,eye.z)
  let distance=Infinity
  for(const door of site.entries){
    const h=eye.y-site.base-(door.y??0)
    const r=Math.hypot(x-door.x,z-door.z,Math.max(0,-h,h-door.h))-door.w*.5
    distance=Math.min(distance,Math.max(0,r))
  }
  // Prefer the current site, then a joining door, then other buildings.
  const range=(inside?20:52)+(resident?14:0)+Math.min(41,speed*.41)
  return distance<range?distance+3:Infinity
}

/** Frustum against the actual, oriented volume cut from the facade. */
export function seesGate(site:Facade,door:Entry,planes:Plane[],slack=.184){
  const [x,z]=site.frame.at(door.x,door.z)
  const y=site.base+(door.y??0)+door.h*.5
  const a=site.frame.a+(door.a??0),c=Math.cos(a),s=Math.sin(a)
  return !planes.some(({normal:n,constant})=>
    n.x*x+n.y*y+n.z*z+constant+(Math.abs(n.x*c+n.z*s)*door.w+
      Math.abs(n.z*c-n.x*s)*door.d+Math.abs(n.y)*door.h)*.5< -slack)
}

/** For a one-sided facade viewed from outdoors the only sightlines into
 * the hall go through the door cuts. Keep an outer cone around the union
 * of rays through each thick doorway. Use the near AND far faces when
 * bounding a grazing angle. Only discard a box outside every cone. */
export function fromStreet(site:Facade,p:Point,planes:Plane[],motion:number,angle:number){
  if(!site.entryGlazing&&!site.enclosed&&site.key!=='science')return
  const cones:WindowCone[]=[]
  const pad=motion+.175
  for(const door of site.entries){
    const [x,z]=site.frame.at(door.x,door.z)
    const y=site.base+(door.y??0)+door.h*.5
    const dx=x-p.x,dy=y-p.y,dz=z-p.z
    const a=site.frame.a+(door.a??0),c=Math.cos(a),s=Math.sin(a)
    const u=dx*c+dz*s,v=dx*s-dz*c
    const w=door.w*.5+pad,h=door.h*.5+pad,d=door.d*.5+pad
    if(v< -d)continue
    const margin=pad+angle*(Math.hypot(dx,dy,dz)+w+h+d)
    if(!seesGate(site,door,planes,margin))continue
    const near=v-d,far=v+d
    if(near<.087){
      // Trimming at the threshold could remove the room around the pilot.
      if(Math.abs(u)<w+2&&Math.abs(dy)<h+2)return
      // Below a shallow angle allow the full half space past the gate.
      cones.push({near:-2*d,left:-1e8,right:1e8,upper:1e8,lower:-1e8,c,s})
      continue
    }
    const left=(u-w)/(u>w?far:near),right=(u+w)/(u< -w?far:near)
    const lower=(dy-h)/(dy>h?far:near),upper=(dy+h)/(dy< -h?far:near)
    cones.push({near,left,right,lower,upper,c,s})
  }
  const ox=p.x,oy=p.y,oz=p.z
  function passes(x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const dx=x-ox,dy=y-oy,dz=z-oz
    for(const {near,left,right,lower,upper,c,s} of cones){
      const range=dx*s-dz*c,extent=Math.abs(rx*s)+Math.abs(rz*c)+pad
      const far=range+extent
      if(far<near)continue
      if(near<0)return true
      const close=Math.max(near,range-extent)
      if(dy+ry+pad<lower*(lower<0?far:close)||dy-ry-pad>upper*(upper>0?far:close))continue
      const u=dx*c+dz*s,w=Math.abs(rx*c)+Math.abs(rz*s)+pad
      if(u+w>=left*(left<0?far:close)&&u-w<=right*(right>0?far:close))return true
    }
    return false
  }
  return {passes,closed:!cones.length}
}
