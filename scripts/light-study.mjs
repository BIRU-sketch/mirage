import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {MS=1750,ORDER='0110',SCALE=60,CAPTURE,LABEL='illumination',WAIT=456}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(scale=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,contacts:0,upscale:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=125.49
    update(0,true)
  },+SCALE)
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(840)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:12000})
    await page.evaluate(()=>window.mirage.lighting.last=-1e5)
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(v=>{
        window.mirage.lighting.enabled=!!v
        window.mirage.lighting.forceBudget=v===2?4:8
      },mode)
      await page.waitForTimeout(+WAIT)
      const grid=await page.evaluate(()=>{
        const {lighting,climate}=window.mirage
        return {sources:lighting.active,overflow:lighting.grid.dropped,night:+climate.uniforms.uLighting.value.toFixed(3)}
      })
      if(grid.night>.5)assert.equal(!!grid.sources,!!mode)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,115)
      if(!+MS)continue
      const stats=await page.evaluate(sampleColor,+MS)
      rows.push({pose,mode,...grid,...stats})
      console.log(pose,mode,grid.sources,grid.overflow,stats.fps,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
