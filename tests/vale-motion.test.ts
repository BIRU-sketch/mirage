import assert from 'node:assert/strict'
import test from 'node:test'
import {Matrix4,Group,PerspectiveCamera,Vector3} from 'three'
import {PoseFlow} from '../src/vale/flow.ts'
import {cycle} from '../scripts/vale/gait.mjs'
import {measure} from '../scripts/vale/contacts.mjs'
import {treads} from '../scripts/vale/treads.mjs'
import {Rehearsal} from '../src/vale/rehearsal.ts'
import {boneCount} from '../src/vale/pose.ts'

test('the stop, direction change and contact solver are stable at different display rates',()=>{
  for(const hz of [24,30,40,60,90,120]){
    for(const action of ['stairs','down','walk','run','jump','vault','strafe','duck']){
      const m=measure(action,hz),who=action+' at '+hz+' Hz '+JSON.stringify(m)
      // Millimetres relative to actual treads, averaged over no frames.
      assert(m.sink<=3,who)
      if(action==='walk')assert(m.slip<6&&m.gap<7,who)
      if(action==='stairs'||action==='down')assert(m.gap<19&&m.reach<4,who)
      if(action==='strafe')assert(m.slip<9,who)
      if(action==='vault')assert(m.peak<23,who)
    }
  }
})

test('both feet alternate over a full flight without missing or repeating a tread',()=>{
  const up='0,1,2,3,4,5,6,7,8,9'
  for(const hz of [24,30,40,60,90,120]){
    for(const [depth,rise] of [[.26,.176],[.29,.176],[.34,.158],[.38,.14]]){
      for(const tag of ['stairs','down']){
        const q=treads(tag,depth,rise,hz)
        const report=JSON.stringify(q)
        assert(q.steps.includes(tag==='stairs'?up:up.split(',').reverse().join(',')),report)
        assert(q.time>0&&q.time<8,report)
        assert(q.speed<1.53&&q.mid<1.41,report)
        assert(q.back<60,report)
        assert(q.knee<117&&q.support<98,report)
      }
    }
  }
})

test('motion preview uses the civilian gait range and separate fingertip poses',()=>{
  const reel=new Rehearsal()
  const advance=(n:number)=>{for(let i=0;i<n;i++)reel.advance(1/60)}
  const gait=(name:string,velocity:number)=>{
    reel.select(1)
    assert.equal(reel.name,name)
    advance(126)
    assert(Math.abs(reel.pose.stride.speed-velocity)<.025,reel.name+' at '+reel.pose.stride.speed)
  }
  advance(21)
  const finger=reel.pose.bones[41].clone()
  gait('Walk',1.34)
  gait('Jog',2.77)
  gait('Run',4.48)
  gait('Sprint',7.23)
  assert(!reel.pose.bones[41].equals(finger))
  gait('Crouch',1.133)
  reel.select(1)
  advance(53)
  assert.equal(reel.name,'Jump')
  assert(reel.elevation>.52)
  assert(reel.pose.stride.speed<.01)
  advance(60)
  assert.equal(reel.elevation,0)
  reel.select(1)
  advance(56)
  assert.equal(reel.name,'Run jump')
  assert(reel.elevation>.52)
  assert(reel.pose.stride.speed>4)
  advance(60)
  assert.equal(reel.elevation,0)
  gait('Sidestep',1.91)
  gait('Idle',0)
  assert(reel.pose.bones.length===boneCount)
  reel.select(-1)
  assert.equal(reel.name,'Sidestep')
  reel.reset()
  assert.equal(reel.name,'Idle')
  assert.equal(reel.elevation,0)
})

test('weight passes over the supporting knee once before toe release',()=>{
  const walk=cycle(1.34,96)
  const frames=walk.map(s=>s.knee)
  const at=(phase:number)=>frames[Math.round(96*phase)]
  const range=(key:string)=>Math.max(...walk.map(s=>s[key]))-Math.min(...walk.map(s=>s[key]))
  assert.equal(frames.filter(Number.isFinite).length,96)
  assert(at(.34)<16 && at(.34)>4)
  assert(at(.52)<at(.58)&&at(.58)<at(.62)&&at(.62)<at(.69))
  assert(at(.74)>53&&at(.74)<69)
  assert(at(.92)<at(.85)&&at(.97)<at(.92))
  assert(walk[0].toe<-10&&walk[57].toe>41)
  assert(walk[90].heel>.006,'heel touched down before the preceding leg could unload')
  assert(range('height')>.025&&range('height')<.046)
  assert(range('x')>.032&&range('x')<.079)
  assert(range('arm')>.25&&range('arm')<.414)
  assert(walk.every(s=>s.fore<38),'arm swings too high for a relaxed walk')
  assert(walk[0].arm<0&&walk[0].ankle>0&&walk[48].arm>0&&walk[48].ankle<0)
})

test('no extension snap through the walk, jog, run or sprint loop splice',()=>{
  for(const [speed,limit] of [[1.34,5],[1.51,6],[2.77,7],[4.48,8],[7.23,11]]){
    const rows=cycle(speed,96)
    for(let k=0;k<96;k++){
      const previous=rows[(k+95)%96]
      const change=Math.abs(rows[k].knee-previous.knee)
      assert(change<limit,speed+' m/s at '+k+' of 96, knee changed '+change+'°')
    }
  }
})

test('the first step from rest starts at the shoe and travels forward',()=>{
  const stage=new Rehearsal()
  stage.advance(.25)
  const ankle=()=>new Vector3(-.107,.086,-.002).applyMatrix4(stage.pose.bones[19])
  const origin=ankle().z
  stage.select(1)
  let z=0
  for(let k=0;k<50;k++){
    stage.advance(1/120)
    z+=stage.pose.stride.speed/120
    assert(ankle().z+z>origin-.021)
  }
  assert(z>.31&&ankle().z+z>.54)
})

test('motion history keeps a planted ankle still and measures the swinging wrist in the previous view',()=>{
  const actor=new Group(),camera=new PerspectiveCamera(60,1.6,.1,80)
  const flow=new PoseFlow(1024)
  const make=()=>Array.from({length:49},()=>new Matrix4())
  const u={uIntoLast:{value:new Matrix4()},uFlowAspect:{value:0},uBind:{value:make()},uLastBind:{value:make()}}
  camera.position.set(14000,0,3)
  actor.position.x=14000
  const step=(active=true)=>{
    actor.updateMatrixWorld()
    camera.updateMatrixWorld()
    flow.update(u,actor,camera,active)
  }
  step()
  assert.equal(u.uFlowAspect.value,-1)
  camera.position.x+=.02
  actor.position.x+=.02
  u.uBind.value[15].makeTranslation(-.02,0,0)
  step()
  const shift=(k:number)=>new Vector3().applyMatrix4(u.uLastBind.value[k])
    .distanceTo(new Vector3().applyMatrix4(u.uBind.value[k]).applyMatrix4(u.uIntoLast.value))
  assert(shift(15)<1e-9&&shift(8)>.006)
  assert.equal(u.uFlowAspect.value,1.6)
  step(false)
  assert.equal(u.uFlowAspect.value,0)
  step()
  assert.equal(u.uFlowAspect.value,-1)
})
