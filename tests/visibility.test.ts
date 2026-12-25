import {test} from 'node:test'
import assert from 'node:assert/strict'
import {StreetSight,pushWalls} from '../src/world/visibility.ts'
import {rectangle} from '../src/world/mesh.ts'

const eye={x:0,y:2,z:0}
const mask=(w:number[],at=eye)=>{
  const s=new StreetSight()
  s.attach(1,new Float32Array(w),0,0)
  s.update(at,at.y)
  return s
}

test('only a front-facing, opaque wall rejects the entire volume behind it',()=>{
  const a:number[]=[]
  pushWalls(a,rectangle(0,-23,12,6,0),-1,5)
  const s=mask(a)
  assert.ok(s.hidden(0,0,-51,1,3))
  assert.ok(!s.hidden(0,0,-17,1,3))
  assert.ok(!s.hidden(0,0,-20.2,1,3))
  assert.ok(!s.hidden(0,0,-51,1,12))
  assert.ok(!s.hidden(0,-7,-51,1,5))
  assert.ok(!s.hidden(15,0,-51,1,3))
  assert.ok(!s.hidden(0,0,51,1,3))
  assert.ok(!mask([-6,-20,6,-20,-1,5]).hidden(0,0,-51,1,3))
  const inside=mask(a,{x:0,y:1,z:-23})
  assert.ok(!inside.hidden(0,0,-51,1,3))
})

test('a narrow gap stays open across the atan2 seam and during cell eviction',()=>{
  const w=[-12,-14,-12,-.05,-1,9,-12,.05,-12,11,-1,9]
  const s=mask(w)
  assert.ok(!s.hidden(-84,1,0,1,2))
  assert.ok(s.hidden(-84,1,3,1,2))
  assert.ok(s.hidden(-84,1,-3,1,2))
  s.detach(1)
  s.update(eye,2)
  assert.ok(!s.hidden(-84,1,3,1,2))
  s.attach(1,new Float32Array(w),0,0)
  s.update(eye,2)
  assert.ok(s.hidden(-84,1,3,1,2))
  s.update({...eye,y:7},7)
  assert.ok(!s.hidden(-84,1,-3,1,28))
  s.update(eye,2)
  s.enabled=false
  s.update(eye,2)
  assert.ok(!s.hidden(-84,1,3,1,2))
})

test('hidden cylinders have a physical segment intersection from all sampled boundary points',()=>{
  let state=1089,hidden=0
  function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  for(let run=0;run<70;run++){
    const angle=rand()*6.283185,xExtent=4+rand()*18,d=4+rand()*65
    const dx=Math.cos(angle),dz=Math.sin(angle),X=dx*d,Z=dz*d
    const ax=X-dz*xExtent,az=Z+dx*xExtent,bx=X+dz*xExtent,bz=Z-dx*xExtent
    const lower=rand()*8-4,upper=lower+4+12*rand(),y=rand()*20
    const s=mask([ax,az,bx,bz,lower,upper],{x:0,z:0,y})
    for(let i=0;i<200;i++){
      const k=.2+rand()*4,off=(rand()-.5)*3*xExtent*k
      const x=X*k-dz*off,z=Z*k+dx*off,r=.1+rand()*3,base=rand()*8-2,h=rand()*6
      if(!s.hidden(x,base,z,r,h))continue
      hidden++
      for(let j=0;j<32;j++){
        const xx=x+r*Math.cos(j*Math.PI/16),zz=z+r*Math.sin(j*Math.PI/16)
        const hit=d/(xx*dx+zz*dz)
        assert.ok(hit>0&&hit<1)
        assert.ok(Math.abs((-xx*dz+zz*dx)*hit)<=xExtent)
        assert.ok(y+(base-y)*hit>=lower&&y+(base+h-y)*hit<=upper)
      }
    }
  }
  assert.ok(hidden>1200)
})

test('cached visibility remains valid over the permitted camera displacement',()=>{
  const s=mask([8,-10,-8,-10,-4,10])
  assert.ok(s.hidden(0,0,-39,2,5,1.62))
  assert.ok(!s.hidden(33,0,-39,2,5,1.62))
  const drift=1.62
  let cases=0
  for(let x=-48;x<=48;x+=3)for(let y=-27;y<=42;y+=3){
    if(!s.hidden(x,y,-39,2,5,drift))continue
    cases++
    for(let t=0;t<36;t++){
      const a=t*2*Math.PI/36
      const ex=drift*Math.sin(a),ez=drift*Math.cos(a)
      for(let j=0;j<24;j++){
        const u=j*Math.PI/12,v=x+2*Math.cos(u),z=-39+2*Math.sin(u)
        const k=(-10-ez)/(z-ez)
        assert.ok(Math.abs(ex+(v-ex)*k)<8)
        const ey=eye.y+ex
        assert.ok(ey+(y-ey)*k> -4&&ey+(y+5-ey)*k<10)
      }
    }
  }
  assert.ok(cases>23)
})
