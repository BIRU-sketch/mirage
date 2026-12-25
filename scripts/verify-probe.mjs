import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'

export async function verifyProbe(page,shot){
  await move(page,views.glazing2)
  await page.waitForFunction(()=>{
    const {city,probe,climate}=window.mirage
    return !city.streaming&&probe.captures>0&&climate.uniforms.uProbeOrigin.value.w===1
  },null,{timeout:24000})
  await shot('reflected',1350)
  const observed=await page.evaluate(async()=>{
    const {probe,renderer,drone,climate,settings}=window.mirage
    const target=probe.ready
    const size=target.width
    const faces=[]
    for(let face=0;face<6;face++){
      const pixels=new Uint8Array(4*size*size)
      renderer.readRenderTargetPixels(target,0,0,size,size,pixels,face)
      let hit=0,lit=0
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]<252)hit++
        if(pixels[i-3]>12)lit++
      }
      const center=pixels[(size/2*size+size/2)*4+3]
      faces.push({face,hit,lit,depth:Math.round(2**(center*12.5/255)-1)})
    }
    const next=()=>new Promise(r=>requestAnimationFrame(r))
    const frames=[],before=probe.captures
    const x=4188,z=14
    drone.set({x,z,y:drone.terrain.at(x,z)+99,heading:-24,pitch:-13})
    for(let i=0;i<120;i++){
      await next()
      const p=climate.uniforms.uProbeOrigin.value
      frames.push([probe.captures-before,p.w,p.x,p.z])
      if(p.w>.95&&p.x===x)break
    }
    settings.reflections=1
    let remaining=80
    while(remaining-->0&&climate.uniforms.uProbeOrigin.value.w!==0)await next()
    const off=climate.uniforms.uProbeOrigin.value.w
    settings.reflections=2
    return {size,faces,frames,off}
  })
  console.log('Local reflections',JSON.stringify(observed))
  // The west face looks directly at the façade. The zenith is open sky.
  assert.ok(observed.faces[1].hit>observed.size**2*.35)
  assert.ok(observed.faces[1].depth<70)
  assert.ok(observed.faces[2].depth>3000)
  assert.ok(observed.faces.filter(f=>f.lit>150).length>2)
  assert.ok(observed.frames.some(frame=>frame[1]===0),'map jump did not fade invalid sample')
  assert.ok(observed.frames.every(([,weight,x,z])=>weight===0||(x===4188&&z===14)))
  assert.equal(observed.frames.at(-1)[1],1)
  assert.equal(observed.off,0)
}
if(import.meta.main)await inspect(verifyProbe)

