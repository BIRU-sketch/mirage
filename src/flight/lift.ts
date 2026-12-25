import type {Lift} from '../world/design/circulation.ts'
import {clamp} from '../world/geo.ts'

/** One reversible, time-based car per loaded shaft. Calls from outside
 * leave the drone at the landing. A ride follows the moving platform in
 * the same world, with no jump, scene change or camera cut. */
export class Car{
  readonly spec:Lift
  level=0
  target=0
  doors=1
  height=0
  elapsed=0
  duration=0
  riding=false
  stage:'idle'|'close'|'travel'|'open'='idle'
  constructor(spec:Lift,at=0){
    this.spec=spec
    this.level=this.target=at
    this.height=spec.levels[at]
  }
  nearest(y:number){
    const floors=this.spec.levels
    let best=0
    for(let i=1;i<floors.length;i++)if(Math.abs(y-floors[i])<Math.abs(y-floors[best]))best=i
    return best
  }
  call(index:number,board:boolean){
    if(this.stage!=='idle'||index===this.level||!Number.isInteger(index)||index<0||index>=this.spec.levels.length)return false
    this.riding=board
    this.target=index
    const distance=Math.abs(this.spec.levels[index]-this.height)
    this.duration=1.28+distance/(this.spec.panorama?9.73:4.9)
    this.elapsed=0
    this.stage='close'
    return true
  }
  advance(dt:number){
    if(this.stage==='idle')return false
    if(this.stage==='close'){
      this.doors=Math.max(0,this.doors-dt/.69)
      if(!this.doors)this.stage='travel'
    }else if(this.stage==='travel'){
      this.elapsed+=dt
      const t=clamp(this.elapsed/this.duration,0,1)
      const levels=this.spec.levels
      this.height=levels[this.level]+(levels[this.target]-levels[this.level])*(t*t*(3-2*t))
      if(t===1){
        this.level=this.target
        this.height=levels[this.level]
        this.stage='open'
      }
    }else{
      this.doors=Math.min(1,this.doors+dt/.77)
      if(this.doors===1){this.riding=false;this.stage='idle'}
    }
    return true
  }
}
