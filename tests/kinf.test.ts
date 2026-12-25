import test from 'node:test'
import assert from 'node:assert/strict'
import {KinfLine,halt,lift} from '../src/world/kinf.ts'
import {Gazetteer,skyStops} from '../src/world/gazetteer.ts'
import {validPlace} from '../src/flight/frames.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {shuttle,skyport} from '../src/world/design/kinf.ts'
import {Relief} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sites from '../scripts/world/sites.json' with {type:'json'}

const bytes=gunzipSync(readFileSync('public/world/relief.bin.gz'))
const terrain=new Relief(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
grade(terrain)
const service=new KinfLine(terrain)

test('Kinf service loops, boards at each roof and has no overlapping arrivals',()=>{
  assert.equal(service.stops.length,10)
  assert.equal(service.count,19)
  for(const [i,stop] of service.stops.entries()){
    const t=service.legs[i].start+8.5
    const f=service.sample(0,t)
    assert.ok(f.onDeck&&f.station===i&&f.x===stop.x&&f.z===stop.z&&f.y===stop.y)
    const times=service.visits(i,t)
    assert.ok(times.docked&&times.door===1&&times.next>halt)
  }
  // The entire fleet advances exactly one station slot per headway.
  for(let time=0;time<=service.interval;time+=.125){
    const plane=Array.from({length:service.count},(_,i)=>service.sample(i,time))
    for(let i=0;i<plane.length;i++)for(let j=0;j<i;j++){
      const a=plane[i],b=plane[j]
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)>60)
    }
  }
})
test('Kinf transit paths clear the city height field and architectural envelopes',()=>{
  const mass=gunzipSync(readFileSync('public/world/mass.bin.gz'))
  const towers=sites.map(([n,x,z,r,h])=>({n,x:+x,z:+z,r:+r,h:terrain.at(+x,+z)+Number(h)}))
  for(const leg of service.legs)for(let t=0;t<leg.run;t+=.16){
    const p=service.sample(0,leg.start+halt+lift+t)
    for(const site of towers){
      if(site.n===leg.origin.tower||site.n===leg.target.tower)continue
      if(Math.hypot(site.x-p.x,site.z-p.z)>site.r+15)continue
      assert.ok(p.y>site.h+19,'Roof clearance at '+site.n)
    }
    for(let i=-10;i<=10;i+=5)for(let j=-10;j<=10;j+=5){
      const x=p.x+i,z=p.z+j
      const index=Math.floor(z/5+3072)*6144+Math.floor(x/5+3072)
      const height=terrain.at(x,z)+(mass[index]/12)**2
      assert.ok(p.y-height>26,'Ground clearance near '+leg.origin.tower)
    }
  }
})
test('Kinf motion is continuous through lift, rotation, braking and set-down',()=>{
  let previous=service.sample(0,0)
  const dt=.052
  for(let t=dt;t<=service.period+dt;t+=dt){
    const p=service.sample(0,t)
    const a=p.heading-previous.heading
    assert.ok(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.69*dt)
    assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z)<dt*56)
    assert.ok(Math.abs(p.y-previous.y)<dt*13)
    assert.ok(Math.abs(p.bank)<=.26)
    assert.ok(p.thrust>=0&&p.thrust<=1&&p.remaining>=0)
    previous=p
  }
})

test('All scales of the shuttle and terminal have finite, indexed triangles',()=>{
  const verify=(mesh:Fabric)=>{
    assert.ok(mesh.data.length>0&&mesh.data.length%12===0&&mesh.data.every(Number.isFinite))
    assert.ok(mesh.indices.length%3===0&&mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<mesh.data.length/12))
  }
  for(let i=0;i<=2;i++)verify(shuttle(i))
  for(let i=0;i<service.stops.length;i++){
    const shell=new Fabric(),detail=new Fabric(),fine=new Fabric()
    skyport(i)(shell,detail,fine)
    for(const m of [shell,detail,fine])verify(m)
  }
})

test('Search uses the schedule order, validates restored gates and distinguishes nearby streets',()=>{
  const gaz=new Gazetteer([],{places:[],names:[]})
  for(const name of ['kinf','ክንፍ','air shuttle','skyport'])assert.deepEqual(gaz.search(name),skyStops)
  for(const [i,p] of skyStops.entries()){
    assert.ok(validPlace(p))
    assert.ok(!validPlace({...p,x:p.x+.25}))
    assert.ok(!validPlace({...p,kinf:skyStops.length}))
    assert.ok(gaz.nearby(p)?.kinf===undefined)
    const gate=service.stops[i]
    assert.equal(p.x,gate.x)
    assert.equal(p.z,gate.z)
    const [x,z,,,pitch]=p.view!
    assert.ok(Math.hypot(x-p.x,z-p.z)<28&&pitch<0)
    for(let k=.036;k<service.interval;k+=.513){
      const time=service.legs[i].start+k
      const s=service.visits(i,time)
      const next=service.sample(service.count-1,time+s.next+.001)
      assert.ok(next.onDeck&&next.station===i)
      const now=service.sample(0,time)
      if(s.docked)assert.ok(now.onDeck&&Math.abs(now.remaining-s.leaves)<1e-5)
    }
  }
})

