import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {ORDER='0110', MS=2800, LABEL='contacts', CONFIG='{}'}=process.env
const result=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  const device=await page.evaluate(c=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,c)
    budget.resize(true)
    return budget.adapter
  },JSON.parse(CONFIG))
  for(const name of process.argv.slice(2)){
    await move(page,views[name])
    await page.evaluate(()=>window.mirage.budget.reset(450))
    await page.waitForTimeout(2150)
    for(const method of ORDER.split('').map(Number)){
      await page.evaluate(m=>window.mirage.settings.contacts=m,method)
      await page.waitForTimeout(570)
      const report=await page.evaluate(async ms=>{
        const {budget,renderer,drone}=window.mirage
        const {submissions}=budget
        const times=[]
        let start,last,count=submissions.serial
        await new Promise(resolve=>{
          function frame(t){
            if(submissions.serial!==count){
              count=submissions.serial
              if(!start)start=t
              if(last)times.push(t-last)
              last=t
            }
            if(start&&t-start>=ms)resolve()
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        })
        const percentile=p=>times.slice().sort((a,b)=>a-b)[Math.floor(p*times.length)]
        const round=x=>Math.round(x*10)/10
        return {width:renderer.domElement.width,fast:budget.fastLens,agl:round(drone.altitude),fps:round(1000*times.length/(last-start)),p95:round(percentile(.95)),longest:round(Math.max(...times)),queued:submissions.pending}
      },+MS)
      assert.ok(report.queued>0&&report.queued<=3)
      result.push({name,method,...report})
      console.log(JSON.stringify(result.at(-1)))
      await shot(LABEL+method+name,135)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify({device,result},null,2))
    }
  }
})

