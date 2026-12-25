import test from 'node:test'
import assert from 'node:assert/strict'
import {sectors,sectorStride} from '../src/world/district.ts'
import {rectangle} from '../src/world/mesh.ts'

test('district visibility ranges respect all four levels and contain the full drawn volume',()=>{
  const n=360,records=new Float32Array(n*12),limits=[16,16,151,n]
  for(let i=0;i<n;i++){
    records.set([i*4.53-534,6-(i%3),i*.45-75,i%21+4,1+i%47,3+i%62,Math.cos(i*1.46),Math.sin(i*1.46),1,2,3,32+(i%5)*.51],i*12)
  }
  const result=sectors(records,limits)
  let sum=0
  const covered=new Set<number>()
  for(let j=0;j<result.length;j+=sectorStride){
    const [x,y,z,u,v,w,offset,size]=result.subarray(j,j+sectorStride)
    assert.equal(offset,sum)
    for(let k=offset;k<offset+size;k++){
      const [bx,by,bz,bh,bw,bd,c,s,,,,style]=records.subarray(k*12,k*12+12)
      for(const [a,b] of rectangle(bx,bz,bw,bd,Math.atan2(s,c))){
        assert.ok(Math.abs(a-x)<u&&Math.abs(b-z)<w)
        assert.ok(by+bh+style%16<y+v)
        assert.ok(by-Math.floor(style/16)>y-v)
      }
    }
    sum+=size
    covered.add(sum)
  }
  assert.equal(sum,n)
  for(const t of limits)assert.ok(covered.has(t))
  assert.equal(sectors(new Float32Array(0),[0,0,0,0]).length,0)
})
