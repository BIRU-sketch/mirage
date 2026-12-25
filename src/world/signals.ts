import {type Network,Way,type Route} from './network.ts'
import {type Flow,random} from './movement.ts'
import {clamp,wrap} from './geo.ts'

export type Signal={at:number,phase:number}
export type SignalIndex=Map<Route,Signal[]>
export function signalAspect(time:number,phase:number){
  const local=wrap(time+23*phase,46)
  return local<18?'green':local<21?'amber':'red'
}

/** The geometry worker and the road simulation resolve each street signal
 * to the same segment and use the same two alternating phases. */
export function indexSignals(net:Network,nodes:number[][]):SignalIndex{
  const index:SignalIndex=new Map()
  for(const [x,z] of nodes){
    const at=net.closest(x,z,12,Way.Local,Way.Highway)
    if(!at)continue
    const list=index.get(at.route)??[]
    list.push({at:at.d,phase:Number(Math.abs(at.dx)>Math.abs(at.dz))})
    index.set(at.route,list)
  }
  return index
}
export function controls(flow:Flow,signals:SignalIndex){
  const gates:Signal[]=[]
  for(const p of flow.sections){
    const near=signals.get(p.route)
    if(!near)continue
    for(const s of near){
      const at=p.offset+(p.sign>0?s.at:p.route.length-s.at)-4.78
      if(at>=0&&at<flow.length)gates.push({at,phase:s.phase})
    }
  }
  gates.sort((a,b)=>a.at-b.at)
  // Merge the far and near side of the same marked intersection.
  return gates.filter((g,i)=>i===0||g.at-gates[i-1].at>32)
}

export type Motor={id:number,x:number,from:number,v:number,braking:boolean,half:number}
const step=1/10
const brake=3.75
export class QueueLane{
  cars:Motor[]=[]
  private next=0
  private counter=0
  private now=0
  private cadence:number
  readonly seed:number
  readonly flow:Flow
  readonly speed:number
  readonly lights:Signal[]
  private constructor(flow:Flow,lane:number,gates:Signal[]){
    this.seed=flow.seed*3181+lane*103
    this.flow=flow
    this.speed=flow.speed*(1+lane*.094)
    this.lights=gates
    this.cadence=Math.max(5.45,flow.gap/this.speed)
  }
  static create(flow:Flow,lane:number,gates:Signal[]){
    const q=new QueueLane(flow,lane,gates)
    q.populate(0)
    return q
  }
  private spawn(x:number){
    const id=this.seed+this.counter++*3677
    const half=random(id+35)<.087?5.93:2.59
    return {id,from:x,x,v:this.speed,half,braking:false}
  }
  private populate(time:number){
    this.now=time-24
    this.cars.length=this.counter=0
    const gap=this.speed*this.cadence
    for(let x=gap*random(this.seed);x<this.flow.length;x+=gap)this.cars.push(this.spawn(x))
    this.next=this.now+this.cadence
    while(this.now<time-step*.5)this.advance()
  }
  private advance(){
    this.now+=step
    let ahead:Motor|undefined
    for(let j=this.cars.length-1;j>=0;j--){
      const m=this.cars[j]
      m.from=m.x
      let limit=this.flow.length+200
      for(const g of this.lights){
        const line=g.at-m.half
        if(line<m.x-.014)continue
        if(line-m.x>85)break
        const aspect=signalAspect(this.now,g.phase)
        if(aspect==='red'||aspect==='amber'&&(line-m.x>m.v*m.v/(2*brake)||m.v<.6)){
          limit=line
          break
        }
      }
      let target=Math.min(this.speed,Math.sqrt(2*brake*Math.max(0,limit-m.x)))
      if(ahead){
        const back=ahead.x-ahead.half-m.half-1.71
        const gap=back-m.x
        // The leading vehicle can also brake. Keep a short headway
        // while both vehicles move and leave a physical gap at rest.
        const safe=Math.sqrt(Math.max(0,ahead.v*ahead.v+2*brake*Math.max(0,gap-.7*m.v)))
        target=Math.min(target,safe,Math.max(0,gap*.85+ahead.v*.49))
        limit=Math.min(limit,back)
      }
      m.v=clamp(target,m.v-brake*step,m.v+2.47*step)
      m.braking=m.v<.5||target<m.v-.084
      m.x=Math.max(m.x,Math.min(limit,m.x+m.v*step))
      if(m.x>=limit-.015)m.v=0
      ahead=m
    }
    if(this.cars.length&&this.cars.at(-1)!.from>this.flow.length)this.cars.pop()
    if(this.next<=this.now&&(!this.cars[0]||this.cars[0].x>Math.max(17,this.speed*1.54))){
      this.cars.unshift(this.spawn(0))
      this.next=this.now+this.cadence*(.86+.28*random(this.counter*97+this.seed))
    }
  }
  update(time:number){
    if(time<this.now-step*1.1||time-this.now>4)this.populate(time)
    while(this.now<time)this.advance()
  }
  distance(m:Motor,time:number){
    return m.from+(m.x-m.from)*clamp(1+(time-this.now)/step,0,1)
  }
  lowerBound(metres:number,time:number){
    let lo=0,hi=this.cars.length
    while(lo<hi){
      const k=(lo+hi)>>1
      if(this.distance(this.cars[k],time)<metres)lo=k+1
      else hi=k
    }
    return lo
  }
}

