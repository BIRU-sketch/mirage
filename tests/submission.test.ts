import test from 'node:test'
import assert from 'node:assert/strict'
import {Submissions} from '../src/render/submissions.ts'

function device(){
  const fake={
    status:3,waits:0,deletes:0,flushes:0,
    SYNC_GPU_COMMANDS_COMPLETE:0,WAIT_FAILED:5,TIMEOUT_EXPIRED:3,
    fenceSync(){return {}},
    flush(){this.flushes++},
    deleteSync(){this.deletes++},
    clientWaitSync(sync:unknown,flags:number,timeout:number){
      this.waits++
      assert.equal(timeout,0)
      return this.status
    },
    isContextLost(){return false},
  }
  return {fake,flow:new Submissions(fake as unknown as WebGL2RenderingContext)}
}

test('A slow GPU defers flight updates without an unbounded render queue',()=>{
  const {fake,flow}=device()
  for(let i=0;i<50;i++){
    const t=i*16.67
    if(flow.ready(t))flow.note(t)
    assert.ok(flow.pending<=3)
  }
  assert.equal(flow.deferred,47)
  assert.equal(flow.serial,3)
  assert.equal(fake.flushes,1)
  assert.equal(fake.waits,49)
  fake.status=1
  assert.ok(flow.ready(834))
  assert.equal(flow.retired,3)
  flow.note(834)
  flow.clear()
  assert.equal(fake.deletes,4)
  assert.equal(flow.pending,0)
})

test('A driver that cannot report sync results still displays the game',()=>{
  for(const state of [3,5]){
    const {fake,flow}=device()
    flow.note(1)
    fake.status=state
    assert.ok(flow.ready(2012))
    assert.equal(fake.deletes,1)
    flow.note(2012)
    assert.equal(flow.pending,0)
    assert.equal(flow.serial,2)
  }
})

