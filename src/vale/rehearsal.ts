import {Vector3} from 'three'
import {Airspace} from '../flight/airspace.ts'
import {Footing} from './ground.ts'
import {Walker,neutral} from './motor.ts'
import {Performance} from './pose.ts'

const actions=['Idle','Walk','Jog','Run','Sprint','Crouch','Jump','Run jump','Sidestep']
class Floor extends Footing {
  base(){return 0}
}

/** A second instance of the player on a flat stage. Keep its clock,
 * buffered controls and foot anchors separate from the paused city. */
export class Rehearsal {
  readonly pose=new Performance()
  private actor=new Walker(new Floor(new Airspace(),{at:()=>0}))
  private intent=neutral()
  private id=0
  private elapsed=0
  private jumpAt=0
  rate=1
  get name(){return actions[this.id]}
  get jumping(){return this.name==='Jump'||this.name==='Run jump'}
  get elevation(){return this.actor.position.y}
  constructor(){this.reset()}
  reset(){
    this.id=this.elapsed=0
    this.actor.spawn(new Vector3(),0)
    this.pose.reset()
    this.pose.exertion=0
    this.intent=neutral()
    this.intent.heading=Math.PI
    this.rate=1
  }
  select(dir:number){
    this.id=(this.id+actions.length+dir)%actions.length
    const a=this.intent
    const mode=this.name
    a.right=mode==='Sidestep'?-1:0
    a.forward=Number(mode!=='Idle'&&mode!=='Sidestep'&&mode!=='Jump')
    a.slow=mode==='Walk'
    a.fast=mode==='Run'||mode==='Sprint'||mode==='Run jump'
    a.runOnly=mode==='Run'
    // Give him time to finish a previous landing before the next
    // demonstration, including when changing previews in midair.
    this.jumpAt=this.elapsed+(this.elevation>.001?1.17:.482)
  }
  advance(time:number){
    const w=this.actor,a=this.intent
    // Keep one-frame stepping deterministic even at reduced playback speeds.
    for(let t=time;t>1e-7;t-=1/120){
      const h=Math.min(1/120,t)
      this.elapsed+=h
      a.crouch=(this.name==='Crouch')!==w.crouching
      a.jump=this.jumping&&this.elapsed>=this.jumpAt
      if(a.jump)this.jumpAt+=this.name==='Jump'?1.96:2.23
      w.update(h,a)
      this.pose.update(w.motion,h)
    }
  }
}
