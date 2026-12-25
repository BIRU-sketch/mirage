import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(()=>{window.mirage.budget.cooldown=1e4})
  await move(page,views.wetBole)
  await page.waitForFunction(()=>window.mirage.climate.uniforms.uRoadLens.value.x>0)
  await page.evaluate(()=>{
    const {renderer,optics,climate}=window.mirage
    const draw=optics.draw
    window.layers=[]
    optics.draw=function(...args){
      draw.apply(this,args)
      const u=climate.uniforms
      const lens=u.uRoadLens.value.x
      window.layers.push({lens,error:renderer.getContext().getError(),serial:this.count,
        read:u.uRoadDepth.value?.uuid,write:this.color.depthTexture.uuid,
        old:u.uRoadFrame.value?.uuid,current:this.color.texture.uuid})
    }
  })
  await page.keyboard.down('w')
  await shot('rolling-reflections',1246)
  await page.keyboard.up('w')
  const walk=await page.evaluate(()=>window.layers.splice(0))
  assert.ok(walk.length>8)
  let linked=0
  for(let j=1;j<walk.length;j++){
    const frame=walk[j]
    assert.equal(frame.error,0)
    if(!frame.lens)continue
    assert.notEqual(frame.read,frame.write)
    assert.notEqual(frame.old,frame.current)
    assert.equal(frame.read,walk[j-1].write)
    assert.equal(frame.old,walk[j-1].current)
    linked++
  }
  assert.ok(linked>=4)
  await move(page,views.taxiLate)
  await shot('rain-landing',882)
  const cut=await page.evaluate(()=>window.layers.splice(0))
  assert.ok(cut.some(f=>f.lens===0&&f.serial===1))
  assert.ok(cut.at(-1).lens>0)
  const modes=await page.evaluate(async()=>{
    const {settings,climate,budget}=window.mirage
    budget.detailFactor=.71
    const sample=async (reflections,effects,weather,upscale)=>{
      window.layers.length=0
      Object.assign(settings,{reflections,effects,upscale})
      climate.preset=weather
      climate.update(0,true)
      for(let i=0;i<120&&window.layers.length<8;i++)await new Promise(requestAnimationFrame)
      return window.layers.splice(0)
    }
    const modes=[await sample(0,1,'after',2),await sample(2,0,'after',2),await sample(2,1,'clear',2),await sample(2,1,'shower',2)]
    if(climate.uniforms.uReflection.value>0)throw Error('Reflection probes should be off at reduced detail')
    return modes
  })
  for(const [i,frames] of modes.entries()){
    assert.ok(frames.length>1)
    for(const frame of frames)assert.equal(frame.error,0)
    assert.equal(frames.at(-1).lens>0,i===3)
  }
  console.log('Rain',linked,'paired buffers,',cut.length,'frames after landing,',modes.map(m=>m.at(-1).lens))
})
