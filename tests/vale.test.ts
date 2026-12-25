import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {Airspace} from '../src/flight/airspace.ts'
import {hull} from '../src/flight/hull.ts'
import {Geometry,type Surface} from '../src/world/mesh.ts'
import {Footing} from '../src/vale/ground.ts'
import {Walker,neutral,type Intent} from '../src/vale/motor.ts'
import {rest} from '../src/vale/stride.ts'
import {Performance,boneCount} from '../src/vale/pose.ts'

const stone:Surface=[0,0,0,0]
function courtyard(g=new Geometry(),water?:(x:number,z:number)=>number|undefined){
  const s=new Airspace()
  s.add(hull(g.packet()))
  return new Footing(s,{at:()=>0},undefined,water)
}
function player(world:Footing){
  const w=new Walker(world)
  w.spawn(new V(),Math.PI)
  return w
}
function go(w:Walker,keys:Partial<Intent>,n=60){
  const input={...neutral(),...keys}
  for(let i=0;i<n;i++)w.update(1/60,input)
}
test('deployment rejects narrow surfaces, water, a low ceiling and lands on a roof',()=>{
  const scene=new Geometry()
  scene.box(0,0,0,.108,3,.108,stone)
  scene.box(0,1.49,3,4,.157,4,stone,0,true)
  const world=courtyard(scene,x=>x>5?.33:undefined)
  assert.equal(world.stand(6,4,0),undefined)
  assert.equal(world.stand(0,7,0),undefined)
  assert.equal(world.stand(0,1.33,3),undefined)
  const good=world.deploy(new V(0,7,0))!
  assert(good.y===0&&Math.hypot(good.x,good.z)>.3)
  assert(Math.abs(world.stand(0,7,3)!.y-1.647)<.001)
})
test('stairs in both directions and continuous collision against a narrow wall',()=>{
  const scene=new Geometry()
  for(let i=0;i<9;i++)scene.box(0,0,-.9-i*.29,3,(i+1)*.176,.29,stone)
  scene.box(0,0,-5.13,3,9*.176,3.56,stone)
  scene.box(0,0,-4.84,8,8,.023,stone)
  const w=player(courtyard(scene))
  // Include flat ground at each end of the nine measured treads.
  go(w,{forward:1,slow:true},475)
  assert(w.position.z< -4.42&&w.position.z> -4.68,JSON.stringify(w.position))
  assert(Math.abs(w.position.y-1.584)<.004)
  go(w,{forward:-1},426)
  assert(w.position.z>0&&w.position.y===0,JSON.stringify(w.position))
})
test('buffered jump, ceiling, crouched passage and blocked stand-up',()=>{
  const g=new Geometry()
  g.box(0,1.54,-3,3,.09,3,stone,0,true)
  const w=player(courtyard(g))
  go(w,{forward:1},66)
  assert(w.position.z> -1.4)
  go(w,{crouch:true},28)
  go(w,{forward:1},80)
  assert(w.position.z< -2.52,JSON.stringify(w.position))
  go(w,{crouch:true},36)
  assert(w.motion.crouch>.95)
  go(w,{forward:1},150)
  assert(w.motion.crouch<.01)
  go(w,{jump:true},28)
  assert(!w.motion.grounded&&w.position.y>.65)
  go(w,{jump:true},120)
  assert(w.motion.grounded&&w.position.y===0)
})
test('camera clearance shortens for a wall and the terrain plane',()=>{
  const g=new Geometry()
  g.box(0,0,2,5,4,.03,stone)
  const q=courtyard(g)
  const eye=new V(0,1,0)
  assert(Math.abs(q.clearance(eye,new V(0,1,4))-.46)<.02)
  assert(q.clearance(eye,new V(0,-2,0))<.34)
  assert.equal(q.clearance(eye,new V(0,2,-3)),1)
})
test('walk through sprint maintains shoe contact and finite bind transforms',()=>{
  for(const v of [1.51,2.77,4.48,7.23]){
    const actor=new Performance(),m=rest()
    m.vz=v
    for(let i=0;i<298;i++){
      m.z+=v/120
      actor.update(m,1/120)
      if(i<120)continue
      for(const s of [1,-1]){
        const i=s>0?15:19
        const a=actor.bones[i],b=actor.bones[i+1]
        const step=s>0?actor.stride.left:actor.stride.right
        const y=Math.min(new V(s*.104,0,-.068).applyMatrix4(a).y,new V(s*.118,0,.129).applyMatrix4(b).y,new V(s*.114,.009,.199).applyMatrix4(b).y)
        assert(y>-.003&&(!step.stance||y<.005),v+'m/s at '+step.phase+' height '+y)
        assert(new V(s*.107,.086,-.002).applyMatrix4(a).distanceTo(step.ankle)<.003)
      }
      assert(actor.bones.slice(0,boneCount).every(B=>Math.abs(B.determinant()-1)<.0001))
    }
  }
})

test('an aerial deployment favours an open stretch of raised pavement over its retaining wall',()=>{
  const scene=new Geometry()
  scene.box(0,0,-6,8,.66,9,stone)
  const q=courtyard(scene)
  const start=new V(0,0,0)
  const p=q.approach(start,0)
  assert(p.z< -1.5&&p.z> -4.51)
  assert(Math.abs(p.y-.66)<.01)
  assert.equal(start.length(),0)
  assert.equal(q.approach(start,Math.PI),start)
  assert(q.stand(0,.4,0)?.equals(start))
})
