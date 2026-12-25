import test from 'node:test'
import assert from 'node:assert/strict'
import {fromStreet,approach} from '../src/render/aperture.ts'
import {publicSites,cinema,laboratory} from '../src/world/venues.ts'

test('Thick, rotated doorway cones preserve edge rays during drone motion',()=>{
  for(const site of publicSites)for(const door of site.entries){
    const [x,z]=site.frame.at(door.x,door.z)
    const a=site.frame.a+(door.a??0),c=Math.cos(a),s=Math.sin(a)
    const point=(u:number,y:number,v:number)=>({x:x+c*u-s*v,y:site.base+(door.y??0)+y,z:z+s*u+c*v})
    for(const v of [3,12,60])for(const u of [-12,3,33])for(const y of [-1,.35,12]){
      const p=point(u,y,v),actual=point(u+.217,y-.318,v-.151)
      const gate=fromStreet(site,p,[],.449,.031)
      if(!gate)continue
      for(const i of [-1,1])for(const j of [0,1])for(const k of [-1,1]){
        const edge=point(i*door.w/2,j*door.h,k*door.d/2)
        for(const t of [1,1.1,2,4]){
          const x=actual.x+(edge.x-actual.x)*t
          const y=actual.y+(edge.y-actual.y)*t
          const z=actual.z+(edge.z-actual.z)*t
          assert.ok(gate.passes(x,y,z,0,0,0),site.key)
        }
      }
    }
  }
})
test('Opaque street glazing hides unexposed rooms but retains the threshold',()=>{
  const f=cinema.frame
  const eye=(u:number,v:number)=>{
    const [x,z]=f.at(u,v)
    return {x,y:cinema.base+1,z}
  }
  const front=fromStreet(cinema,eye(0,29),[],.449,.031)!
  const far=eye(0,0),side=eye(14,8)
  assert.equal(front.passes(far.x,far.y,far.z,.3,.4,.3),true)
  assert.equal(front.passes(side.x,side.y,side.z,.3,.4,.3),false)
  assert.equal(fromStreet(cinema,eye(0,16.29),[],.449,.031),undefined)
  assert.equal(fromStreet(cinema,eye(0,-26),[],.449,.031)?.closed,true)
  const {x,z}=laboratory.frame
  const p={x,y:laboratory.base+1,z}
  assert.equal(fromStreet(laboratory,p,[{normal:{x:0,y:1,z:0},constant:-p.y-35}],.449,.031)?.closed,true)
})

test('Opaque buildings stream by entrance, with a lead for speed and a distinct exit distance',()=>{
  for(const site of publicSites.filter(v=>v.entryGlazing)){
    for(const door of site.entries){
      const [x,z]=site.frame.at(door.x,door.z)
      const eye={x,y:site.base+(door.y??0)+1.1,z}
      assert.equal(approach(site,eye,false,false,0),3,site.key)
      assert.equal(approach(site,eye,true,false,0),3,site.key)
    }
    const g=site.entries[0],[x,z]=site.frame.at(g.x,g.z)
    const elevated=(h:number)=>({x,z,y:site.base+(g.y??0)+g.h+g.w/2+h})
    // Use one doorway to isolate the two limits from adjacent entrances.
    const single={...site,entries:[g]}
    assert.equal(approach(single,elevated(55),false,false,0),Infinity)
    assert.ok(Number.isFinite(approach(single,elevated(55),false,true,0)))
    assert.ok(Number.isFinite(approach(single,elevated(55),false,false,13)))
    assert.equal(approach(single,elevated(55),true,false,13),Infinity)
    assert.equal(approach(single,elevated(110),false,true,500),Infinity)
  }
})
