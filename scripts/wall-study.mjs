import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
const {MS=2050,ORDER='0110',SCALE=62,FX=0,CAPTURE,LABEL='walls',WAIT=420}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async ([scale,fx])=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,effects:fx,contacts:0,upscale:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=157.4
    update(0,true)
    const {walls}=await import('/src/render/geometry.ts')
    window.setWallMode=(mode)=>{
      const {city}=window.mirage
      for(const mesh of [city.districts.mesh,city.skyline.mesh]){
        walls(mesh.geometry,!!(mode&1))
        mesh.renderOrder=mode&2?7:0
      }
    }
  },[+SCALE,+FX])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(1490)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16700})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(m=>window.setWallMode(m),mode)
      await page.waitForTimeout(+WAIT)
      const counts=await page.evaluate(()=>{
        const {city:{districts,skyline},budget}=window.mirage
        return {instances:districts.submitted+skyline.mesh.geometry.instanceCount,tris:budget.triangles}
      })
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,125)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      rows.push({pose,mode,...counts,...stats})
      console.log(pose,mode,counts.instances,counts.tris,stats.fps,stats.gpu,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
