import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {Chase} from '../src/vale/lens.ts'
import {Performance} from '../src/vale/pose.ts'
import {Walker,neutral} from '../src/vale/motor.ts'
import {Footing} from '../src/vale/ground.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {Geometry} from '../src/world/mesh.ts'
import {hull} from '../src/flight/hull.ts'

function flight(hz:number,fast:boolean,distance:number,fov:number,pitch:number,platform=0){
  const space=new Airspace()
  if(platform){
    const g=new Geometry()
    g.box(0,0,-8.45,6,platform,14,[0,0,0,0])
    space.add(hull(g.packet()))
  }
  const ground=new Footing(space,{at:()=>0})
  const p=new Performance(),w=new Walker(ground)
  w.spawn(new Vector3(),Math.PI)
  const lens=new Chase(),cam=new PerspectiveCamera(fov,16/9,.05,2000)
  lens.distance=distance
  const dt=1/hz
  const start=fast?2.54:.42
  let top=1,foot=0,rest=0,initial=0,peak=0,rate=0,previous=0
  for(let i=0;i<(start+2.12)*hz;i++){
    const t=i*dt
    const moving=fast||platform>0&&t>start
    w.update(dt,{...neutral(),forward:+moving,fast,jump:t>=start})
    p.update(w.motion,dt)
    lens.update({pitch,fov,heading:0},cam,w,dt)
    const y=(k:number,x:number,h:number,z:number)=>{
      const pt=new Vector3(x,h,z).applyMatrix4(p.bones[k]).applyAxisAngle(new Vector3(0,1,0),w.motion.yaw)
      return (1-pt.add(w.position).project(cam).y)*.5
    }
    const crown=y(4,0,1.933,-.023)
    if(t<start){
      initial=previous=cam.position.y
      rest=crown
      continue
    }
    top=Math.min(top,crown)
    foot=Math.max(foot,y(16,.114,.009,.199),y(20,-.114,.009,.199))
    rate=Math.max(rate,Math.abs(cam.position.y-previous)*hz)
    previous=cam.position.y
    peak=Math.max(peak,previous-initial)
  }
  return {top,foot,rest,peak,rate,height:w.position.y,settled:previous-initial}
}

test('the chase camera keeps the landing visible while the head rises across the frame',()=>{
  for(const hz of [24,60,120])for(const fast of [false,true]){
    const shot=flight(hz,fast,3.37,59,-19)
    const note=JSON.stringify({hz,fast,...shot})
    assert(shot.top>.09&&shot.rest-shot.top>.092,note)
    assert(shot.foot<.925&&shot.peak>.25&&shot.peak<.52,note)
    assert(shot.rate<2.33&&Math.abs(shot.settled)<.001,note)
  }
})

test('a narrow field of view or short boom reserves headroom for both jumps',()=>{
  for(const fast of [false,true])for(const fov of [40,59]){
    const shot=flight(60,fast,1.21,fov,-7)
    assert(shot.top>.048&&shot.peak>.62,JSON.stringify(shot))
  }
})

test('a higher landing eases the remaining camera travel out after touchdown',()=>{
  for(const hz of [30,60,120]){
    const shot=flight(hz,false,3.37,59,-7,.59)
    assert(Math.abs(shot.height-.59)<.001,JSON.stringify(shot))
    assert(Math.abs(shot.settled-.59)<.002)
    assert(shot.rate<2.42&&shot.top>.085,JSON.stringify(shot))
  }
})
