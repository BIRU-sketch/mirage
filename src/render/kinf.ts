import type * as T from 'three'
import type {KinfLine} from '../world/kinf.ts'
import {shuttle} from '../world/design/kinf.ts'
import {MovingBatch,movingMaterial,type MovingView} from './moving.ts'

const paint=[0xfaf3dc,0xe7e5db,0xd6d5c7,0xf8eee0,0xddd6c9]
const trim=[0x166552,0xc08929,0x324c72,0xad4e38,0x236c6f]

/** Scheduled rooftop service. Pose is a function of the clock, so a map
 * jump sees the same aircraft at the destination, without respawning it. */
export class Kinf {
  readonly batches:MovingBatch[]
  readonly closest={range:Infinity,x:0,y:0,z:0,load:0,closing:0}
  private lamps:Float32Array
  private angle:Float32Array
  private last=0
  count=0
  constructor(readonly line:KinfLine,shared:T.ShaderMaterial){
    this.lamps=shared.uniforms.uBoarding.value
    this.angle=new Float32Array(this.line.count)
    const material=movingMaterial(shared,false,true)
    this.batches=[0,1,2].map(i=>{
      const m=new MovingBatch(['Kinf · distant','Kinf · cruise','Kinf · cabin'][i],shuttle(i),material,this.line.count)
      m.mesh.userData.movingShadow=i>0
      return m
    })
  }
  hide(){
    this.lamps.fill(0)
    this.closest.range=Infinity
    this.count=0
  }
  update(pos:T.Vector3,time:number,view:MovingView,shade:MovingBatch){
    const dt=Math.min(.1,Math.max(0,time-this.last))
    this.last=time
    for(let i=0;i<this.line.stops.length;i++){
      const visit=this.line.visits(i,time)
      this.lamps[i]=visit.door>.15?2:visit.departing||visit.arriving?1:0
    }
    this.closest.range=Infinity
    this.count=0
    for(let i=0;i<this.line.count;i++){
      const state=this.line.sample(i,time)
      const {x,y,z,heading,pitch,bank,thrust}=state
      this.angle[i]=(this.angle[i]+dt*(3.1+thrust*39))%6.2831853
      const d2=(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2
      if(d2>3010**2)continue
      const dx=Math.cos(heading),dz=Math.sin(heading)
      if(d2<260**2&&d2<this.closest.range**2){
        const range=Math.sqrt(d2)
        const ahead=this.line.sample(i,time+.064)
        const closing=(range-Math.hypot(pos.x-ahead.x,pos.y-ahead.y,pos.z-ahead.z))/.064
        Object.assign(this.closest,{range,x,y,z,load:thrust,closing})
      }
      if(!view.visible(x,y+1.52,z,8.63))continue
      const level=d2<132**2?2:d2<431**2?1:0
      this.batches[level].put(x,y,z,dx,dz,pitch,1,paint[i%paint.length],trim[i%trim.length],thrust,bank,this.angle[i],0,view.motion.at(-2e12+i,x,y+1.13,z))
      const gate=this.line.stops[state.station]
      const dy=y-gate.y
      if(dy<6&&dy>=0&&d2<241**2&&Math.abs(x-gate.x)<6&&Math.abs(z-gate.z)<6){
        shade.put(x,gate.y+.083,z,dx,dz,0,1,4.4,2.22+dy*.16)
      }
      this.count++
    }
    for(const b of this.batches)b.commit()
  }
}

