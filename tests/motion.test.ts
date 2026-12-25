import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {MotionField,encodeFlow,invalidMotion} from '../src/render/motionField.ts'

function unwrap(n:number){
  const n8=Math.round(n*255)
  const x=n8%15-7,y=Math.floor(n8/15)-7
  return [x*Math.abs(x)*.0003,y*Math.abs(y)*.0003]
}

test('every motion symbol survives the RGBA8 scene round trip',()=>{
  for(let i=0;i<225;i++){
    const [x,y]=unwrap(i/255)
    const value=encodeFlow(x,y)
    assert.equal(Math.round(Math.fround(1-Math.fround(1-value))*255),i)
  }
  for(const d of [NaN,-Infinity,-.017,Infinity,.019])assert.equal(encodeFlow(d,.0001),invalidMotion)
})

test('backwards motion uses both positions in the old view',()=>{
  const field=new MotionField()
  const camera=new PerspectiveCamera(61,1.78,.032,14000)
  camera.position.set(-370,240,-3207)
  camera.lookAt(-368,238,-3228)
  camera.updateMatrixWorld()
  const prior=camera.clone()
  const point=new Vector3(-371,241,-3219),next=point.clone().add(new Vector3(.038,-.032,.176))
  field.update(camera)
  assert.equal(field.at(33,point.x,point.y,point.z),invalidMotion)
  field.at(88,point.x,point.y,point.z)
  camera.position.z+=3
  camera.rotateY(.1)
  camera.updateMatrixWorld()
  field.update(camera)
  assert.deepEqual(unwrap(field.at(88,point.x,point.y,point.z)),[0,0])
  const code=field.at(33,next.x,next.y,next.z)
  const prev=point.clone().project(prior),curr=next.clone().project(prior)
  assert.equal(code,encodeFlow((prev.x-curr.x)*.5*prior.aspect,(prev.y-curr.y)*.5))
  const [x,y]=unwrap(code)
  assert.ok(x<0&&y>0)
  field.update(camera)
  assert.equal(field.at(33,0,0,0),invalidMotion)
  field.update(camera)
  assert.equal(field.at(88,point.x,point.y,point.z),invalidMotion)
})
