import {lane,type KinfLine} from '../world/kinf.ts'
import {skyStops} from '../world/gazetteer.ts'

type Ctx=CanvasRenderingContext2D
export const airColor='#edbaff'

/** The open atlas freezes traffic along with the world. Read elapsed
 * simulation seconds so that ETA and on-deck lighting always agree. */
export class ServiceMap{
  private path=new Path2D()
  time=0
  enabled=true
  constructor(readonly line:KinfLine){
    for(const leg of line.legs){
      this.path.moveTo(leg.origin.x,leg.origin.z)
      for(let i=1;i<=64;i++){
        const p=lane(leg,i/64)
        this.path.lineTo(p.x,p.z)
      }
    }
  }
  info(id:number){
    const leg=this.line.legs[id]
    const visit=this.line.visits(id,this.time)
    const seconds=Math.ceil(visit.docked?visit.leaves:visit.next)
    const status=this.enabled?(visit.docked?'Departs in ':'Arrives in ')+seconds+' s':'Traffic off'
    return {stop:leg.origin,target:skyStops[leg.target.index],status,visit}
  }
  draw(g:Ctx,s:number,mini:boolean){
    g.save()
    g.lineWidth=(mini?2.6:4)/s
    g.strokeStyle='#170d25ba';g.stroke(this.path)
    g.strokeStyle=airColor
    g.lineWidth=(mini?1.26:2)/s
    g.setLineDash([5/s,5.4/s]);g.stroke(this.path)
    g.setLineDash([])
    if(!mini&&this.enabled&&s>.031){
      const {line}=this
      for(let i=0;i<line.count;i++){
        const j=line.sample(i,this.time)
        if(j.onDeck||j.speed<7.1)continue
        if(line.stops.some(p=>Math.hypot(p.x-j.x,p.z-j.z)*s<19))continue
        g.save()
        g.translate(j.x,j.z);g.scale(1/s,1/s);g.rotate(j.heading)
        g.beginPath()
        g.moveTo(7,0);g.lineTo(-4.7,5);g.lineTo(-2.6,0);g.lineTo(-4.7,-5);g.closePath()
        g.strokeStyle='#170d25';g.lineWidth=3.6;g.stroke()
        g.fillStyle=airColor;g.fill()
        g.restore()
      }
    }
    g.restore()
  }
}

