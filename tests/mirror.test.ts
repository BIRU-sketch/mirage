import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {projectGlass} from '../src/render/silver.ts'
import {mirrors} from '../src/world/occluders.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {standingGlass} from '../src/world/design/regency.ts'

test('A recessed mirror fills its off-axis capture from either side of the frame',()=>{
  const room=new Fabric()
  standingGlass(room,-37,1,3.6,2.41,2.69,1.57)
  room.place(41,166,-4040,-1.479)
  const panels=mirrors(room.packet())
  assert.equal(panels.length,1)
  const g=panels[0],cam=new PerspectiveCamera()
  for(const p of [-4.5,2.16,.2]){
    projectGlass(cam,new Vector3(g.x-g.b*6+g.a*p,g.y+p,g.z+g.a*6+g.b*p),g)
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const q=new Vector3(g.x+sx*g.w*g.a,g.y+sy*g.h,g.z+sx*g.w*g.b).project(cam)
      assert.ok(Math.abs(q.x+sx)<.002&&Math.abs(q.y-sy)<.002)
    }
  }
})
