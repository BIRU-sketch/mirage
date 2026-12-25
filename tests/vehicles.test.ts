import test from 'node:test'
import assert from 'node:assert/strict'
import {classic} from '../src/world/design/motor/classic.ts'
import {saloon} from '../src/world/design/motor/saloon.ts'
import {minivan,coach} from '../src/world/design/motor/transit.ts'

for(const [name,generate] of [['fastback',()=>saloon()],['electric crossover',()=>saloon(true)],['minibus',minivan],['city bus',coach],['restored taxi',classic]] as const){
  test(name+' has finite normals, intact wheel openings and bounded draw cost',()=>{
    const {indices:ids,data:a}=generate(),count=a.length/12
    assert.ok(a.every(Number.isFinite))
    assert.ok(ids.length/3<10000&&ids.every(id=>id>=0&&id<count))
    const centers=new Set<string>()
    let plates=0
    for(let i=0;i<a.length;i+=12){
      const n=Math.hypot(a[i+3],a[i+4],a[i+5])
      assert.ok(Math.abs(n-1)<.00001)
      if(a[i+8]===23)plates++
      if(a[i+8]===20&&a[i+6]===0&&a[i+7]===0)centers.add([a[i],a[i+2]].join(','))
    }
    assert.equal(centers.size,4)
    assert.equal(plates,8)
    for(let i=0;i<ids.length;i+=3){
      const j=ids[i]*12,k=ids[i+1]*12,l=ids[i+2]*12
      const x=a[k]-a[j],y=a[k+1]-a[j+1],z=a[k+2]-a[j+2]
      const u=a[l]-a[j],v=a[l+1]-a[j+1],w=a[l+2]-a[j+2]
      const area2=Math.hypot(y*w-z*v,z*u-x*w,x*v-u*y)
      assert.ok(area2>1e-10)
    }
  })
}

test('intermediate passenger models keep the four wheel centres and footprint',()=>{
  for(const fn of [(mid:boolean)=>saloon(false,mid),(mid:boolean)=>saloon(true,mid),minivan,coach,classic]){
    const full=fn(false),mid=fn(true)
    const dimensions=(data:number[])=>{
      const range=[0,0,0]
      const wheels=new Set<string>()
      for(let i=0;i<data.length;i+=12){
        if(data[i+8]===20&&data[i+6]===0&&data[i+7]===0)wheels.add([data[i],data[i+1]].join(','))
        for(let k=0;k<3;k++)range[k]=Math.max(range[k],Math.abs(data[i+k]))
      }
      return {range,wheels}
    }
    const a=dimensions(full.data),b=dimensions(mid.data)
    assert.deepEqual(a.wheels,b.wheels)
    assert.ok(mid.data.every(Number.isFinite))
    assert.ok(mid.indices.length/3<=780)
    for(let j=0;j<3;j++)assert.ok(Math.abs(a.range[j]-b.range[j])<.312)
  }
})
