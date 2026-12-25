import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {areas,edgeTrees,fields,gardenRoutes,lapLength,runningLoop,sportsGrounds,sportsLap,sportsFloor} from '../src/world/sportPark.ts'
import {grade} from '../src/world/gardens.ts'
import {Network} from '../src/world/network.ts'
import {Relief} from '../src/world/geo.ts'
import {replaced} from '../src/world/parcels.ts'
import {sportPark} from '../src/world/design/sportsGrounds.ts'
import {Fabric} from '../src/world/design/fabric.ts'
function load(id:string){
  const data=gunzipSync(readFileSync('public/world/'+id+'.bin.gz'))
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength) as ArrayBuffer
}
const terrain=new Relief(load('relief'))
grade(terrain)

test('The Kazanchis perimeter closes after 800 horizontal metres with three continuous lanes',()=>{
  const lap=runningLoop.reduce((sum,s)=>sum+s.length,0)
  assert.ok(Math.abs(lap-800)<1e-8)
  assert.deepEqual(sportsLap(0),sportsLap(-lapLength))
  for(const lane of [-2.15,0,2.15])for(let s=0;s<800;s+=.25){
    const {x,z,dx,dz}=sportsLap(s,lane),next=sportsLap(s+.25,lane)
    assert.ok(sportsGrounds(x,z))
    assert.ok(Math.hypot(dx,dz)>.98)
    assert.ok(Math.abs(terrain.at(x,z)-terrain.at(next.x,next.z))<.035)
    assert.ok(!areas.some(b=>b.contains(x,z,.08)),String(s))
  }
})
test('Level facilities, paths, trees and visitor routes share the terrain and leave one another room',()=>{
  const network=new Network(load('streets'))
  const trees=edgeTrees()
  assert.ok(trees.length>95)
  for(const [x,z] of trees){
    assert.ok(sportsGrounds(x,z)&&network.space.distance(x,z)>1.35)
    assert.ok(areas.every(b=>!b.contains(x,z,3.9)))
  }
  for(const [name,a] of Object.entries(fields)){
    for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
      const [x,z]=a.at(a.w*(i/20-.5),a.d*(j/20-.5))
      assert.ok(replaced(x,z),name)
      assert.ok(network.space.distance(x,z)>1.1,name)
      assert.ok(areas.every(b=>a===b||!b.contains(x,z)),name)
      assert.ok(a.y>terrain.at(x,z)&&a.y<terrain.at(x,z)+3.36,name)
    }
    assert.ok(sportsFloor(a.x,a.z)>a.y)
  }
  for(const p of gardenRoutes)for(let j=1;j<p.length;j++)for(let k=0;k<=50;k++){
    const [x,z]=p[j].map((a,i)=>a*k/50+p[j-1][i]*(1-k/50))
    assert.ok(areas.every(b=>!b.contains(x,z,1.31)))
  }
})
test('A long wall can cross the outside lane even when its centre lies beyond the park',()=>{
  assert.equal(sportsGrounds(1679.38,-3793.81),false)
  assert.ok(replaced(1679.38,-3793.81,13.1,8.4,88.29*Math.PI/180))
  assert.ok(!replaced(1699,-3793.81,13.1,8.4,88.29*Math.PI/180))
})
test('The athletics terraces and grounds stay within their mesh budgets',()=>{
  const drafts:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  sportPark(terrain)(...drafts)
  for(const [i,m] of drafts.entries()){
    assert.ok(m.indices.length>1600&&m.indices.length/3<[5000,18200,23900][i])
    assert.ok(m.data.every(Number.isFinite)&&m.indices.every(k=>k*12<m.data.length))
  }
})
