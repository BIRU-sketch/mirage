import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'

const {FX=0,MS=1770,ORDER='0110',SCALE=60,CAPTURE,LABEL='sight',WAIT=390}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([scale,fx])=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,effects:fx,contacts:0,upscale:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=125.49
    update(0,true)
  },[+SCALE,+FX])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(1450)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16000})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(v=>{
        const {city,shadows,lighting}=window.mirage
        city.sight.enabled=v===1||v===3
        city.districts.enabled=v>1
        for(const p of ['outer','inner','moving'])shadows[p].last=-1e5
        lighting.last=-1e5
      },mode)
      await page.waitForTimeout(+WAIT)
      const counts=await page.evaluate(()=>{
        const {city:{sight,districts},traffic,people,budget}=window.mirage
        return {districts:[districts.kept,districts.occluded,districts.ranges,districts.submitted],rejected:sight.rejected,tests:sight.tests,walls:sight.walls,cars:traffic.vehicles,people:people.residents,shops:people.stalls,tris:budget.triangles}
      })
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,110)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      rows.push({pose,mode,...counts,...stats})
      console.log(pose,mode,counts.walls,counts.rejected+'/'+counts.tests,counts.cars,counts.people,counts.shops,counts.tris,stats.fps,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
