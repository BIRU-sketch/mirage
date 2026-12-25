import test from 'node:test'
import assert from 'node:assert/strict'
import type {Building} from '../src/world/massing.ts'
import {Geometry,type XZ} from '../src/world/mesh.ts'
import {extrude} from '../src/world/design/blocks.ts'
import {folds,sheets,foldedTrim} from '../src/world/design/fold.ts'
import {buildings,relief} from '../scripts/world/sample.mjs'

function outline(ring:XZ[],a=0):Building{
  const c=Math.cos(a),s=Math.sin(a)
  return {x:120,y:47,z:-6132,kind:1,seed:155,w:12,d:8,a,h:3.4,roof:1,pitch:1.12,
    ring:ring.map(([u,v]):XZ=>[120+c*u-s*v,-6132+s*u+c*v]),
    corners:ring.length,sink:1.6,level:0,terrace:false}
}
const court:XZ[]=[[-6,-4],[6,-4],[6,4],[2,4],[2,-2],[-2,-2],[-2,4],[-6,4]]
const area=(ring:XZ[])=>ring.reduce((sum,[x,z],i)=>{
  const [X,Z]=ring[(i+1)%ring.length]
  return sum+x*Z-X*z
},0)*.5

function verify(b:Building){
  const plane=folds(b)
  const parts=sheets(plane)
  for(const part of parts){
    const oneSide=part.every(p=>p.v>=0)||part.every(p=>p.v<=0)
    if(!oneSide)assert.fail('seam bridged by a roof at '+[b.x,b.z])
  }
  const g=new Geometry()
  extrude(g,b,[],relief)
  const p=g.data,index=g.indices
  let projected=0
  for(let k=0;k<index.length;k+=3){
    const a=index[k]*12,u=index[k+1]*12,v=index[k+2]*12
    const nx=p[a+3],ny=p[a+4],nz=p[a+5]
    const dx=p[u]-p[a],dy=p[u+1]-p[a+1],dz=p[u+2]-p[a+2]
    const ex=p[v]-p[a],ey=p[v+1]-p[a+1],ez=p[v+2]-p[a+2]
    const sy=dz*ex-dx*ez
    const facing=nx*(dy*ez-dz*ey)+ny*sy+nz*(dx*ey-dy*ex)
    if(!(facing>=-.0000001))assert.fail('inverted face at '+[b.x,b.z])
    if(ny>.5){
      projected+=sy*.5
      if(Math.abs(dx*nx+dy*ny+dz*nz)>.0001||Math.abs(ex*nx+ey*ny+ez*nz)>.0001)assert.fail('bent panel')
    }
  }
  if(Math.abs(area(b.ring)-projected)>.00001)assert.fail('incorrect roof coverage at '+[b.x,b.z])
  return {g,plane,parts}
}

test('a folded U-shaped court has two distinct ridges under every rotation',()=>{
  for(let i=0;i<36;i++){
    const b=outline(court,i*.175)
    const {plane,parts}=verify(b)
    assert.equal(parts.length,3)
    assert.equal(plane.crossings.length,4)
    for(const [k,u] of [-6,-2,2,6].entries())assert.ok(Math.abs(plane.crossings[k].u-u)<.00001)
    const g=new Geometry()
    foldedTrim(g,b,[1,0,0,0])
    // Each boundary run has a projecting drip edge and each ridge a cap.
    assert.equal(g.indices.length/3,plane.vertices.length*4+8)
    assert.ok(g.data.every(Number.isFinite))
  }
})

test('re-entrant corner on the centreline and aligned exterior walls remain closed',()=>{
  verify(outline([[-6,-4],[6,-4],[6,4],[0,4],[0,0],[-6,0]],.838))
  const b=outline(court)
  b.kind=12
  verify(b)
})

test('pitched city outlines seal the same area as their surveyed walls',()=>{
  let cases=0,multiple=0
  for(const b of buildings([85,148,149,169,170,191])){
    if(!b.roof||!b.corners)continue
    assert.ok(b.pitch>0)
    if(verify(b).parts.length>2)multiple++
    cases++
  }
  assert.ok(cases>3800)
  assert.ok(multiple>45)
})
