import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {course} from '../scripts/vale/contacts.mjs'
import {Performance} from '../src/vale/pose.ts'

const up=new Vector3(0,1,0)
function check(tag:string,depth:number,rise:number,phase:number,standing=false){
  const {ground,walker:w,cmd}=course(tag,depth,rise)
  if(standing){
    const z=-.755-(3+(phase+.5)/14)*depth
    w.spawn(new Vector3(0,4*rise,z),tag==='down'?0:Math.PI)
  }
  const context=[tag,depth,rise,phase,standing].join(' ')
  const p=new Performance()
  const when=.88+phase*.061
  const previous=[new Vector3(),new Vector3()]
  let air=false,landings=0,hip=0
  for(let i=0;i<(when+1.54)*60;i++){
    const t=i/60
    w.update(1/60,{...cmd(t),forward:+!standing,slow:true,jump:t>when})
    const f=w.motion
    p.update(f,1/60)
    const root=new Vector3(f.x,f.y,f.z)
    const launch=!air&&!!f.leap,touch=air&&!f.leap
    if(touch){
      landings++
      if(standing)assert(Math.abs(w.position.y-4*rise)<.001,context+' missed the launch tread')
      // A short riser can be approached sideways under its upper
      // surface. The lower flight must still be supporting the actor.
      if(tag==='stairs'&&depth===.26&&phase===10)assert(w.position.y>=rise-.001,context+' fell through')
    }
    for(const s of [1,-1]){
      const index=s>0?15:19,last=previous[s>0?0:1]
      const world=(x:number,y:number,z:number,j=index)=>new Vector3(x*s,y,z)
        .applyMatrix4(p.bones[j]).applyAxisAngle(up,f.yaw).add(root)
      const ankle=world(.107,.086,-.002)
      if(launch||touch)assert(Math.abs(ankle.y-last.y)<.085,context+' ankle snapped')
      if(f.load||f.leap||touch){
        // Sample actual posed heel, ball and toe, including the
        // independent toe pivot, rather than the intended contacts.
        const probes=[world(.102,0,-.068),world(.118,0,.129,index+1),world(.114,.009,.199,index+1)]
        for(const q of probes){
          const floor=ground.floor(q.x,q.z,q.y+.362,q.y-1.21)
          assert(q.y>floor-.004,context+' sole crossed a tread at '+t)
        }
      }
      last.copy(ankle)
    }
    if(f.leap)assert(Math.abs(previous[0].y-previous[1].y)<.004,context+' unequal lift')
    const h=p.hip.y+f.y
    if(f.leap||f.load||touch)assert(Math.abs(h-hip)<.112,context+' hip snapped')
    hip=h
    air=!!f.leap
  }
  assert.equal(landings,1,context)
}

for(const tag of ['stairs','down']){
  const direction=tag==='stairs'?'up':'down'
  test('two-foot jumps clear each riser while moving '+direction+' a staircase',()=>{
    for(const [d,r] of [[.26,.176],[.29,.176],[.34,.158],[.38,.14]]){
      for(let i=0;i<14;i++)check(tag,d,r,i)
    }
  })
  test('a standing jump returns to the same tread facing '+direction+' a staircase',()=>{
    for(let i=0;i<14;i++)check(tag,.29,.176,i,true)
  })
}
test('a forward jump on a ramp keeps the toe boxes clear',()=>{
  for(let i=0;i<14;i++)check('slope',.29,.176,i)
})
