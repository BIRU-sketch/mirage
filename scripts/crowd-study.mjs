import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
const {MS=2050,ORDER='0110',SCALE=62,FX=0,CAPTURE,LABEL='wardrobe',WAIT=420}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async ([scale,fx])=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,effects:fx,contacts:0,upscale:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=47.714
    update(0,true)
    const {people}=window.mirage
    const visible=people.view.visible.bind(people.view)
    window.limits=(mode)=>{
      people.portraitMargin=mode===0?6:1.29
      people.view.visible=(x,y,z,margin)=>visible(x,y,z,margin===1.76&&mode===0?5:margin)
    }
  },[+SCALE,+FX])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(1490)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16700})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(m=>window.limits(m),mode)
      await page.waitForTimeout(+WAIT)
      const counts=await page.evaluate(()=>{
        const {people,budget}=window.mirage
        const levels=[0,0,0,0]
        let tris=0
        for(const [i,b] of people.walk.entries()){
          const geo=b.mesh.geometry
          levels[Math.floor(i*4/people.walk.length)]+=geo.instanceCount
          tris+=geo.instanceCount*geo.index.count/3
        }
        return {levels,peopleTris:tris,tris:budget.triangles}
      })
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,125)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      rows.push({pose,mode,...counts,...stats})
      console.log(pose,mode,counts.levels,counts.peopleTris,counts.tris,stats.fps,stats.gpu,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
