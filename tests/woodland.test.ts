import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {shadowLimit,StandHistory,treeCount} from '../src/world/stand.ts'
import {smooth} from '../src/world/geo.ts'
import {fromCell,cellId} from '../src/world/packets.ts'

test('canopy coverage, geographic planting and elevation agree north of the centre',()=>{
  const grid=gunzipSync(readFileSync('public/world/cover.bin.gz'))
  const crowns=gunzipSync(readFileSync('public/world/foliage.bin.gz'))
  assert.equal(grid.length,2048*2048*4)
  assert.equal(crowns.length,1024*1024*4)
  const window=(x:number,z:number)=>{
    let fill=0,count=0,height=0,gums=0
    for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
      const a=1024+Math.floor(x/20)+i,b=1024+Math.floor(z/20)+j
      fill+=grid[4*(b*2048+a)+3]
    }
    for(let k=0;k<400;k++){
      const left=k%20*2048-20480,top=Math.floor(k/20)*2048-20480
      if(left>x+250||left+2048<x-250||top>z+250||top+2048<z-250)continue
      const buf=gunzipSync(readFileSync('public/world/trees/'+k+'.bin.gz'))
      for(let j=0;j<16;j++){
        const [x0,z0]=fromCell(cellId(k,j))
        for(let i=buf.readUInt32LE(j*4);i<buf.readUInt32LE(j*4+4);i+=4){
          const p=buf.readUInt32LE(i)
          if(Math.abs((p&1023)*.5+x0-x)>250||Math.abs((p>>10&1023)*.5+z0-z)>250)continue
          count++
          height+=(p>>20&63)*.5
          if(!(p>>26&3))gums++
        }
      }
    }
    return {cover:fill/(255*625),height:height/count,gums:gums/count,count}
  }
  const entoto=window(-390,-11930),market=window(-2200,-5870),airport=window(4200,208)
  assert.ok(entoto.cover>.59&&entoto.height>17&&entoto.gums>.71)
  assert.ok(market.cover<.07&&market.count<entoto.count*.18)
  assert.equal(airport.count,0)
  assert.ok(airport.cover<.01)
})

test('a tree retained by per-root thinning is always inside the submitted prefix',()=>{
  for(let j=0;j<490;j++){
    const dx=1740*Math.cos(j*.327),dz=2300*Math.sin(j*.18),altitude=j*2
    const radius=1722+(j%11)*99,density=.36+(j%7)*.1
    let previous=Infinity
    for(const extra of [0,128,720,3400]){
      const n=treeCount(719,density,dx,dz,altitude+extra,radius)
      assert.ok(n<=previous)
      previous=n
      for(let i=n;i<719;i+=3){
        const x=dx+256*Math.sin(i*.399),z=dz+256*Math.cos(i*.34)
        const r=Math.hypot(x,z,altitude+extra)/radius
        const share=1-smooth(.19,1,r)
        assert.ok((i+.5)/719>=density*share*share)
      }
    }
    assert.equal(previous,0)
  }
})

test('climbing out of the canopy retires stale shadows without waiting on downloads',()=>{
  const h=new StandHistory()
  const move=(agl:number,x=-260,density=.89)=>h.changed(x,-12300,agl,density,2309)
  assert.ok(move(390))
  assert.ok(!move(425))
  assert.ok(!move(449))
  assert.ok(move(478))
  assert.ok(move(1287))
  assert.ok(!move(1300,55))
  assert.ok(move(shadowLimit-2))
  assert.ok(move(shadowLimit+2))
  assert.ok(move(2))
  assert.ok(move(2,-260,.50))
})
