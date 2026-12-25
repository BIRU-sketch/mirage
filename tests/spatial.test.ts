import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from '../scripts/world/layer.mjs'
import {bundleId,cellId} from '../src/world/packets.ts'

const read=(file:string)=>readFileSync(layer(file))
const unpack=(file:string)=>gunzipSync(read(file+'.gz'))
const structure=JSON.parse(read('structure.json').toString())

// Check the actual payloads. Bounds and the directory must agree for all
// cells, including the rural edges that are rarely featured in a flight.
function forEachCell(layer:string,bundle:number,fn:(b:Buffer,start:number,end:number,cell:number)=>void){
  const b=unpack(`${layer}/${bundle}.bin`)
  assert.equal(b.readUInt32LE(0),68)
  assert.equal(b.readUInt32LE(64),b.length)
  for(let k=0;k<16;k++){
    const start=b.readUInt32LE(4*k),end=b.readUInt32LE(4*k+4)
    assert.equal(bundleId(cellId(bundle,k)),bundle)
    assert.ok(start<=end && end<=b.length)
    fn(b,start,end,cellId(bundle,k))
  }
}
test('Every packed structure can be walked, including the variable outline rings',()=>{
  const {parts,stats}=structure
  let total=0,rings=0
  const skyline=new Set<string>()
  assert.equal(parts.length,new Set(parts).size)
  for(const id of parts){
    assert.ok(id>=0&&id<400)
    forEachCell('blocks',id,(b,start,end,cell)=>{
      let i=start
      while(i<end){
        if(i+16>end||b.readUInt16LE(i)>16384||b.readUInt16LE(i+2)>16384)assert.fail('Invalid footprint origin at '+id+'/'+i)
        const corners=b[i+15]
        if(corners>0&&corners<3)assert.fail('Degenerate outline at '+id+'/'+i)
        total++
        if(corners)rings++
        if(b.readUInt16LE(i+10)>=230)skyline.add(cell+'/'+b.toString('hex',i,i+16))
        i+=16+corners*4
      }
      assert.equal(i,end)
    })
  }
  const survey=stats.OSM+stats.MS+stats.Google
  const front=structure.frontage
  if(front){
    assert.equal(front.originals,survey)
    assert.equal(front.originals-front.covered+front.additions,total)
    assert.ok(front.adjusted>0&&front.adjusted<total)
    assert.ok(front.after>front.before*.94&&front.after<front.before)
    assert.equal(front.coveredTall,0)
  }
  assert.equal(total,front?.display??survey)
  assert.equal(rings,front?.perimeters??stats.detailed_rings)
  const overview=unpack('overview.bin')
  assert.equal(overview.length,(front?.high??stats.taller23)*18)
  for(let i=0;i<overview.length;i+=18){
    const key=overview.readUInt16LE(i)+'/'+overview.toString('hex',i+2,i+18)
    assert.ok(skyline.delete(key),'Skyline mismatch at '+key)
  }
  assert.equal(skyline.size,0)
})
test('All canopy tiles can be loaded and aligned to the building grid',()=>{
  let total=0
  for(let i=0;i<400;i++)forEachCell('trees',i,(_,a,b)=>{
    assert.equal((b-a)%4,0)
    total+=(b-a)/4
  })
  assert.ok(total>0)
})
test('District height field and relief have the dimensions expected by the shaders',()=>{
  assert.equal(unpack('relief.bin').length,1537*1537*2)
  assert.equal(unpack('mass.bin').length,6144*6144)
})


import {tiers,storeys,type Building} from '../src/world/massing.ts'
import {inside} from '../src/world/geo.ts'
import {rectangle,type XZ} from '../src/world/mesh.ts'
import {fromCell} from '../src/world/packets.ts'

test('Upper storeys retain the mapped lot, total height and lower supports across Addis',()=>{
  let served=0,bars=0,irregular=0,extra=0
  for(const id of structure.parts){
    forEachCell('blocks',id,(b,start,end,cell)=>{
      const [ox,oz]=fromCell(cell)
      for(let i=start;i<end;i+=16+4*b[i+15]){
        const h=b.readUInt16LE(i+10)*.1
        if(h<20.6)continue
        const x=ox+b.readUInt16LE(i)/32,z=oz+b.readUInt16LE(i+2)/32
        const plate:Building={x,y:240.5,z,h,w:b.readUInt16LE(i+4)/16,d:b.readUInt16LE(i+6)/16,
          a:b.readInt16LE(i+8)*Math.PI/32768,kind:b[i+12],roof:b[i+13],seed:b[i+14],sink:3,pitch:0,
          ring:[],corners:b[i+15],level:0,terrace:false}
        for(let j=0;j<plate.corners;j++)plate.ring.push([x+b.readInt16LE(i+16+j*4)/16,z+b.readInt16LE(i+18+j*4)/16])
        const levels=tiers(plate)
        if(!levels)continue
        served++;extra+=levels.length-1
        if(plate.corners)irregular++
        const outline=(q:Building):XZ[]=>q.ring.length?q.ring:rectangle(q.x,q.z,q.w,q.d,q.a)
        assert.equal(levels[0].sink,plate.sink)
        assert.deepEqual(outline(levels[0]),outline(plate))
        assert.ok(Math.abs(Math.max(...levels.map(f=>f.y+f.h))-plate.y-plate.h)<1e-5)
        for(const f of levels.slice(1)){
          assert.ok(f.level>0&&f.sink===0&&f.h>2)
          const support=levels.find(k=>Math.abs(k.y+k.h-f.y)<1e-6)!
          assert.ok(support)
          assert.equal(support.level+storeys(support.h),f.level)
          const base=outline(support)
          for(const [u,v] of outline(f))assert.ok(inside(u,v,base),'Unsupported corner at '+x+','+z)
        }
        if(levels.length===3&&levels[1].level===levels[2].level)bars++
      }
    })
  }
  assert.ok(served>1600&&bars>8&&irregular>250&&extra<13000)
  console.log('Stepped buildings, paired wings, irregular lots, additional volumes',served,bars,irregular,extra)
})
