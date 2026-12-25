import {Vector3} from 'three'
import type {Hull} from './hull.ts'
import {Sweep,rotorRadius} from './sweep.ts'
import {fromCell} from '../world/packets.ts'

type Region={x:number,z:number,mid:Float32Array,near?:Hull}
const skin=.005
/** Collision has no dependency on the camera frustum, occlusion, visibility
 * masks or number of frames rendered per second. The same local constraint
 * solver serves fixed sites, streamed parcels and the moving lift cabin. */
export class Airspace{
  private readonly sites=new Set<Hull>()
  private readonly regions=new Map<number,Region>()
  private readonly cast=new Sweep()
  private readonly motion=new Vector3()
  private readonly at=new Vector3()
  tested=0
  contacts=0
  add(s:Hull){this.sites.add(s);return ()=>{this.sites.delete(s)}}
  district(id:number,mid:Float32Array){
    const [x,z]=fromCell(id)
    this.regions.set(id,{x:x+256,z:z+256,mid})
  }
  unload(id:number){this.regions.delete(id)}
  detail(id:number,near?:Hull){
    const cell=this.regions.get(id)
    if(cell)cell.near=near
  }
  /** A short-lived query. Consume its result before the next probe.
   * The walking controller can supply road tiles that the drone flies over. */
  probe(origin:Vector3,delta:Vector3,radius=rotorRadius,extra?:readonly Hull[]){
    const s=this.cast.begin(origin,delta,radius)
    for(const h of this.sites)s.mesh(h)
    if(extra)for(const h of extra)s.mesh(h)
    const x=origin.x+delta.x*.5,z=origin.z+delta.z*.5
    const dx=512+Math.abs(delta.x)*.5,dz=512+Math.abs(delta.z)*.5
    for(const r of this.regions.values()){
      if(Math.abs(x-r.x)>dx||Math.abs(z-r.z)>dz)continue
      if(r.near)s.mesh(r.near)
      else s.blocks(r.mid)
    }
    return s
  }
  move(from:Vector3,target:Vector3,velocity:Vector3){
    this.tested=this.contacts=0
    const at=this.at.copy(from),motion=this.motion.subVectors(target,from)
    // In acute corners stop at the last safe point rather than force a
    // partially resolved displacement through a second wall.
    for(let i=0;i<8;i++){
      const hit=this.probe(at,motion)
      this.tested+=hit.triangles
      if(!hit.hit){at.add(motion);break}
      const n=hit.normal
      this.contacts++
      at.addScaledVector(motion,hit.time)
      at.addScaledVector(n,Math.min(rotorRadius,hit.depth)+skin)
      motion.multiplyScalar(1-hit.time)
      motion.addScaledVector(n,-Math.min(0,motion.dot(n)))
      velocity.addScaledVector(n,-Math.min(0,velocity.dot(n)))
      if(motion.lengthSq()<1e-12&&!hit.depth)break
    }
    target.copy(at)
  }
}
