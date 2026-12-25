// GPU timings for temporal reconstruction only. The baseline uses the
// legacy activity byte, including its motion-dependent history rejection.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {sourcesFor} from './filter-variants.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {MS=1790,LOCK=712,ORDER='z00z',LABEL='filter-cost'}=process.env
const sources=await sourcesFor(ORDER)
const rows=[]
await inspect(async(page)=>{
  await page.keyboard.press('h')
  const setup=await page.evaluate(([lock,sources])=>{
    const {renderer,scene,optics,climate,budget,settings}=window.mirage
    settings.upscale=1
    settings.effects=1
    settings.contacts=0
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e6
    budget.apply()
    const filter=optics.reconstruct.material
    const base=filter.fragmentShader
    const raw=base.slice(0,base.indexOf('// Reconstruct on the presentation grid.'))
    const draw=renderer.render
    let legacy=false
    renderer.render=function(...a){
      if(legacy&&a[0]===scene)climate.uniforms.uFlow.value=0
      return draw.apply(this,a)
    }
    window.switchVariant=mode=>{
      legacy=mode==='z'
      filter.fragmentShader=sources[mode]?raw+sources[mode]:base
      filter.needsUpdate=true
      optics.count=0
    }
    const {width,height}=renderer.domElement
    return {width,height,source:budget.sampleWidth,taa:budget.reconstruct}
  },[+LOCK,sources])
  console.log(setup)
  assert.ok(setup.taa)
  for(const name of process.argv.slice(2)){
    await move(page,views[name])
    await page.waitForTimeout(1780)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:30000})
    for(const mode of ORDER){
      await page.evaluate(value=>window.switchVariant(value),mode)
      await page.waitForTimeout(710)
      const stats=await page.evaluate(sampleColor,{pass:'reconstruct',ms:+MS})
      assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
      console.log(name,mode,stats.fps,stats.gpu,stats.gpu50,stats.gpu90)
      rows.push({name,mode,...stats})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify({setup,rows}))
    }
  }
})
