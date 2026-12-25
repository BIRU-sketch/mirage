import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {commercialBank as cbe,publicSites,interiorAt,liftAt,landingOf} from '../src/world/venues.ts'
import {framework,cutEntrances} from '../src/world/design/access.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {headquarters} from '../src/world/design/headquarters.ts'
import {cbe as tower} from '../src/world/design/banks.ts'
import {hull} from '../src/flight/hull.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {Car} from '../src/flight/lift.ts'
import {inside} from '../src/world/geo.ts'

test('each public space has a distinct key, valid landings and a traceable exterior door',()=>{
  const keys=new Set<string>()
  for(const v of publicSites){
    assert.ok(!keys.has(v.key));keys.add(v.key)
    assert.ok(v.entries.length>0)
    assert.ok(v.levels[0]===0)
    assert.ok(v.ceiling>v.levels.at(-1)!+1.77)
    for(let i=1;i<v.levels.length;i++)assert.ok(v.levels[i]-v.levels[i-1]>2.03)
    if(v.car)assert.ok(inside(v.car.x,v.car.z,v.perimeter))
  }
})
test('the CBE visitor route enters by the canopy, turns at the reception desk and reaches the lift',()=>{
  const world=new Airspace()
  const {base,frame:f}=cbe
  const outer:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  tower(...outer)
  for(const g of outer){
    g.place(f.x,146.726,f.z,f.a)
    cutEntrances('CBE',g)
    world.add(hull(g.packet()))
  }
  const baseMesh=new Fabric()
  framework(baseMesh,cbe)
  world.add(hull(baseMesh.place(f.x,base,f.z,f.a).packet()))
  for(const i of [0,1,23,47,48]){
    const hall=new Fabric()
    headquarters(hall,cbe,i)
    const packet=hall.place(f.x,base+cbe.levels[i],f.z,f.a).packet()
    assert.ok(packet.data.every(Number.isFinite))
    assert.ok(packet.indices.length<120000)
    world.add(hull(packet))
  }
  const point=(u:number,z:number,h:number)=>{
    const [x,w]=f.at(u,z)
    return new V(x,base+h,w)
  }
  const check=(p:V,q:V)=>{
    const target=q.clone()
    world.move(p,target,q.clone().sub(p))
    assert.ok(q.distanceTo(target)<.01,'Stopped at '+target.toArray()+' from '+p.toArray()+' to '+q.toArray())
  }
  check(point(0,30,1.47),point(0,8,1.47))
  check(point(0,-31,1.47),point(0,-10,1.47))
  check(point(0,-10,1.47),point(11.49,-10,1.47))
  for(const s of [-1,1]){
    check(point(35*s,0,1.47),point(17.194*s,0,1.47))
    check(point(17.194*s,0,1.47),point(17.194*s,5.644,1.47))
    check(point(17.194*s,5.644,1.47),point(11.49,5.644,1.47))
  }
  check(point(0,8,1.47),point(11.49,8,1.47))
  check(point(11.49,8,1.47),point(11.49,-17.113,1.47))
  check(point(11.49,-17.113,1.47),point(11.49,-17.113,192.68))
  check(point(11.49,-17.113,192.68),point(11.49,12.1,192.68))
  check(point(11.49,12.1,192.68),point(0,12.1,192.68))
  const start=point(0,12.1,192.68),end=point(0,42,192.68)
  world.move(start,end,end.clone().sub(start))
  assert.ok(f.v(end.x,end.z)<19.3)
  assert.equal(interiorAt(start.x,start.y,start.z),cbe)
  assert.equal(landingOf(cbe,start.y),48)
})
test('the express car reaches every storey without opening in the travelling section',()=>{
  const spec=liftAt(cbe)!
  const car=new Car(spec)
  assert.equal(spec.levels.length,49)
  assert.ok(car.call(48,true))
  let seconds=0
  for(let i=0;i<2000;i++){
    if(!car.advance(1/55))break
    if(car.stage==='travel')assert.equal(car.doors,0)
    seconds+=1/55
  }
  assert.equal(car.level,48)
  assert.ok(seconds<30&&seconds>15)
  assert.ok(car.call(0,false))
})

import {walkthrough} from './tour.ts'
import {nationalMuseum} from '../src/world/design/museum.ts'
import {museumGallery} from '../src/world/design/museumGallery.ts'
import {historyMuseum as museum,belowGrade} from '../src/world/venues.ts'
test('National Museum front steps, floor openings, stairs, basement and lift form a continuous visitor route',()=>{
  const {frame:f}=museum
  const {fly,stop,lift,stairs}=walkthrough(museum,museumGallery,nationalMuseum,[f.x,263.95,f.z,f.a])
  fly([0,18,3.114],[0,13,4.977],[0,4.25,4.977],[-7.593,4.25,4.977],[-7.593,2.576,4.977])
  lift()
  stairs()
  fly([-7.593,3.741,1.6],[0,3.741,1.6],[0,1.349,1.6])
  stop([0,1.349,.915],[0,-2,.915])
  stop([0,5.321,4.934],[0,5.321,8.98])
  fly([0,1.997,5.73],[0,1.997,13.915])
  assert.equal(belowGrade(...f.at(0,0)),museum)
  assert.equal(belowGrade(...f.at(0,13.221)),undefined)
})

import {theatre} from '../src/world/venues.ts'
import {mainHouse} from '../src/world/design/mainHouse.ts'
import {nationalTheatre} from '../src/world/design/theatre.ts'
import {seatAt} from '../src/world/auditorium.ts'
test('National Theatre auditorium has 1260 places with a continuous centre entry, aisles, balconies and stage',()=>{
  const {frame:f,seating}=theatre
  const {fly,stop,lift}=walkthrough(theatre,mainHouse,nationalTheatre,[f.x,152.63,f.z,f.a+Math.PI/2])
  assert.equal(seating.rows.reduce((n,row)=>n+row.n,0),1260)
  for(const row of seating.rows){
    const first=seatAt(f,row,0),last=seatAt(f,row,row.n-1)
    assert.ok(Math.abs(Math.hypot(first.x-last.x,first.z-last.z)-(row.n-1)*row.pitch)<.00001)
  }
  for(const s of [-1,1]){
    // Enter between the paired pillars, climb to the main portal and
    // walk the full length of each central aisle to the orchestra.
    fly([s*2.484,45,1.61],[s*2.484,35.23,1.61],[0,35.23,1.61],[0,34.21,1.61],[0,28.391,4.484],
        [0,23.468,4.484],[s*5.659,23.468,4.484],[s*5.659,-10.916,2.987],[0,-10.916,3.121])
    fly([s*5.659,-10.916,2.986],[s*12.416,-10.428,2.986],[s*12.416,-13.153,4.213])
    fly([s*11.943,28.24,7.043],[s*11.943,24.127,7.043])
    fly([s*11.943,28.24,12.523],[s*11.943,23.417,12.523])
    fly([s*8.798,34.452,4.414],[s*8.798,28.451,7.163],[s*8.798,27.677,7.163])
    fly([s*8.798,34.452,7.163],[s*8.798,28.451,12.724],[s*8.798,27.677,12.724])
  }
  stop([0,22.368,3.624],[0,17.424,3.624])
  lift()
})

import {railPlatform} from '../src/world/design/rollingStock.ts'
import {oldStation} from '../src/world/venues.ts'
import {station} from '../src/world/design/heritage.ts'
import {stationHall} from '../src/world/design/stationHall.ts'
test('Legehar connects the square, waiting room, archive, café and all three platform doors',()=>{
  const {frame:f}=oldStation
  const {fly,stop,lift,stairs,insert}=walkthrough(oldStation,stationHall,station,[f.x,157.35,f.z,f.a])
  const platform:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  railPlatform(...platform)
  for(const m of platform)insert(m.place(f.x,oldStation.base,f.z,f.a))
  fly([0,10.568,1.55],[0,12.89,1.55],[12.92,12.89,1.55],[12.92,15.801,1.78],
    [12.92,18.769,1.878],[-4.322,18.769,1.878],[-4.322,12.89,1.78])
  stop([4.113,14.265,1.031],[4.113,19.31,1.031])
  stop([3.391,18.781,1.871],[3.391,18.781,4.745])
  fly([0,-12,1.55],[0,10.568,1.55])
  fly([0,1.354,1.558],[14,1.354,1.558],[14,10.568,1.558])
  fly([0,1.354,1.558],[20.937,1.354,1.558],[20.937,-1.819,1.558])
  fly([0,0,1.558],[-6.886,0,1.558],[-6.886,2.628,1.558],[-11.853,2.628,1.558],
    [-11.853,5.173,1.558],[-16.359,5.173,1.558],[-16.359,2.664,1.558],[-18,2.664,1.558],[-18,10.964,1.558])
  lift()
  stairs()
  fly([-13.74,-5.144,6.861],[15.357,-5.144,6.861],[15.357,.344,6.861],[20.937,.344,6.861],[20.937,-1.548,6.861])
  stop([4.621,-3.898,1.405],[4.621,-6.289,1.405])
  stop([12.313,-3.552,.723],[12.313,-5.791,.723])
})
