import test from 'node:test'
import assert from 'node:assert/strict'
import {Relief} from '../src/world/geo.ts'
import {bedSize,impressions,meadowRange,meadowStep,seedMeadow,stride} from '../src/world/meadow.ts'

const samples=new Float32Array(1537*1537)
for(let j=0;j<1537;j++)for(let i=0;i<1537;i++)samples[j*1537+i]=i*4-j*2
const terrain:Relief=Object.assign(Object.create(Relief.prototype),{samples})
const x=-9300,z=14400
function empty(x:number,z:number){
  return {x,z,size:384,span:192,occupied:new Uint8Array(384*384)}
}
test('a fully open patch fits the GPU buffer and follows height and both slopes',()=>{
  const vertices=seedMeadow(terrain,empty(x,z),x,z)
  assert.ok(vertices.length/stride>=Math.PI*(meadowRange-1)**2&&vertices.length/stride<11000)
  for(let i=0;i<vertices.length;i+=stride){
    const [a,h,b,choice,sx,sz]=vertices.subarray(i,i+stride)
    assert.ok(Math.abs(terrain.at(a,b)-h)<.0004)
    assert.ok(choice>=0&&choice<1)
    assert.ok(Math.abs(sx-.125)<.0001&&Math.abs(sz+.0625)<.0001)
  }
})

test('crossing a window boundary keeps all overlapping plants and their contact shade',()=>{
  const mask=empty(x,z)
  const a=seedMeadow(terrain,mask,x,z)
  const b=seedMeadow(terrain,mask,x+meadowStep,z)
  const overlap=(p:Float32Array)=>{
    const r=[]
    for(let j=0;j<p.length;j+=stride)
      if(Math.hypot(p[j]-x-8,p[j+2]-z)<43)r.push(...p.subarray(j,j+stride))
    return r
  }
  assert.deepEqual(overlap(a),overlap(b))
  const m=impressions(x,z,a),n=impressions(x+meadowStep,z,b)
  assert.ok(m.some(k=>k>200))
  for(let j=-100;j<100;j++){
    const mid=bedSize*(bedSize/2+j)+bedSize/2,other=mid-meadowStep*4
    assert.deepEqual(m.subarray(mid-64,mid+64),n.subarray(other-64,other+64))
  }
})

test('water, roads, structures and reserved event grounds stay clear',()=>{
  const mask=empty(x,z)
  const width=mask.size
  for(let j=0;j<width;j++)mask.occupied.fill(1,j*width+width/2-16,j*width+width/2+16)
  const p=seedMeadow(terrain,mask,x,z)
  assert.ok(p.length>stride*3000)
  for(let j=0;j<p.length;j+=stride)assert.ok(Math.abs(p[j]-x)>=8)
  mask.occupied.fill(1)
  assert.equal(seedMeadow(terrain,mask,x,z).length,0)
  for(const [cx,cz] of [[3510,0],[0,-3402],[-392,-3686],[20610,0]]){
    assert.equal(seedMeadow(terrain,empty(cx,cz),cx,cz).length,0)
  }
})
