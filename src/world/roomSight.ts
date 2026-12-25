import {landingOf,type Venue} from './venues.ts'
type Point={x:number,y:number,z:number}
type Bounds={x:number,z:number,w:number,d:number}
const gaps=new WeakMap<Venue,Bounds[]>()

function openings(site:Venue){
  let holes=gaps.get(site)
  if(holes)return holes
  holes=[]
  if(site.stair)holes.push(site.stair)
  if(site.car)holes.push(site.car)
  for(const voidOf of [site.atrium,site.court]){
    if(!voidOf)continue
    const r=voidOf.ring
    const u=r.map(p=>p[0]),v=r.map(p=>p[1])
    const x=Math.min(...u),z=Math.min(...v),w=Math.max(...u)-x,d=Math.max(...v)-z
    holes.push({x:x+w/2,z:z+d/2,w,d})
  }
  gaps.set(site,holes)
  return holes
}

/** For a different storey the sight line must pass through a slab opening.
 * Bound the entire projection onto the closest slab, including eye motion.
 * This test never removes a physical surface or alters a floor plan. */
export function sightAcrossFloor(site:Venue,index:number,eye:Point,slack=0){
  const level=landingOf(site,eye.y)
  // A continuous room can contain a full concrete plate. Its one
  // streamed packet has objects on both sides of this fixed divider.
  if(site.hall?site.divider===undefined:level===index||!site.levels.length)return
  // Beyond a setback, a line of sight may pass outside the plate.
  if(site.footprint?.[level]&&index<level)return
  const plane=site.base+site.levels[site.divider??(index<level?level:level+1)]-.13
  const dy=plane-eye.y
  if(Math.abs(dy)<.38+slack)return
  const f=site.frame,holes=openings(site)
  const u=f.u(eye.x,eye.z),v=f.v(eye.x,eye.z)
  const margin=.393+slack
  return (x:number,y:number,z:number,r:number,h:number)=>{
    const delta=(y-eye.y)*Math.sign(dy),distance=Math.abs(dy)
    if(delta-h<distance+.053)return true
    const near=(distance-slack)/(delta+h+slack)
    const far=Math.min(1,(distance+slack)/(delta-h-slack))
    const du=f.u(x,z)-u,dv=f.v(x,z)-v
    const sx=u+du*(near+far)*.5,sz=v+dv*(near+far)*.5
    const rx=radius(du),rz=radius(dv)
    function radius(d:number){return margin+Math.abs(d)*(far-near)*.5+r*far}
    for(const o of holes){
      if(Math.abs(sx-o.x)<rx+o.w*.5&&Math.abs(sz-o.z)<rz+o.d*.5)return true
    }
    return false
  }
}
