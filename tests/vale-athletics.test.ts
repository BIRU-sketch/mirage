import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {course} from '../scripts/vale/contacts.mjs'
import {cycle} from '../scripts/vale/gait.mjs'
import {neutral} from '../src/vale/motor.ts'
import {rest} from '../src/vale/stride.ts'
import {Performance} from '../src/vale/pose.ts'
import {Geometry} from '../src/world/mesh.ts'
import {hull} from '../src/flight/hull.ts'

test('each speed has a distinct stride, with a high front knee and earlier heel recovery at a sprint',()=>{
  const jog=cycle(2.77,96),run=cycle(4.48,96),sprint=cycle(7.23,96)
  const peak=(rows:typeof jog,col:string)=>Math.max(...rows.map(frame=>frame[col]))
  for(const k of ['thigh','lift','upper','arm']){
    assert(peak(jog,k)<peak(run,k)&&peak(run,k)<peak(sprint,k),k)
  }
  assert(peak(sprint,'thigh')>62&&peak(sprint,'thigh')<78)
  assert(peak(sprint,'knee')<145&&peak(sprint,'knee')>128)
  assert(sprint[47].lift>.66&&sprint[54].ankle<-.12)
  assert(sprint[70].thigh>62&&sprint[70].arm<0)
  assert(sprint[39].upper>23&&sprint[39].fore>116)
  assert(sprint[90].upper<-63&&sprint[90].arm<-.2)
})

test('a walking heel accepts weight with a soft knee before the trailing toe rolls off',()=>{
  const walk=cycle(1.34,96)
  assert(walk[0].knee>3&&walk[0].knee<12)
  assert(walk[9].knee>walk[0].knee+4)
  assert(walk[9].knee>walk[32].knee+4)
  assert(walk[0].toe< -12&&walk[9].toe>-2)
  assert(walk[53].knee>walk[48].knee+5)
})

test('a jump gathers both feet, lifts them together and returns to a balanced stance',()=>{
  for(const hz of [24,30,60,120])for(const pace of [{},{slow:true,forward:1},{forward:1},{forward:1,fast:true}]){
    for(const instant of [1.904,2.157,2.316]){
      const p=new Performance(),{walker:w}=course('jump')
      const dt=1/hz
      let first=0,contact=0,apex=0,compression=0,arrived=false
      for(let i=0;i<(instant+1.67)*hz;i++){
        const t=i*dt
        w.update(dt,{...neutral(),...pace,jump:t>=instant})
        const f=w.motion
        p.update(f,dt)
        const leg=(s:number)=>new Vector3(.107*s,.086,-.002).applyMatrix4(p.bones[s>0?15:19])
        if(f.leap){
          assert(!arrived,'holding jump triggered another takeoff')
          first||=t
          const left=leg(1),right=leg(-1)
          assert(Math.abs(left.y-right.y)<.004,'feet separated vertically at '+t+' s')
          assert(left.x-right.x>.106)
          apex=Math.max(apex,f.y+Math.min(left.y,right.y))
        }else if(first){
          contact||=t
          arrived=true
          if(t-contact<.13)compression=Math.max(compression,1-p.hip.y)
        }
      }
      assert(first-instant>.13&&first-instant<.28)
      assert(contact-first>.73&&contact-first<.94)
      assert(apex>1.14&&apex<1.39)
      assert(compression>.1)
      assert(w.motion.grounded&&w.position.y===0)
      assert.equal(p.stride.leap.influence,0)
    }
  }
})

test('low ceilings limit the actual crown during toe extension and aerial travel',()=>{
  for(const roof of [1.95,1.97,2.04,2.27,2.55,2.81,3]){
    const g=new Geometry()
    g.box(0,roof,0,9,.22,10,[0,0,0,0],0,true)
    const p=new Performance(),{walker:w}=course('jump')
    w.ground.space.add(hull(g.packet()))
    let peak=0
    for(let i=0;i<240;i++){
      w.update(1/120,{...neutral(),jump:i>36})
      p.update(w.motion,1/120)
      const crown=new Vector3(0,1.933,-.022).applyMatrix4(p.bones[4])
      assert(crown.y+w.motion.y<roof)
      peak=Math.max(peak,w.position.y)
    }
    if(roof<1.994)assert.equal(peak,0)
    if(roof>2.8)assert(peak>.8)
    assert(w.motion.grounded)
  }
})

test('interrupting a braking step keeps the hips continuous and the two shoes separated',()=>{
  for(const pause of [.41,.53,.62,.7,1.51])for(let i=0;i<16;i++){
    const p=new Performance(),{walker:w}=course('run')
    const release=2.07+i*1.12/16
    let previous=0
    const key={...neutral(),fast:true}
    for(let frame=0;frame<(release+1.26)*60;frame++){
      const t=frame/60
      key.forward=Number(t<release||t>release+pause)
      w.update(1/60,key)
      p.update(w.motion,1/60)
      if(t>release){
        assert(Math.abs(previous-p.hip.y)<.028,'hip jump at '+[pause,release,t])
        const left=p.stride.left.ankle,right=p.stride.right.ankle
        assert(left.distanceTo(right)>.092)
      }
      previous=p.hip.y
    }
    if(pause>1){
      assert.equal(w.speed,0)
      for(const step of [p.stride.left,p.stride.right])assert(Math.abs(step.ankle.y-.086)<.002)
    }
  }
})

test('both sides turn across a planted foot without teleporting a heel or relaxing mid-cut',()=>{
  const up=new Vector3(0,1,0)
  for(const kind of ['jog','run','sprint']){
    for(const turn of [-.5,.5,1]){
      for(const frame of [82,86,94,99,105,111,114,122,136,149]){
        const {walker:w}=course('walk'),p=new Performance()
        const input={...neutral(),fast:kind!=='jog',runOnly:kind==='run'}
        const old=[new Vector3(),new Vector3()]
        let hip=0,loaded=false
        for(let i=0;i<frame+96;i++){
          if(i===8)input.forward=1
          if(i===frame)input.heading=turn*Math.PI
          w.update(1/60,input)
          p.update(w.motion,1/60)
          if(i<frame-1)continue
          const context=[kind,turn,frame,i].join(' ')
          for(const [side,n] of [[1,15],[-1,19]]){
            const shoe=new Vector3(.107*side,.086,-.002).applyMatrix4(p.bones[n])
              .applyAxisAngle(up,w.motion.yaw).add(w.position)
            const last=old[side>0?0:1]
            if(i>=frame)assert(shoe.distanceTo(last)<.226,context+' ankle moved '+shoe.distanceTo(last))
            last.copy(shoe)
          }
          if(i>=frame)assert(Math.abs(p.hip.y-hip)<.039,context+' pelvis shifted '+Math.abs(p.hip.y-hip))
          hip=p.hip.y
          if(turn===1&&w.speed<.38&&hip<.937&&p.stride.cut>.31)loaded=true
        }
        assert(Math.abs(w.motion.bearing??0)<.045,'missed turn '+kind+' '+turn+' '+frame)
        if(turn===1)assert(loaded,'lost posture during '+kind+' pivot at '+frame)
      }
    }
  }
})

test('neither the watch nor the opposite wrist snaps sideways when clearing the coat',()=>{
  for(const hz of [30,60,120])for(const [speed,limit,angular] of [[1.34,.49,1.8],[2.77,1.22,4.3],[4.48,1.55,5.5],[7.23,1.84,6.4]]){
    const p=new Performance(),m=rest()
    m.vz=speed
    const previous=[new Vector3(),new Vector3()]
    const normal=[new Vector3(),new Vector3()]
    for(let i=0;i<hz*2.86;i++){
      m.z+=speed/hz
      p.update(m,1/hz)
      for(let k=0;k<2;k++){
        const side=1-2*k
        const bone=p.bones[k?12:8]
        const wrist=new Vector3(side*.289,.924,.034).applyMatrix4(bone)
        const back=new Vector3(side,0,0).transformDirection(bone)
        if(i>hz*1.36){
          const why=speed+' m/s at '+hz+' Hz, frame '+i
          assert(Math.abs(wrist.x-previous[k].x)*hz<limit,why)
          assert(back.angleTo(normal[k])*hz<angular,why)
          assert(wrist.x*side>.153,why)
        }
        previous[k].copy(wrist)
        normal[k].copy(back)
      }
    }
  }
})

test('side steps transfer weight between two lanes and reverse without a vertical snap',()=>{
  for(const name of ['sidle','strafe'])for(const hz of [24,30,40,60,90,120]){
    const p=new Performance(),{walker,cmd}=course(name)
    let spread=0,narrow=1,prior=1,rise=0,low=1,high=0
    for(let i=0;i<3.55*hz;i++){
      const time=i/hz
      walker.update(1/hz,cmd(time))
      p.update(walker.motion,1/hz)
      if(time>.75&&time<1.51){
        const width=p.stride.left.ankle.x-p.stride.right.ankle.x
        spread=Math.max(width,spread)
        narrow=Math.min(width,narrow)
        low=Math.min(low,p.hip.y)
        high=Math.max(high,p.hip.y)
      }
      rise=Math.max(rise,Math.abs(prior-p.hip.y)*hz)
      prior=p.hip.y
    }
    const why=JSON.stringify({name,hz,spread,narrow,rise,low,high})
    assert(narrow>.085&&narrow<.21,why)
    assert(spread>.55&&spread<(name==='sidle'?.731:.90),why)
    assert(rise<1.21&&high-low>.018&&high-low<.064,why)
  }
})
