// Verify the correspondence between visible instance data and the opaque
// scene alpha before the temporal pass consumes the motion codes.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(()=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,{upscale:2,resolution:61,adaptive:false,effects:1,contacts:0})
    budget.resize(true)
    window.checkCodes=()=>{
      const {optics,people,traffic,renderer,climate}=window.mirage
      const {width:w,height:h}=optics.color
      const raw=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(optics.color,0,0,w,h,raw)
      const hist=new Uint32Array(256)
      for(let i=3;i<raw.length;i+=4)hist[raw[i]]++
      const count=a=>a.reduce((s,x)=>s+x,0)
      const active=[...people.walk,...people.runners,...people.carts,...traffic.agents,...traffic.kinf.batches]
      const set=new Set()
      for(const batch of active){
        const g=batch.mesh.geometry
        if(!batch.mesh.visible)continue
        const a=g.getAttribute('flowByte')
        for(let i=0;i<g.instanceCount;i++)set.add(Math.round(255*a.getX(i)))
      }
      return {enabled:climate.uniforms.uFlow.value,w,h,static:hist[255],idle:hist[112],
        active:count(hist.slice(0,225))-hist[112],codes:set.size,tracked:count(hist.filter((n,i)=>set.has(i)&&i<225&&i!==112)),
        unknown:hist[240],gl:renderer.getContext().getError()}
    }
  })
  let moving=0
  for(const id of ['marketRoad','taxiStreet','kinf']){
    await move(page,views[id])
    await shot('velocity-'+id,2210)
    const data=await page.evaluate(()=>window.checkCodes())
    assert.equal(data.enabled,1)
    assert.equal(data.gl,0)
    assert.ok(data.static>data.w*data.h*.3)
    if(id==='marketRoad')assert.ok(data.tracked>112&&data.codes>4)
    moving+=data.tracked
    console.log(id,JSON.stringify(data))
  }
  assert.ok(moving>180)
  await page.evaluate(()=>{
    const {settings,budget}=window.mirage
    settings.upscale=0
    budget.resize(true)
  })
  await page.waitForTimeout(900)
  const data=await page.evaluate(()=>window.checkCodes())
  assert.equal(data.enabled,0)
  assert.equal(data.gl,0)
})
