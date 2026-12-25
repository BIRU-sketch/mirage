import test from 'node:test'
import assert from 'node:assert/strict'
import {walkAisle,aisle} from '../src/world/aisles.ts'
import {routeFromPoints} from '../src/world/movement.ts'
import {Way} from '../src/world/network.ts'
type Position={d:number,z:number,dx:number,dz:number,travel:number,weight:number}
function buyers(length:number,key:number,t:number,pop:number){
  const street=routeFromPoints([[0,0],[length,0]],Way.Local)
  const result=new Map<number,Position>()
  walkAisle(aisle(street,key),t,pop,(id,d,z,s,travel,weight,turn)=>{
    if(result.has(id))throw Error('Repeated resident '+id)
    result.set(id,{d,z,dx:s*Math.cos(turn),dz:-s*Math.sin(turn),travel,weight})
  })
  return result
}
test('Identity, velocity and strides stay continuous around both ends of a trading street',()=>{
  for(let t=0;t<120;t+=.079){
    const first=buyers(36,741,t,.84)
    const second=buyers(36,741,t+.05,.84)
    assert.equal(first.size,second.size)
    for(const [id,a] of first){
      const b=second.get(id)!
      assert.equal(a.weight,b.weight)
      const distance=Math.hypot(a.d-b.d,a.z-b.z)
      assert.ok(distance>.03&&distance<.10)
      assert.ok(Math.abs(distance-(b.travel-a.travel))<.008)
      assert.ok(a.dx*b.dx+a.dz*b.dz>.997)
      if(a.weight===1)continue
      const partner=first.get(id^1)!
      assert.equal(a.weight+partner.weight,2)
      const lateral=(partner.z-a.z)*a.dx-(partner.d-a.d)*a.dz
      assert.ok(lateral*(a.weight-1)>0)
    }
  }
})
test('Paired walkers clear the cart track, stalls and neighbouring groups',()=>{
  let closest=10,people=0
  for(let length=20;length<=401;length+=5)for(const pop of [.3,.47,.84,1,1.3]){
    for(const time of [0,13.1,1318]){
      const list=[...buyers(length,83+length,time,pop).values()].sort((a,b)=>a.d-b.d)
      people+=list.length
      for(let i=0;i<list.length;i++){
        const a=list[i]
        assert.ok(Math.abs(a.z)<2.245&&a.d>2.7&&a.d<length-2.7)
        if(a.d>5&&a.d<length-5)assert.ok(Math.abs(a.z)>1.42)
        for(let j=i+1;j<list.length&&list[j].d<a.d+1;j++){
          closest=Math.min(closest,Math.hypot(a.d-list[j].d,a.z-list[j].z))
        }
      }
    }
  }
  console.log('Measured',people,'walking positions. Closest spacing',closest)
  assert.ok(closest>.575)
  assert.equal(buyers(200,1007,1,0).size,0)
})

import {portrait,shopperType,wardrobe} from '../src/world/outfits.ts'
test('Partners retain different portraits and tops across district refreshes',()=>{
  for(let id=545120000;id<545230000;id+=4){
    const a=shopperType(id),b=shopperType(id+1)
    assert.notEqual(portrait(id,a),portrait(id+1,b,true))
    const x=wardrobe(id,a),y=wardrobe(id+1,b,true)
    assert.notEqual(x%64,y%64)
    if(a===b&&(a===2||a===3))assert.notEqual(x>>6,y>>6)
  }
})
