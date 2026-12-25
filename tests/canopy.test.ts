import test from 'node:test'
import assert from 'node:assert/strict'
import {specimen,TreeKind} from '../src/world/design/canopy.ts'

test('canopy prototypes are finite, anchored and retain their crown at both distances',()=>{
  for(const kind of Object.values(TreeKind)){
    const a=specimen(kind,false),b=specimen(kind,true)
    assert.ok(a.indices.length<b.indices.length)
    assert.ok(a.indices.length<=660*3)
    assert.ok(b.indices.length<=4400*3)
    for(const {data:v,indices:f} of [a,b]){
      let high=-Infinity,low=Infinity,tips=0,trunk=0
      for(let i=0;i<v.length;i+=12){
        assert.ok(Math.abs(1-Math.hypot(v[i+3],v[i+4],v[i+5]))<.00002)
        high=Math.max(v[i+1],high)
        low=Math.min(v[i+1],low)
        if(v[i+8]){
          assert.ok(v[i+8]>=1&&v[i+8]<=4&&v[i+6]>=0&&v[i+6]<=1&&v[i+7]>=0&&v[i+7]<=1)
          if(v[i+9]>0)tips++
        }else{
          assert.equal(v[i+9],0)
          trunk++
        }
      }
      assert.ok(high>.9&&high<1.15&&low<-.035&&low>-.16&&tips>10&&trunk>20)
      assert.ok(v.every(Number.isFinite))
      assert.ok(f.every(i=>i<v.length/12))
      for(let k=0;k<f.length;k+=3){
        const a=f[k]*12,b=f[k+1]*12,c=f[k+2]*12
        const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
        const p=v[c]-v[a],q=v[c+1]-v[a+1],r=v[c+2]-v[a+2]
        assert.ok(Math.hypot(y*r-q*z,z*p-r*x,x*q-p*y)>1e-9)
      }
    }
  }
})
