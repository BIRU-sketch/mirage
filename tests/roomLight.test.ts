import test from 'node:test'
import assert from 'node:assert/strict'
import {Fabric,light,stone} from '../src/world/design/fabric.ts'
import {crystal} from '../src/world/design/exhibition.ts'
import {illuminate} from '../src/world/roomLight.ts'
import {exposureField} from '../src/world/interiorLight.ts'

test('Interpolated room lighting preserves contact occlusion, all corners and every coarse sample',()=>{
  const m=new Fabric()
  m.box(.38,-.047,-.298,9.364,.046,7.615,stone(0x888888))
  m.box(-1.412,0,1.217,.731,1.523,1.739,stone(0xaa8877))
  m.box(-4.417,0,0,.271,3.446,7.537,crystal)
  m.box(.814,3.624,.271,5.723,.067,.174,light(0xfffab3,1.128,1.41),0,true)
  const packet=m.packet()
  for(const grid of [.167,.213,.256]){
    const precise=illuminate(exposureField(packet,grid),packet)
    const dense=precise.access,[w,h,d]=precise.shape
    const approx=illuminate(exposureField(packet,grid),packet,3)
    assert.equal(approx.access.length,4*w*h*d)
    assert.equal(approx.emitters,precise.emitters)
    assert.ok(approx.emitters!>3)
    let err=0
    for(let z=0;z<d;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(x+w*(y+h*z))
      assert.equal(approx.access[p],dense[p])
      for(let j=1;j<4;j++){
        const delta=Math.abs(approx.access[p+j]-dense[p+j])
        if(x%3===0&&y%3===0&&z%3===0)assert.ok(delta<=1)
        err+=delta
      }
    }
    assert.ok(err/(3*w*h*d)<3.5)
  }
})
