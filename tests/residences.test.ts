import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {hull} from '../src/flight/hull.ts'
import {Airspace} from '../src/flight/airspace.ts'
import type {Building} from '../src/world/massing.ts'
import {rectangle,Geometry} from '../src/world/mesh.ts'
import {clearRoom,planHome} from '../src/world/floorplan.ts'
import {openParcel} from '../src/world/design/openings.ts'
import {dwelling} from '../src/world/design/dwelling.ts'
import {extrude} from '../src/world/design/blocks.ts'
import {inside,type Relief} from '../src/world/geo.ts'

const flat={at:()=>3} as unknown as Relief
test('furnishing bounds never extend across a notch in an L or U plan',()=>{
  const outline:[number,number][]=[[-4,0],[-4,-6],[-1,-6],[-1,-1.834],[2,-1.834],[2,-8],[4,-8],[4,0]]
  const b=clearRoom(outline)
  for(let z=-.01;z>-b.depth;z-=.145)for(let x=b.left+.001;x<b.right;x+=.167)assert.ok(inside(x,z,outline))
})

function address(floors:number,ring:boolean):Building{
  const [x,z,w,d,a]=[-6050.53,9741.19,11.26,8.52,.621]
  return {x,z,y:3.095,ring:ring?rectangle(x,z,w,d,a):[],corners:ring?4:0,
    h:3.32*floors,level:0,roof:2,sink:1.63,kind:2,seed:41,pitch:1.16,terrace:false,w,d,a}
}
for(const folded of [true,false])for(const floors of [1,2,4]){
  test('enter and leave '+floors+' floors '+(folded?'with survey ring':'with a rectangular roof'),()=>{
    const b=address(floors,folded)
    const plan=planHome(b,flat)!
    assert.ok(plan)
    assert.equal(plan.floors,floors)
    const g=new Geometry()
    extrude(g,b,[],flat)
    const shell=g.packet(),old=shell.indices.slice()
    const world=new Airspace()
    world.add(hull(shell))
    const fly=(u:number,v:number,z:number)=>{
      const point=(z:number)=>new V(...[plan.frame.at(u,z)[0],plan.base+1.46,plan.frame.at(u,z)[1]])
      const a=point(v),t=point(z)
      world.move(a,t,new V().subVectors(t,a))
      return plan.frame.v(t.x,t.z)
    }
    assert.ok(fly(0,3,-1)>.23)
    const aperture=openParcel(shell,plan.entry,0,shell.indices.length)!
    assert.ok(aperture)
    const release=world.add(hull(aperture.packet))
    const {m,lift,core}=dwelling(plan,'test')
    assert.equal(!!lift,floors>1)
    assert.equal(!!core.stair,floors>1)
    const room=m.packet()
    assert.ok(room.data.every(Number.isFinite))
    const clear=world.add(hull(room))
    assert.ok(fly(0,3,-1.29)<-1.27)
    assert.ok(fly(0,-1.29,3)>2.98)
    assert.ok(fly(-1.04,3,-1.29)>.23)
    clear();release();aperture.restore()
    assert.deepEqual(shell.indices,old)
    assert.ok(fly(0,3,-1)>.23)
  })
}

import {Car} from '../src/flight/lift.ts'
import {libraryCar} from '../src/world/library.ts'

test('a lift locks its landing before moving and opens only at the chosen floor',()=>{
  const car=new Car(libraryCar)
  assert.equal(car.call(-1,true),false)
  assert.equal(car.call(3,true),true)
  assert.equal(car.call(2,true),false)
  for(let i=0;i<410;i++){
    const y=car.height
    if(!car.advance(.025))break
    assert.ok(car.height>=y)
    if(car.height!==y)assert.equal(car.doors,0)
    if(car.doors>0)assert.equal(car.height,car.spec.levels[car.level])
  }
  assert.equal(car.height,libraryCar.levels[3])
  assert.equal(car.stage,'idle')
  assert.equal(car.doors,1)
  assert.equal(car.riding,false)
  assert.ok(car.call(0,false))
  while(car.advance(.063))assert.equal(car.riding,false)
  assert.equal(car.level,0)
  assert.equal(car.height,libraryCar.levels[0])
})
