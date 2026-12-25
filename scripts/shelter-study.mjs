import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
const {SOIL,MS=1800,ORDER='0110',SCALE=62,FX=0,CAPTURE,LABEL='shelter',WAIT=436}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([scale,fx])=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,effects:fx,contacts:0,upscale:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=53.4
    update(0,true)
  },[+SCALE,+FX])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(1240)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16000})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(([value,soil])=>{
        const {climate,settings}=window.mirage
        if(soil){climate.uniforms.uSoilRange.value=value?730:0;return}
        climate.uniforms.uShelter.value=[0,.79,1.2,0][value]
        settings.shadows=value===3?0:2
      },[mode,!!SOIL])
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,140)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      rows.push({pose,mode,...stats})
      console.log(pose,mode,...(+MS?[stats.fps,stats.gpu,stats.gpu50,stats.gpu90]:[]))
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
