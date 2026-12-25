import test from 'node:test'
import assert from 'node:assert/strict'
import {Network,Way} from '../src/world/network.ts'
import {routeFromPoints} from '../src/world/movement.ts'
import {streets,sidewalk} from '../src/world/streets.ts'
import {Ride} from '../src/world/ride.ts'
import type {Relief} from '../src/world/geo.ts'

// Deliberately non-planar, so reading terrain directly at a wheel
// instead of interpolating the visible triangles will fail the test.
const terrain={at:(x:number,z:number)=>124+.63*Math.sin(x*.248-z*.063)+.017*z+.003*x} as Relief
const coordinates=[[-40,10],[-26,14],[-7,12],[28,23],[49,46],[69,47]]
for(const [kind,flags] of [[Way.Local,0],[Way.Arterial,2],[Way.Arterial,1],[Way.Highway,3]] as const){
  test('tyre samples match tessellated pavement '+kind+' flags '+flags,()=>{
    const net=new Network(new ArrayBuffer(0))
    const r=routeFromPoints(coordinates,kind)
    r.flags=flags;r.width=kind===Way.Local?5:8
    net.routes.push(r)
    for(let i=0;i<r.points.length-3;i+=3)net.tiles[0].push({index:0,i})
    const {surface:{data:v,indices:ids},ranges}=streets(net,0,terrain)
    const ride=new Ride(net,terrain)
    for(let d=1;d<r.length-1;d+=1.374)for(const side of [-r.width*.5-sidewalk(r)*.662,-1.84,0,1.3,r.width*.5+sidewalk(r)*.706]){
      const p=ride.sample(r,d,side)
      let diff=Infinity
      for(let i=0;i<ranges[0];i+=3){
        const a=ids[i]*12,b=ids[i+1]*12,c=ids[i+2]*12
        const x=v[b]-v[a],z=v[b+2]-v[a+2]
        const dx=v[c]-v[a],dz=v[c+2]-v[a+2]
        const u=p.x-v[a],w=p.z-v[a+2]
        const det=x*dz-z*dx
        if(Math.abs(det)<.000001)continue
        const f=(u*dz-w*dx)/det,g=(x*w-z*u)/det
        if(Math.min(f,g,1-f-g)<-.00001)continue
        const y=v[a+1]+f*(v[b+1]-v[a+1])+g*(v[c+1]-v[a+1])
        diff=Math.min(diff,Math.abs(y-p.y))
      }
      assert.ok(diff<.000042,'road height error '+diff+' along '+d)
      const a={...ride.trace(r,d,side,1,2.803)!},b=ride.trace(r,d,side,-1,2.803)!
      assert.ok(Math.abs(a.y-b.y)<1e-6&&Math.abs(a.x-b.x)<1e-6)
      assert.ok(Math.abs(a.bank+b.bank)<1e-6&&Math.abs(a.grade+b.grade)<1e-6)
      assert.ok(Math.abs(a.dx+b.dx)<1e-6&&Math.abs(a.dz+b.dz)<1e-6)
    }
  })
}

test('a folded inside edge on an Entoto hairpin keeps both axles on the hill',()=>{
  const net=new Network(new ArrayBuffer(0))
  // Small survey excerpt, independent of changes in route numbering.
  const road=routeFromPoints([
    [1352,-10779.7],[1360.9,-10780.9],[1373,-10781.1],[1378.2,-10781.1],
    [1382.8,-10780.4],[1378.1,-10786.9],[1371.3,-10793.2],[1363.5,-10797.7]
  ],Way.Local)
  road.width=5.25
  const hill={at:(x:number,z:number)=>420+.23*Math.sin((x+z)*.61)+.07*(x-1380)} as Relief
  const ride=new Ride(net,hill)
  for(let n=0;n<=300;n++){
    const d=27+n*.05
    for(const sign of [-1,1]){
      const s=ride.sample(road,d,sign*1.3125)
      assert.ok(Math.abs(s.y-hill.at(s.x,s.z)-.124)<.47)
      const p=ride.trace(road,d,sign*1.3125,sign,2.845)
      if(p)assert.ok(Math.abs(p.y-s.y)<.51)
    }
  }
})
