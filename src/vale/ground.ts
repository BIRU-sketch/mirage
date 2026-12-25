import {Vector3} from 'three'
import type {InterleavedBufferAttribute,BufferGeometry} from 'three'
import {hull,type Hull} from '../flight/hull.ts'
import type {Airspace} from '../flight/airspace.ts'
import {EXTENT,type Relief} from '../world/geo.ts'
import {belowGrade} from '../world/venues.ts'
import {clamp} from './stride.ts'

type Streets={pavement(x:number,z:number,visit:(g:BufferGeometry,n?:number)=>void):void}
const needle=0,thickness=.272,skin=.006
const oneStep=.338
export const standingHeight=1.943
export const heightAt=(crouch:number)=>standingHeight-.415*crouch

/** A continuously swept stack of spheres above the step region. The lower
 * probe follows the tread at the character's centre, then the two soles
 * independently probe around it. All queries are independent of visibility. */
export class Footing {
  readonly space:Airspace
  readonly relief:Pick<Relief,'at'>
  private tiles:Hull[]=[]
  private cache=new WeakMap<BufferGeometry,Hull>()
  private from=new Vector3()
  private delta=new Vector3()
  private contact=new Vector3()
  private previous=new Vector3()
  private right=new Vector3()
  private refresh=0
  brushing=false
  riser=0
  private water?: (x:number,z:number)=>number|undefined
  private roads?:Streets
  constructor(space:Airspace,relief:Pick<Relief,'at'>,roads?:Streets,water?:(x:number,z:number)=>number|undefined){
    this.space=space;this.relief=relief;this.water=water;this.roads=roads
  }
  private borrow=(g:BufferGeometry,count?:number)=>{
    let h=this.cache.get(g)
    if(!h){
      const position=g.getAttribute('position') as InterleavedBufferAttribute
      const indices=g.getIndex()?.array
      if(position.data?.stride!==12||!(indices instanceof Uint16Array||indices instanceof Uint32Array))return
      const data=position.data.array as Float32Array
      h=hull({data,indices:indices.subarray(0,count)})
      this.cache.set(g,h)
    }
    this.tiles.push(h)
  }
  update(x:number,z:number,dt=1){
    this.refresh-=dt
    if(this.refresh>0)return
    this.refresh=.21
    this.tiles.length=0
    this.roads?.pavement(x,z,this.borrow)
  }
  release(){
    this.tiles.length=0
    this.cache=new WeakMap()
    this.refresh=0
  }
  base(x:number,z:number){
    return belowGrade(x,z)?.base??this.relief.at(x,z)
  }
  /** Locate discontinuities in front of the walker. Resolve two risers
   * rather than assuming one staircase module throughout the city. */
  tread(p:Vector3,dx:number,dz:number){
    const along=(d:number,y:number)=>this.sole(p.x+dx*d,p.z+dz*d,y)
    const riser=(d:number,y:number,end:number)=>{
      let h=y
      for(let a=d+.134;a<=end;a+=.134){
        const b=along(a,h)
        if(Math.abs(b-h)>.313)return
        if(Math.abs(b-h)>.078){
          let l=a-.134,r=a
          for(let k=0;k<5;k++){
            const mid=(l+r)*.5
            if(Math.abs(along(mid,h)-h)<.056)l=mid
            else r=mid
          }
          return {edge:r,height:b,rise:b-h}
        }
        h=b
      }
    }
    const first=riser(0,p.y,.84)
    if(!first)return 0
    const second=riser(first.edge+.029,first.height,first.edge+.575)
    const size=second&&Math.sign(second.rise)===Math.sign(first.rise)?second.edge-first.edge:0
    if(size>.22&&size<.49){this.riser=first.rise;return size}
    return -1
  }
  private dry(x:number,z:number,y:number){
    const water=this.water?.(x,z)
    return water===undefined||y>water+.016
  }
  /** Test faces at the tread centre. A rounded edge normal at a nosing
   * must not hide the solid tread immediately below it. */
  floor(x:number,z:number,top:number,bottom:number){
    let y=this.base(x,z)
    if(y>=top)return y
    const lower=Math.max(bottom,y-.03)
    if(lower>=top)return y
    const d=lower-top
    const hit=this.space.probe(this.from.set(x,top,z),this.delta.set(0,d,0),needle,this.tiles)
    if(hit.hit&&hit.normal.y>.59&&!hit.depth){
      y=Math.max(y,top+d*hit.time-needle/hit.normal.y)
    }
    return y
  }
  sole=(x:number,z:number,y:number)=>this.floor(x,z,y+.374,y-.44)
  private blocked(x:number,y:number,z:number,h:number){
    const q=this.space.probe(this.from.set(x,y+.378,z),this.delta.set(0,h-.378-thickness,0),thickness,this.tiles)
    return q.hit
  }
  stand(x:number,y:number,z:number){
    if(Math.abs(x)>EXTENT-.5||Math.abs(z)>EXTENT-.5)return
    const foot=this.floor(x,z,y+.059,this.base(x,z)-.035)
    if(foot>y+.07||!this.dry(x,z,foot)||this.blocked(x,foot,z,standingHeight))return
    const d=.164
    // Reject the top of a lamp, a handrail, or the edge of a canopy.
    for(const [u,v] of [[d,0],[-d,0],[0,d],[0,-d]]){
      const h=this.sole(x+u,z+v,foot)
      if(Math.abs(foot-h)>.244||!this.dry(x+u,z+v,h))return
    }
    return new Vector3(x,foot,z)
  }
  /** A distant drone ray can stop at the foot of an elevated pavement.
   * Keep precise picks unchanged. For a broad aerial selection prefer a
   * surface with room for several strides in the pilot's direction. */
  approach(p:Vector3,heading:number){
    const s=Math.sin(heading),c=-Math.cos(heading)
    const velocity=new Vector3(),test=new Vector3()
    const clear=(start:Vector3)=>{
      test.copy(start)
      for(let i=0;i<13;i++){
        velocity.set(s,0,c)
        const y=this.move(test,velocity,.288,standingHeight,true)
        if(Math.abs(y-test.y)>oneStep||velocity.lengthSq()<.93)return false
        test.y=y
      }
      return true
    }
    if(clear(p))return p
    for(const offset of [1.74,2.63,3.51,4.39]){
      for(const side of [0,-1.13,1.13]){
        const x=p.x+s*offset+c*side,z=p.z+c*offset-s*side
        const q=this.stand(x,p.y+1.22,z)
        if(q&&q.y>p.y+.09&&clear(q))return q
      }
    }
    return p
  }
  /** Search rings in increasing radius to avoid relocating across the city. */
  deploy(aim:Vector3,limit=13){
    this.update(aim.x,aim.z)
    const under=this.stand(aim.x,aim.y,aim.z)
    if(under)return under
    for(let r=.48;r<=limit;r*=1.64){
      const count=8+Math.ceil(r*1.5)
      for(let i=0;i<count;i++){
        const a=(i/count)*Math.PI*2+r
        const good=this.stand(aim.x+r*Math.cos(a),aim.y,aim.z+r*Math.sin(a))
        if(good)return good
      }
    }
  }
  /** Select by camera ray, with the relief mesh as a continuous fallback.
   * Stay within resident terrain when a distant skyline fills the view. */
  pick(origin:Vector3,direction:Vector3,limit=290){
    this.update(origin.x,origin.z)
    const q=this.space.probe(origin,this.delta.copy(direction).multiplyScalar(limit),.031,this.tiles)
    const len=q.hit?q.time*limit:limit
    const pos=origin.clone()
    let last=0
    for(let d=0;d<=len;d+=clamp(.055*d,.24,3.6)){
      pos.copy(origin).addScaledVector(direction,d)
      if(pos.y<=this.base(pos.x,pos.z)){
        let a=last,b=d
        for(let n=0;n<9;n++){
          const mid=(a+b)*.5
          pos.copy(origin).addScaledVector(direction,mid)
          if(pos.y<=this.base(pos.x,pos.z))b=mid
          else a=mid
        }
        pos.copy(origin).addScaledVector(direction,a)
        pos.y+=.354
        return pos
      }
      last=d
    }
    if(q.hit){
      pos.copy(origin).addScaledVector(direction,Math.max(0,len-.049))
      pos.addScaledVector(q.normal,q.normal.y>.64?.09:.432)
      return pos
    }
    return origin.clone()
  }
  /** A camera sphere also collides with the height field. Stop immediately
   * on approach and allow the boom to extend gradually on departure. */
  clearance(a:Vector3,b:Vector3,r=.142){
    const motion=this.delta.subVectors(b,a)
    const length=motion.length()
    if(length<1e-6)return 1
    const q=this.space.probe(a,motion,r,this.tiles)
    let t=q.hit?Math.max(0,q.time-.018/length):1
    const count=Math.ceil(length/.31)
    for(let i=1;i<=count;i++){
      const u=t*i/count
      const h=this.base(a.x+motion.x*u,a.z+motion.z*u)
      if(h+r>a.y+motion.y*u){t=t*(i-1)/count;break}
    }
    return t
  }
  fits(p:Vector3,h:number){return !this.blocked(p.x,p.y,p.z,h)}
  ascend(p:Vector3,dy:number,h:number){
    const q=this.space.probe(this.from.set(p.x,p.y+h-thickness,p.z),this.delta.set(0,dy,0),thickness,this.tiles)
    return q.hit&&q.normal.y<-.1?Math.max(0,dy*q.time-skin):dy
  }
  move(p:Vector3,v:Vector3,dt:number,h:number,standing:boolean){
    this.brushing=false
    const start=this.previous.copy(p)
    const d=this.delta.set(v.x*dt,0,v.z*dt)
    const step=standing?oneStep:.038
    for(let i=0;i<4&&d.lengthSq()>1e-11;i++){
      let time=1,depth=0
      const n=this.contact
      const count=Math.ceil((h-step-2*thickness)/.373)
      for(let j=0;j<=count;j++){
        const band=step+thickness+(h-step-2*thickness)*j/count
        const q=this.space.probe(this.from.set(p.x,p.y+band,p.z),d,thickness,this.tiles)
        if(!q.hit||q.normal.y>.72||q.normal.y<-.91||q.time>=time)continue
        time=q.time;depth=q.depth
        n.copy(q.normal);n.y=0;n.normalize()
      }
      p.addScaledVector(d,time)
      if(time===1)break
      this.brushing=true
      p.addScaledVector(n,Math.min(depth,.063)+.00075)
      d.multiplyScalar(1-time)
      d.addScaledVector(n,-Math.min(0,d.dot(n)))
      v.addScaledVector(n,-Math.min(0,v.dot(n)))
    }
    p.x=clamp(p.x,-EXTENT,EXTENT)
    p.z=clamp(p.z,-EXTENT,EXTENT)
    // A descending sweep can approach a riser just below its lip. A
    // floor ray starting inside that step would miss its upper face
    // and let the body fall through to the terrain. Look above the lip
    // while retaining the much smaller airborne step allowance.
    const search=!standing&&v.y<0?oneStep:step
    const base=this.floor(p.x,p.z,p.y+search+.011,p.y-Math.max(.61,-v.y*dt+.08))
    if(base>p.y+step+.007||!this.dry(p.x,p.z,base)){
      p.copy(start)
      v.x=v.z=0
      return this.sole(p.x,p.z,p.y)
    }
    return base
  }
}
