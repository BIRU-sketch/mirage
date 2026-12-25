/**
 * Rotor pressure samples, in world metres and seconds. Water materials
 * apply the impulses at the liquid's actual elevation. This matters beside
 * a dam and at cascades, where several levels can share a single view.
 * Time-based placement keeps a trail the same length at 20 and 120 Hz.
 */
export const impulseCount=10
const period=.181
export class Downwash{
  readonly impulses=new Float32Array(impulseCount*4)
  private slot=0
  private x=0
  private y=0
  private z=0
  private tick=-Infinity
  private stamp=-Infinity
  reset(){
    this.impulses.fill(0)
    for(let i=3;i<this.impulses.length;i+=4)this.impulses[i]=-1e5
    this.slot=0
    this.tick=this.stamp=-Infinity
  }
  constructor(){this.reset()}
  follow(q:{x:number,y:number,z:number},time:number){
    if(this.stamp===time&&this.x===q.x&&this.y===q.y&&this.z===q.z)return
    const dx=q.x-this.x,dy=q.y-this.y,dz=q.z-this.z
    const dt=time-this.stamp
    if(dt<0||dt>.8||dx*dx+dy*dy+dz*dz>144){
      this.reset()
      this.tick=time
    }
    while(this.tick<=time+1e-7){
      const i=this.slot*4,t=dt>0&&this.stamp!==-Infinity?(time-this.tick)/dt:0
      const buf=this.impulses
      buf[i]=q.x-t*dx
      buf[i+1]=q.y-t*dy
      buf[i+2]=q.z-t*dz
      buf[i+3]=this.tick
      this.tick+=period
      this.slot=(this.slot+1)%impulseCount
    }
    this.x=q.x;this.y=q.y;this.z=q.z;this.stamp=time
  }
}
