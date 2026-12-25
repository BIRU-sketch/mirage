import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {Airspace} from '../src/flight/airspace.ts'
import {hull} from '../src/flight/hull.ts'
import {Sweep,rotorRadius as R} from '../src/flight/sweep.ts'
import {Geometry,type Surface} from '../src/world/mesh.ts'

const stone:Surface=[0,0,0,0]
const near=(a:number,b:number,d=.007)=>assert.ok(Math.abs(a-b)<d,`${a} should be within ${d} m of ${b}`)
function shoot(world:Airspace,from:V,to:V){
  const v=to.clone().sub(from).multiplyScalar(12.5)
  world.move(from,to,v)
  return {p:to,v}
}
function scene(g:Geometry){
  const model=new Airspace()
  model.add(hull(g.packet()))
  return model
}

test('full throttle and a missed frame cannot skip a thin wall or roof',()=>{
  const g=new Geometry()
  g.box(0,0,0,5,16,.03,stone)
  g.quad([10,16,-4],[10,16,4],[18,16,4],[18,16,-4],stone)
  const s=scene(g)
  for(const side of [-1,1]){
    const {p,v}=shoot(s,new V(0,8,side*60),new V(0,8,-side*42.4))
    near(p.z*side,R+.015);near(v.z,0)
    const {p:up}=shoot(s,new V(14,16+side*4,0),new V(14,16-side*4,0))
    near((up.y-16)*side,R)
  }
})
test('glancing impact preserves speed along a wall and then stops in a corner',()=>{
  const g=new Geometry()
  g.box(-1,0,0,2,10,200,stone)
  g.box(0,0,-11,200,10,2,stone)
  const s=scene(g)
  const {p,v}=shoot(s,new V(4,2,7),new V(-3,2,-5))
  near(p.x,R);near(p.z,-5);near(v.x,0);near(v.z,-150)
  const end=shoot(s,p,new V(-3,2,-20))
  near(end.p.x,R);near(end.p.z,-10+R);near(end.v.length(),0)
  const reverse=shoot(s,end.p,new V(3,3,0))
  near(reverse.p.x,3);near(reverse.p.z,0)
})
test('narrow doorway tests lintel, jamb, both sides and the corner of the opening',()=>{
  const g=new Geometry()
  for(const side of [-1,1])g.box(side*2.54,0,0,4,3,.16,stone)
  g.box(0,2.15,0,1.08,.85,.16,stone,0,true)
  const s=scene(g)
  for(const d of [-1,1]){
    const through=(x:number,y:number)=>shoot(s,new V(x,y,5*d),new V(x,y,-6*d))
    near(through(0,1.35).p.z*d,-6)
    near(through(.28,1.35).p.z*d,-6)
    near(through(.8,1.35).p.z*d,.08+R)
    near(through(.03,2.43).p.z*d,.08+R)
    assert.ok(through(.48,2.04).p.z*d>0)
  }
})
test('rounded silhouette contacts distinguish edge and vertex from a ray miss',()=>{
  const g=new Geometry()
  g.triangle([0,0,0],[8,0,0],[0,8,0],stone)
  const h=hull(g.packet())
  for(const x of [-.08,1]){
    const y=-.124
    const t=new Sweep().begin(new V(x,y,9),new V(0,0,-12))
    t.mesh(h)
    near(t.time,(9-Math.sqrt(R*R-y*y-Math.min(x,0)**2))/12,1e-7)
    near(t.normal.length(),1,1e-7)
  }
})
test('a non-convex open court and an inclined rooftop keep their actual geometry',()=>{
  const g=new Geometry()
  g.cap([[0,0],[10,0],[10,3],[3,3],[3,10],[0,10]],9,stone)
  g.quad([0,0,0],[0,0,10],[10,5,10],[10,5,0],stone)
  const s=scene(g)
  near(shoot(s,new V(1,15,6),new V(1,0,6)).p.y,9+R)
  const {p,v}=shoot(s,new V(6,15,6),new V(6,0,6))
  near((2*p.y-p.x)/Math.sqrt(5),R);near(v.y*2-v.x,0)
})
test('switching from a district proxy to the resident shell and back never leaves a stale wall',()=>{
  const d=new Airspace(),id=3240
  const block=new Float32Array([8,0,10,10,8,6,0,1,2,0,0,32])
  const fly=()=>shoot(d,new V(8,2,1),new V(8,2,20)).p.z
  d.district(id,block)
  near(fly(),6-R)
  const g=new Geometry()
  g.box(8,0,10,6,10,4,stone)
  d.detail(id,hull(g.packet()))
  near(fly(),8-R)
  d.detail(id)
  near(fly(),6-R)
  d.unload(id)
  near(fly(),20)
})
test('broad phase prunes distant faces and local precision holds at 20 km',()=>{
  const g=new Geometry()
  for(let j=0;j<2000;j++)g.box(20000-j*10,0,20000,6,4,6,stone,j*.01)
  const s=scene(g)
  const {p}=shoot(s,new V(20000,2,19994),new V(20000,2,20006))
  near(p.z,19997-R)
  assert.ok(s.tested<16)
  const {p:clearance}=shoot(s,new V(20000,2,19996.99),new V(20000,2,19996.99))
  near(clearance.z,19997-R)
})
