import test from 'node:test'
import {strict as assert} from 'node:assert'
import {Occlusion,walls} from '../src/world/occluders.ts'
import {Fabric,ivory} from '../src/world/design/fabric.ts'
import {carve} from '../src/world/design/openings.ts'
import {crystal,splitGlazing} from '../src/world/design/exhibition.ts'

test('Clipped doors and glass can never be mistaken for a solid room wall',()=>{
  const m=new Fabric()
  m.box(0,0,0,10,5,.2,ivory)
  m.box(0,0,4,10,5,.1,crystal)
  const index=splitGlazing(m)
  const panels=walls(m.packet(),index)
  assert.equal(panels.length,2)
  const test=new Occlusion()
  test.set({x:0,y:2,z:8},panels,.45)
  assert.ok(test.hides(0,1.2,-3,1,.77,.431))
  assert.ok(!test.hides(0,1.2,1,1,.77,.431))
  assert.ok(!test.hides(7,2,-3,1,1,.4))
  assert.ok(!test.hides(0,2,-.26,1,1,.4))
  assert.ok(!test.hides(0,6,-1,1,1,.4))
  carve(m,{x:0,y:-.2,z:0,w:2,h:3,a:0,d:2})
  const count=splitGlazing(m)
  test.set({x:0,y:2,z:8},walls(m.packet(),count))
  assert.ok(!test.hides(0,1.2,-3,.2,.2,.2))
})

test('Each occluded volume remains behind its rectangle for every allowed eye offset',()=>{
  const check=new Occlusion(),wall=new Fabric()
  const slack=.448,offsets=[-slack,0,slack],corners=[-1,1]
  let checked=0
  for(const angle of [.26,1.793,4.296,5.01]){
    const c=Math.cos(angle),s=Math.sin(angle)
    wall.data.length=wall.indices.length=0
    wall.box(0,0,0,10,6,.18,ivory,angle)
    const panels=walls(wall.packet(),wall.indices.length)
    const e={x:6*c-7*s,y:1.25,z:6*s+7*c}
    check.set(e,panels,slack)
    for(let x=-15;x<15;x+=1.345)for(let z=-15;z<15;z+=1.441)for(let y=-4;y<9;y+=1.693){
      if(!check.hides(x,y,z,.67,.74,.482))continue
      checked++
      for(const a of offsets)for(const h of offsets)for(const b of offsets){
        if(Math.hypot(a,h,b)>slack+.0001)continue
        const ex=e.x+a,ez=e.z+b,ey=e.y+h,d=ez*c-ex*s-.09
        for(const dx of corners)for(const dy of corners)for(const dz of corners){
          const u=x+.67*dx,v=z+.482*dz
          const t=d/(d-(v*c-u*s-.09))
          const p=c*(ex+(u-ex)*t)+s*(ez+(v-ez)*t),q=ey+(y+.74*dy-ey)*t
          assert.ok(t>0&&t<1&&Math.abs(p)<5&&q>0&&q<6)
        }
      }
    }
  }
  assert.ok(checked>400)
})
