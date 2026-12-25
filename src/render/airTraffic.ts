import type * as T from 'three'
import type {Relief} from '../world/geo.ts'
import {wrap,smooth} from '../world/geo.ts'
import {jet,stands,airfield,bole,bays,lots} from '../world/design/aviation.ts'
import {random} from '../world/movement.ts'
import {MovingBatch,movingMaterial,type MovingView} from './moving.ts'

/** Aircraft movement for the 2057 airport. Synthetic timings and gradients. */
export class AirTraffic{
  readonly batch:MovingBatch
  nearest=1e5
  constructor(private terrain:Relief,shared:T.ShaderMaterial){
    this.batch=new MovingBatch('Bole · aircraft',jet(),movingMaterial(shared),20)
    this.batch.mesh.userData.movingShadow=true
  }
  update(pos:T.Vector3,time:number,view:MovingView,shade:MovingBatch,fleet:MovingBatch[]){
    this.nearest=1e5
    const t=this.terrain
    const at=(x:number,y:number,z:number,dx:number,dz:number,pitch:number,size=1,parked=false)=>{
      const ds=(x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2
      if(ds>9800**2)return
      if(!parked)this.nearest=Math.min(this.nearest,Math.sqrt(ds))
      if(!view.visible(x,y+5,z,42))return
      this.batch.put(x,y,z,dx,dz,pitch,size,0xf4f1eb,0,0,0,1,0,
        parked?1:view.motion.at(-3e12+(size>1.1?1:0),x,y+3,z))
      const land=t.at(x,z)
      if(y-land<5&&ds<2500**2)shade.put(x,land+.38,z,dx,dz,0,1,23*size,7.6*size)
    }
    if((pos.x-bole.x)**2+(pos.z-bole.z)**2<5700**2){
      const a=(bole.angle-90)*Math.PI/180
      if((pos.x-bole.x)**2+(pos.z-bole.z)**2<1080**2){
        const colors=[0xf4efe6,0x183454,0xadb5bb,0x2f434b,0x555654,0x1869a3,0xe7c146]
        for(let i=0;i<lots.length;i++)for(let j=0;j<bays.length;j++){
          const id=i*541+j*83
          if(j%16<2||random(id)<.34)continue
          const {x,z}=airfield(bays[j]+1.65,lots[i])
          const y=t.at(x,z)+.114
          if(!view.visible(x,y+1,z,5))continue
          const sq=(pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2
          const d=a+(j%3===1?Math.PI:0)+random(id+17)*.04
          const c=Math.cos(d),s=Math.sin(d)
          const model=random(id+500)<.27?2:j%2
          fleet[model+(sq<76**2?0:4)].put(x,y,z,c,s,0,1,colors[Math.floor(random(id+431)*colors.length)],0xffefc2,0,0,-1,0,1)
          if(sq<305**2)shade.put(x,y+.04,z,c,s,0,1,3.5,1.61)
        }
      }
      for(let i=0;i<stands.length;i++){
        if(i===3||i===8)continue
        const k=i%3===0?.91:i%3===1?1.15:1.04
        const {x,z}=airfield(stands[i]-8,48+17.2*k)
        at(x,t.at(x,z)+.18,z,Math.cos(a),Math.sin(a),0,k,true)
      }
    }
    // A pair of separated approach and departure corridors. Position,
    // rotation and ground contact are continuous at the lift-off point.
    const dx=.9595,dz=-.2817
    const depart=wrap(time+29,188)
    const distance=depart<38?1.07*depart*depart:1545.08+81.32*(depart-38)
    const x=2750+dx*distance,z=574+dz*distance
    const rise=Math.max(0,distance-1520)
    const ground=t.at(x,z)+.28
    const lift=(rise<385?rise*rise/770:rise-192.5)*.174
    const height=ground+(128-ground)*smooth(0,490,rise)+lift
    at(x,height,z,dx,dz,.157*smooth(-89,290,distance-1520),1.12)
    const arrival=wrap(time+102,229)
    const elapsed=arrival-164
    const u=elapsed<0?73*elapsed:73*Math.min(57,elapsed)-.64*Math.min(57,elapsed)**2
    const ax=3310+dx*u,az=636+dz*u
    const slope=Math.max(0,-u)
    const h=t.at(ax,az)+.28
    const ay=h+(126-h)*smooth(0,690,slope)+.073*(slope<190?slope*slope/380:slope-95)
    at(ax,ay,az,dx,dz,.049*(1-smooth(0,150,u))*(1-smooth(0,490,slope)),1.08)
    this.batch.commit()
  }
}

