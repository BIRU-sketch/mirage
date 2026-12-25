import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Relief} from '../src/world/geo.ts'
import {readingSeats,libraryCar,abrehot,bookFloor,readingPitch} from '../src/world/library.ts'
import {library} from '../src/world/design/library.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {Edges,Verge} from '../src/world/edges.ts'
import {hull} from '../src/flight/hull.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {replaced} from '../src/world/parcels.ts'
import {exposureField} from '../src/world/interiorLight.ts'

const bytes=(name:string)=>{
  const a=gunzipSync(readFileSync('public/world/'+name+'.bin.gz'))
  return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength) as ArrayBuffer
}
const ground=new Relief(bytes('relief'))
test('Abrehot replaces its parcel and all four floors have distinct reading positions',()=>{
  assert.ok(replaced(abrehot.x,abrehot.z))
  const seen=new Set<string>()
  for(const {x,y,z,dx,dz} of readingSeats){
    const u=abrehot.u(x,z),v=abrehot.v(x,z)
    assert.ok(Math.abs(u)>18&&Math.abs(u)<22&&Math.abs(v)<17)
    assert.ok(Math.abs(Math.hypot(dx,dz)-1)<.001)
    const level=Math.round((y-bookFloor)/readingPitch)
    assert.ok(Math.abs(libraryCar.levels[level]-y)<.01)
    seen.add([x,y,z].join())
  }
  assert.equal(seen.size,192)
})
test('Abrehot entrance, complete stair climbs and the lift shaft stay unobstructed in the authored mesh',()=>{
  const air=new Airspace(),layers:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  library(ground)(...layers)
  for(const layer of layers){
    const p=layer.packet()
    assert.ok(p.data.every(Number.isFinite))
    air.add(hull(p))
  }
  const flight=(a:number[],b:number[])=>{
    const start=new Vector3(...a),end=new Vector3(...b)
    air.move(start,end,end.clone().sub(start))
    assert.ok(end.distanceTo(new Vector3(...b))<.01,'Blocked '+a+' to '+b+' at '+end.toArray())
  }
  flight([1.62,1.58,37],[1.62,1.58,8])
  flight([0,1.35,-16.96],[0,readingPitch*3+1.35,-16.96])
  for(let j=0;j<3;j++){
    const p=(x:number,y:number)=>[x*Math.cos(j*Math.PI/2)+11.6*Math.sin(j*Math.PI/2),j*readingPitch+y+1.33,x*Math.sin(j*Math.PI/2)-11.6*Math.cos(j*Math.PI/2)]
    flight(p(-7.93,0),p(-6.42,0))
    flight(p(-6.42,0),p(-.92,readingPitch/2))
    flight(p(-.92,readingPitch/2),p(.92,readingPitch/2))
    flight(p(.92,readingPitch/2),p(6.42,readingPitch))
    flight(p(6.42,readingPitch),p(7.93,readingPitch))
  }
})
test('a closed corner receives less ambient light than the open centre of a furnished room',()=>{
  const g=new Fabric()
  g.box(2,0,0,8,4,8,[0,0,0,0],0,true)
  const {access:a,origin:o,shape:[w,h],spacing:s}=exposureField(g.packet(),.12)
  const at=(x:number,y:number,z:number)=>a[Math.floor((x-o[0])/s)+w*Math.floor((y-o[1])/s)+w*h*Math.floor((z-o[2])/s)]
  assert.ok(at(2,2,0)>at(-1.79,.21,-3.79)+40)
})
test('surveyed streetside walls, fence runs and point trees use a bounded cell directory',()=>{
  const records=new Edges(bytes('edges'))
  let walls=0,trees=0,fences=0
  for(let cell=0;cell<6400;cell++)if(records.any(cell)){
    records.forEach(cell,({x,z,u,v,type})=>{
      assert.ok(Math.hypot(u-x,v-z)>.5)
      if(type===Verge.Masonry)walls+=Math.hypot(u-x,v-z)
      if(type===Verge.Fence)fences+=Math.hypot(u-x,v-z)
    })
    records.forEach(cell,r=>{assert.equal(r.type,Verge.Tree);trees++},true)
  }
  assert.ok(walls>18000&&fences>17000&&trees>300)
})
