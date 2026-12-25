import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {MS=1630,DETAIL,SCALE,LOCK,ORDER='012210',LABEL='wet',CAPTURE}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([scale,lock,detail])=>{
    const {climate,budget,settings}=window.mirage
    if(scale){
      Object.assign(settings,{adaptive:false,resolution:scale,upscale:0,contacts:0})
      budget.resize(true)
    }
    if(lock){
      budget.ratio=lock/innerWidth
      budget.cooldown=1e4
      budget.apply()
    }
    if(detail)budget.detailFactor=detail/settings.detail
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=52
    update(0,true)
  },[+SCALE,+LOCK,+DETAIL])
  for(const name of process.argv.slice(2)){
    await move(page,views[name])
    await page.waitForTimeout(1500)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:20000})
    for(const [index,mode] of [...ORDER].entries()){
      await page.evaluate(value=>{
        const {climate,optics}=window.mirage
        climate.uniforms.uPuddle.value=value===0?0:1
        optics.rayQuality=[0,0,1,2][value]
      },+mode)
      await page.waitForTimeout(385)
      const lens=await page.evaluate(()=>{
        const {climate,optics,renderer,budget}=window.mirage
        const u=climate.uniforms
        return [u.uRoadLens.value.x,u.uRoadDepth.value===optics.color.depthTexture,u.uRoadFrame.value===optics.color.texture,
          budget.sampleWidth,renderer.getContext().getError()]
      })
      assert.equal(lens[4],0)
      assert.equal(lens[0]>0,+mode>=2)
      if(+mode>=2)assert.equal(lens[1]||lens[2],false)
      if(CAPTURE&&index===ORDER.indexOf(mode))await shot(LABEL+'-'+name+mode,154)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      console.log(name,+mode,...lens.slice(0,1),lens[3],...(+MS?[stats.fps,stats.gpu,stats.gpu50,stats.gpu90]:[]))
      rows.push({name,mode:+mode,lens,...stats})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
    }
  }
})
