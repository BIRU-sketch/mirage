import assert from 'node:assert/strict'
import test from 'node:test'
import {waveGrid,waveRadius,waveHeight} from '../src/world/basins.ts'
import {Downwash,impulseCount} from '../src/world/downwash.ts'

test('Near water grid covers its exact patch with upward, non-degenerate triangles',()=>{
  const {positions:v,indices:i}=waveGrid()
  assert.ok(v.length/3<=65535)
  let area=0
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
    const y=(v[b+2]-v[a+2])*(v[c]-v[a])-(v[c+2]-v[a+2])*(v[b]-v[a])
    assert.ok(y>0)
    area+=y/2
  }
  assert.equal(area,4*waveRadius**2)
  for(let j=0;j<v.length;j+=3)assert.ok(Math.abs(v[j])<=waveRadius&&Math.abs(v[j+2])<=waveRadius&&v[j+1]===0)
})
test('A low flight deposits the same pressure trail at 20, 60 and 120 Hz',()=>{
  const pass=(hz:number)=>{
    const wash=new Downwash()
    for(let i=0;i<=hz*4;i++){
      const t=i/hz
      wash.follow({x:1029+t*4,y:201,z:361-t*2},t)
    }
    return wash.impulses
  }
  assert.deepEqual(pass(20),pass(60))
  assert.deepEqual(pass(60),pass(120))
  const recent=pass(60)
  assert.equal(recent.length,impulseCount*4)
  for(let i=0;i<recent.length;i+=4){
    const age=4-recent[i+3]
    assert.ok(age>0&&age<1.82)
    assert.ok(Math.abs(recent[i]-1045+age*4)<.001)
  }
})
test('Teleporting or scrubbing back clears the old surface disturbance',()=>{
  const wash=new Downwash()
  const at=(x:number,t:number)=>wash.follow({x,y:0,z:0},t)
  at(-14000,1);at(-14000,1.6);at(1010,1.65)
  assert.equal(wash.impulses[0],1010)
  assert.ok(wash.impulses[7]<0)
  at(1010,2.1);at(1010,0)
  assert.equal(wash.impulses[3],0)
  assert.ok(wash.impulses[7]<0)
})

test('Even a coincident storm trough stays above terrain with 10 cm bed clearance',()=>{
  let high=0,low=0
  for(let i=0;i<=24000;i++){
    const x=-14118.111+(i%51)*.5,z=-9940+(i%229)*.5
    const y=waveHeight(x,z,{x,z},i*.071,1,1)
    high=Math.max(y,high);low=Math.min(y,low)
  }
  assert.ok(low>-.087&&low<-.074)
  assert.ok(high>.117&&high<.132)
  assert.equal(Math.abs(waveHeight(47,2,{x:0,z:0},1,1,1)),0)
})
