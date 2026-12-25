import {Performance} from '../../src/vale/pose.ts'
import {rest} from '../../src/vale/stride.ts'
import {Vector3 as V} from 'three'

const at=(x,y,z,B)=>new V(x,y,z).applyMatrix4(B)
for(const [v,c,angle] of [[1.34,0,0],[1.51,0,0],[2.78,0,0],[4.48,0,0],[7.25,0,0],[1.13,1,0],[2,0,90],[1.8,0,180]]){
  const perf=new Performance(),f=rest(), dt=1/120
  f.crouch=c
  f.vz=v*Math.cos(angle*Math.PI/180)
  f.vx=v*Math.sin(angle*Math.PI/180)
  const metrics={}
  const note=(key,value)=>{(metrics[key]??=[]).push(Math.round(value*1000))}
  const zeros=[]
  let previous,lastVelocity=0,lastY=0,prevX=0
  for(let i=0;i<500;i++){
    f.x+=f.vx*dt;f.z+=f.vz*dt
    perf.update(f,dt)
    const B=perf.bones
    const {stride:beat,hip}=perf
    const foot=beat.left
    const ankle=at(.107,.086,-.002,B[15])
    const sole=at(.107,0,-.002,B[15])
    const heel=at(.102,0,-.068,B[15]),ball=at(.118,0,.129,B[16]),toe=at(.114,.009,.199,B[16])
    const min=Math.min(heel.y,ball.y,toe.y,sole.y)
    const velocity=previous?(ankle.z-previous.z)/dt+f.vz:0
    if(i>165){
      const p=foot.phase
      note('reach',ankle.distanceTo(foot.ankle))
      note('hip',hip.y)
      note('ground',min)
      if(foot.stance){
        note('plant',min)
        if(Math.abs(foot.pitch)<.001&&previous&&lastY<.092)note('flat',Math.hypot(velocity,(ankle.x-prevX)/dt+f.vx))
      }
      note('velocity',velocity)
      note('jerk',Math.abs(lastVelocity-velocity))
      if(!zeros[(p*32)|0]){
        zeros[(p*32)|0]=[p,ankle.z,ankle.y,foot.pitch,min,velocity,hip.y,ankle.distanceTo(foot.ankle)].map(x=>Math.round(1000*x)).join(' ')
      }
    }
    lastVelocity=velocity;lastY=ankle.y;previous=ankle;prevX=ankle.x
  }
  console.log(v,c,angle,Object.entries(metrics).map(([k,data])=>k+' '+Math.min(...data)+' / '+Math.max(...data)).join('  '))
  if(+process.argv[2]===v)console.log('phase Z Y pitch min v hip miss\n'+zeros.join('\n'))
}
