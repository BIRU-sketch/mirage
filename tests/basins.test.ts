import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Basins,distanceAt,lakeGrid} from '../src/world/basins.ts'
import {foreshore,bankStep,embankment} from '../src/world/littoral.ts'
import {goose} from '../src/world/design/goose.ts'
import {families,orbit} from '../src/world/fowl.ts'
import {Relief} from '../src/world/geo.ts'

function data(name:string){
  const raw=gunzipSync(readFileSync('public/world/'+name+'.bin.gz'))
  return Uint8Array.from(raw).buffer
}
const bytes=data('basins'),lakes=new Basins(bytes)
const terrain=new Relief(data('relief'))

test('the observed reservoirs have distinct surfaces and leave the floodplain dry',()=>{
  assert.equal(lakes.all.length,4)
  assert.equal(lakes.floor(-14210,-9975),386)
  assert.ok(Math.abs(lakes.floor(-13630,-11710)!-403.65)<.001)
  assert.equal(lakes.floor(19662,-18891),353)
  assert.ok(Math.abs(lakes.floor(3944,-6654)!-463.05)<.001)
  assert.equal(lakes.floor(-5615,17990),undefined)
  assert.equal(lakes.floor(-20480,-20480),undefined)
  assert.throws(()=>new Basins(bytes.slice(0,-12)))
  assert.throws(()=>new Basins(new ArrayBuffer(4)))
})

test('all submitted wet triangles clear the supporting land and face the sky',()=>{
  let area=0,points=0
  for(const b of lakes.all){
    const {positions:p,indices:f}=lakeGrid(b)
    const count=p.length/3
    assert.ok(count>5&&count<65536)
    assert.ok(f.length>0&&f.length%6===0&&f.every(i=>i<count))
    for(let k=0;k<p.length;k+=3){
      const diff=p[k+1]-terrain.at(p[k],p[k+2])
      assert.ok(diff>.069&&diff<.13)
    }
    for(let i=0;i<f.length;i+=3){
      const a=f[i]*3,c=f[i+1]*3,d=f[i+2]*3
      const cross=(p[c+2]-p[a+2])*(p[d]-p[a])-(p[c]-p[a])*(p[d+2]-p[a+2])
      assert.equal(cross,32*32)
    }
    points+=count
    for(let j=0;j<b.height;j++)for(let i=0;i<b.width;i++){
      const v=b.distance[j*b.width+i]
      if(v<128)continue
      const x=b.x+(i+.5)*b.step,z=b.z+(j+.5)*b.step
      assert.equal(distanceAt(b,x,z),(v-128)*.5)
      area+=b.step**2
    }
  }
  assert.ok(points<6200)
  assert.ok(area>2.91e6&&area<3.04e6)
})

test('shore plants and stones restore deterministically and stay in their bank sections',()=>{
  const x=Math.floor(-13714/bankStep)*bankStep,z=Math.floor(-11710/bankStep)*bankStep
  const tile=foreshore(lakes,terrain,x,z)
  const city=foreshore(lakes,terrain,-680,-3480)
  assert.equal(city.stones.length+city.plants.length,0)
  assert.deepEqual(foreshore(lakes,terrain,x,z),tile)
  assert.ok(tile.plants.length>120&&tile.stones.length>100)
  for(const arr of [tile.plants,tile.stones]){
    const plant=arr===tile.plants
    for(let k=0;k<arr.length;k+=4){
      const u=arr[k],v=arr[k+2]
      assert.ok(u>=x&&v>=z&&u<=x+bankStep&&v<=z+bankStep)
      const lake=lakes.all[1]
      const wet=distanceAt(lake,u,v)
      assert.ok(wet>=-7.56&&wet<3.07)
      if(plant)assert.ok(!embankment(lake,u,v))
      assert.ok(Math.abs(terrain.at(u,v)-arr[k+1]-(plant?.064:.016))<.002)
    }
  }
})

test('swimmers, flight paths and flock spacing remain clear over a full circuit',()=>{
  let birds=0
  for(const f of families(lakes)){
    birds+=f.count
    for(let j=0;j<360;j++){
      const points=[]
      for(let i=0;i<f.count;i++){
        const time=f.r/f.speed*j*Math.PI/180
        const s=orbit(f,i,time)
        assert.ok(Number.isFinite(s.yaw+s.bank+s.cruise))
        if(f.air)assert.ok(s.y>terrain.at(s.x,s.z)+12)
        else{
          const water=lakes.floor(s.x,s.z,-4)
          assert.ok(water!==undefined&&s.y>=water&&s.y<water+.05)
        }
        for(const p of points)assert.ok(Math.hypot(s.x-p.x,s.z-p.z,s.y-p.y)>(f.air?1.43:.91))
        points.push(s)
      }
    }
  }
  assert.ok(birds>45&&birds<=80)
})

test('plumage models keep the same physical span and bill in both detail levels',()=>{
  for(const fly of [false,true]){
    for(const near of [false,true]){
      const {data,indices}=goose(fly,near)
      let span=0,bill=0
      assert.ok(data.every(Number.isFinite)&&indices.every(i=>i<data.length/12))
      for(let i=0;i<data.length;i+=12){
        const [x,,z,u,v,w]=data.subarray(i,i+6)
        assert.ok(Math.abs(Math.hypot(u,v,w)-1)<.001)
        span=Math.max(span,Math.abs(2*x))
        bill=Math.max(bill,z)
      }
      assert.ok(span>(fly?1.22:.24)&&span<(fly?1.34:.3))
      assert.ok(Math.abs(bill-(fly?.457:.282))<.001)
    }
  }
})

import {wetMargin} from '../src/world/wetland.ts'
import {waterProfile} from '../src/world/rivers.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {embankment as crest,birdHide} from '../src/world/design/waterside.ts'

test('the old reservoir softens Akaki banks without changing the city streams',()=>{
  assert.equal(wetMargin(-5927,18470),1)
  assert.equal(wetMargin(-158,-3720),0)
  const rural=waterProfile(3200,9900,5)
  const soft=waterProfile(-5927,18470,5)
  assert.ok(soft.width>rural.width&&soft.depth<rural.depth)
  for(let x=-7200;x< -3780;x+=2.9){
    assert.ok(Math.abs(wetMargin(x,18470)-wetMargin(x-1,18470))<.007)
  }
})

test('site levels, open deck and the authored shoreline mesh stay within their bounds',()=>{
  for(const [index,draw] of [crest(terrain,0),crest(terrain,1),birdHide].entries()){
    const forms=[new Fabric(),new Fabric(),new Fabric()] as const
    draw(...forms)
    let lo=Infinity,hi=-Infinity
    for(const f of forms){
      assert.ok(f.data.length>0&&f.data.every(Number.isFinite))
      assert.ok(f.indices.every(i=>i>=0&&i*12<f.data.length))
      for(let k=1;k<f.data.length;k+=12){
        lo=Math.min(lo,f.data[k])
        hi=Math.max(hi,f.data[k])
      }
    }
    if(index===2){
      assert.ok(lo<0&&hi>4.2&&hi<6.6)
      assert.ok(distanceAt(lakes.all[1],-13673,-11320)>10)
      assert.ok(distanceAt(lakes.all[1],-13673,-11294)<-7)
    }else{
      const y=lakes.all[index*2].y
      assert.ok(lo<y&&hi>y+.57&&hi<y+9)
    }
  }
})

test('cultivated field confidence, road coverage and public grounds share one channel',()=>{
  const grid=new Uint8Array(data('cover'))
  const sample=(x:number,z:number)=>{
    let road=0,crop=0
    for(let dz=-12;dz<=12;dz++)for(let dx=-12;dx<=12;dx++){
      const i=1024+Math.floor(x/20)+dx,j=1024+Math.floor(z/20)+dz
      const value=(grid[4*(i+j*2048)+2]-128)/128
      road+=Math.max(0,value)
      crop+=Math.max(0,-value)
    }
    return {road:road/625,crop:crop/625}
  }
  assert.ok(sample(-5927,18470).crop>.7)
  assert.ok(sample(13513,-88).crop>.66)
  assert.equal(sample(-399,-3600).crop,0)
  assert.equal(sample(4188,15).crop,0)
  assert.ok(sample(-2354,-5300).road>.036)
})
