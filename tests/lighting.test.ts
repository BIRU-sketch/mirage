import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Fabric,light,paint} from '../src/world/design/fabric.ts'
import {LightGrid,fixtures,spacing,maxLights,pitch,width} from '../src/world/fixtures.ts'

const members=(g:LightGrid,x:number,z:number)=>{
  const k=(Math.floor((z-g.z)/spacing)*width+Math.floor((x-g.x)/spacing))*4
  const ids:number[]=[]
  for(let i=k;i<k+4;i++){
    const v=g.pixels[i]
    ids.push(v&4095,v>>12)
  }
  return ids.filter(Boolean)
}
test('Lighting uses the underside of physical street and shop fixtures',()=>{
  const m=new Fabric()
  m.box(6,11,2,.42,.079,1.05,light(0xffccbb,6),.417,true)
  m.box(-12,7,2,.42,.079,1.05,paint(0xffccbb),.417,true)
  const p=fixtures(m.packet(),'avenue').lights!
  assert.equal(p.length,pitch)
  assert.equal(p[0],6);assert.equal(p[2],2)
  assert.ok(p[1]<11&&p[3]>=17&&p[4]>p[5]&&p[5]>p[6])
})
test('Conservative light grid covers bin edges and camera turnover',()=>{
  const g=new LightGrid()
  const source=new Float32Array([.014,2,-.013,9.65,1,.34,.222,1])
  for(const [x,z] of [[0,0],[-7,-3],[22,32],[0,110]]){
    g.reset(x,z);g.add(source);g.finish()
    for(let i=0;i<180;i++){
      const u=.014+9.65*Math.cos(i*.02),v=-.013+9.65*Math.sin(i*.02)
      assert.deepEqual(members(g,u,v),[1])
    }
  }
  g.reset(-720,42);g.add(source);g.finish()
  assert.equal(g.count,0)
  assert.deepEqual(members(g,-720,42),[])
})
test('Two indices in one float remain exact through 4,095 lights and overflow',()=>{
  const g=new LightGrid()
  g.reset(450,-730)
  const src=new Float32Array((maxLights+2)*pitch)
  for(let i=0;i<maxLights+2;i++)src.set([449,1,-731,9,i+1,.25,.21,0],i*pitch)
  g.add(src);g.finish()
  assert.equal(g.dropped,2)
  assert.equal(g.count,maxLights)
  assert.deepEqual(members(g,450,-730),Array.from({length:8},(_,i)=>maxLights-i))
  const end=width*width*4+maxLights*pitch
  assert.equal(g.pixels[end],449)
  assert.equal(g.pixels[end+4],maxLights)
})
