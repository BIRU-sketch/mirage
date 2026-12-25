/** Evaluate the *posed shoes*, not just the requested ankle targets.
 * Usage: node scripts/vale/contacts.mjs [walk|run|jump|stairs|...]
 * For a timeline set FROM and TO in seconds. */
import {Walker,neutral} from '../../src/vale/motor.ts'
import {Performance} from '../../src/vale/pose.ts'
import {Footing} from '../../src/vale/ground.ts'
import {Airspace} from '../../src/flight/airspace.ts'
import {Geometry} from '../../src/world/mesh.ts'
import {hull} from '../../src/flight/hull.ts'
import {Vector3 as V} from 'three'

export const tests={
  walk:t=>({forward:+(t>.31&&t<2.16),slow:true}),
  reverse:t=>({forward:-(t>.31&&t<2.5),slow:true}),
  sidle:t=>({right:+(t>.31&&t<2.5),slow:true}),
  zig:t=>({forward:+(t>.31&&t<3.38),right:t>.935&&t<1.7?1:t>=1.7&&t<2.6?-1:0,slow:true}),
  ease:t=>({forward:+(t>.31&&t<3.38),slow:t<1.31||t>=2.05}),
  switch:t=>({forward:t<.31?0:t<1.44?1:t<2.78?-1:0,slow:true}),
  jog:t=>({forward:+(t>.31&&t<2.16)}),
  run:t=>({forward:+(t>.31&&t<2.68),fast:true}),
  jump:t=>({jump:t>.54}),
  vault:t=>({jump:t>1.1,forward:+(t>.22&&t<2.6),fast:true}),
  turn:t=>({forward:+(t>.23&&t<2.83),heading:Math.PI*+(t>1.51)}),
  cutRun:t=>({forward:+(t>.134&&t<3.7),fast:true,runOnly:true,heading:Math.PI*+(t>=1.72)}),
  veer:t=>({forward:+(t>.134&&t<3.7),slow:true,heading:Math.PI*.25*+(t>=1.54)}),
  spin:t=>({forward:+(t>.134&&t<3.7),fast:true,heading:Math.PI*+(t>=2.31)}),
  arc:t=>({forward:+(t>.13&&t<3.82),heading:Math.sin(t*2.13)*1.66}),
  strafe:t=>({right:t<.29?0:t<1.52?1:t<2.57?-1:0}),
  duck:t=>({crouch:t>.22&&t<.4||t>2.5,forward:+(t>.74&&t<2.17)}),
  slope:t=>({forward:+(t>.15&&t<2.38),slow:true}),
  stairs:t=>({forward:+(t>.11&&t<3.03),slow:true}),
  down:t=>({forward:+(t>.11&&t<3.03),slow:true}),
}
export function course(tag,run=.29,rise=.176){
  const space=new Airspace()
  const blocks=[]
  if(tag==='stairs'||tag==='down'){
    const scene=new Geometry()
    const stone=[0,0,0,0]
    for(let i=0;i<9;i++)blocks.push([-.755-(i+.5)*run,(i+1)*rise,run])
    blocks.push([-.755-9*run-1.78,9*rise,3.56])
    for(const [z,h,d] of blocks)scene.box(0,0,z,3,h,d,stone)
    space.add(hull(scene.packet()))
  }
  const ground=new Footing(space,{at:(_x,z)=>tag==='slope'?-.231*z:0})
  const down=tag==='down'
  const walker=new Walker(ground)
  walker.spawn(down?new V(0,9*rise,-1.517-9*run):new V(),down?0:Math.PI)
  const cmd=t=>Object.assign(neutral(),{heading:down?Math.PI:0},tests[tag](t))
  return {ground,walker,blocks,cmd}
}
export function measure(tag,hz=60,timeline=false){
  const {ground,walker,cmd}=course(tag)
  const perf=new Performance(),step=1/hz
  const last=[]
  const values={slip:0,streak:0,gap:0,sink:0,reach:0,peak:0,up:0}
  let flight=0,z=0
  for(let i=0;i<4.17*hz;i++){
    const t=i*step,input=cmd(t)
    walker.update(step,input)
    const m=walker.motion
    perf.update(m,step)
    const root=new V(m.x,m.y,m.z)
    const line=[t,walker.speed,m.y,perf.hip.y+m.y]
    let gap=Infinity
    for(const s of [1,-1]){
      const id=s>0?15:19
      const foot=s>0?perf.stride.left:perf.stride.right
      const bone=perf.bones[id]
      const world=(p,toe=false)=>p.applyMatrix4(toe?perf.bones[id+1]:bone).applyAxisAngle(new V(0,1,0),m.yaw).add(root)
      const heights=[world(new V(.102*s,0,-.068)),world(new V(.118*s,0,.129),true),world(new V(.114*s,.009,.199),true)].map(p=>p.y-ground.floor(p.x,p.z,walker.position.y+.374,walker.position.y-.54))
      const min=Math.min(...heights)
      const ankle=new V(.107*s,.086,-.002)
      const diff=ankle.clone().applyMatrix4(bone).distanceTo(foot.ankle)
      const pin=world(ankle)
      const flat=min<.006&&Math.abs(foot.pitch-foot.grade)<.035&&m.grounded
      const prev=last[id]
      const shift=prev?Math.hypot(pin.x-prev.pin.x,pin.z-prev.pin.z):0
      const slip=flat&&prev?.flat?shift:0
      last[id]={pin,flat,drift:slip?prev.drift+slip:0}
      gap=Math.min(gap,min)
      values.slip=Math.max(values.slip,slip)
      values.streak=Math.max(values.streak,last[id].drift)
      values.sink=Math.max(values.sink,-min)
      values.reach=Math.max(values.reach,diff)
      values.peak=Math.max(values.peak,shift*hz/1000)
      line.push(foot.phase,pin.z,min,slip,diff)
    }
    if(m.grounded){
      values.gap=Math.max(values.gap,gap)
      if(i>0)values.up=Math.max(values.up,Math.abs(z-(m.y+perf.hip.y)))
    }
    flight+=+(!m.grounded)
    z=m.y+perf.hip.y
    if(timeline&&t>=+(process.env.FROM??0)&&t<=+(process.env.TO??5)){
      if(!timeline.shown){
        console.log('   ms  mm/s    y   hip    L    z   mm slip miss    R    z   mm slip miss')
        timeline.shown=true
      }
      console.log(line.map(x=>String(Math.round(x*1000)).padStart(6)).join(''))
    }
  }
  return Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Math.round(v*1000)]))
}
if(import.meta.main)for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(tests)){
  const metric=measure(name,Number(process.env.HZ??60),process.argv.length>2?{}:false)
  console.log(name.padEnd(8),Object.entries(metric).map(([k,v])=>k+' '+String(v).padStart(3)).join('  '))
}
