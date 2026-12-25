// Hold the camera, simulation time and pixel budget constant between
// methods. Compare only submitted frames, including all six probe faces.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
const {MS=4800, LABEL='mirrors',VIEWPOINT='dawn',PASSTHROUGH='w',ORDER='1221',CONFIG='{}'}=process.env
const result=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  const device=await page.evaluate(opts=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,opts)
    budget.resize(true)
    return budget.adapter
  },JSON.parse(CONFIG))
  console.log(device)
  for(const method of ORDER.split('').map(Number)){
    await move(page,views[VIEWPOINT])
    await page.evaluate((method)=>{
      const {budget,settings}=window.mirage
      settings.reflections=method
      budget.reset(200)
    },method)
    await page.waitForTimeout(2240)
    await shot(LABEL+'-'+method,128)
    if(PASSTHROUGH)await page.keyboard.down(PASSTHROUGH)
    const report=await page.evaluate(async ms=>{
      const {budget,probe,drone,renderer,climate}=window.mirage
      const {submissions}=budget
      let prev=0,serial=submissions.serial,start=0
      const times=[],calls=[],tris=[],queue=[]
      const initial=probe.captures
      const from=drone.position.clone()
      await new Promise(resolve=>{
        function step(time) {
          if(serial!==submissions.serial){
            serial=submissions.serial
            if(!start)start=time
            if(prev)times.push(time-prev)
            prev=time
            calls.push(probe.draws)
            tris.push(probe.triangles)
            queue.push(submissions.pending)
          }
          if(start&&time-start>=ms)resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })
      const average=a=>a.reduce((x,y)=>x+y,0)/a.length
      const percentile=(a,p)=>a.slice().sort((a,b)=>a-b)[Math.floor(p*a.length)]??0
      const round=x=>Math.round(10*x)/10
      return {fps:round(1000/average(times)),median:round(percentile(times,.5)),p95:round(percentile(times,.95)),worst:round(Math.max(...times)),
        width:renderer.domElement.width,metres:round(drone.position.distanceTo(from)),queue:Math.max(...queue),
        captures:probe.captures-initial,strength:round(climate.uniforms.uProbeOrigin.value.w),
        extraCalls:round(average(calls)),extraTriangles:Math.round(average(tris))}
    },+MS)
    if(PASSTHROUGH)await page.keyboard.up(PASSTHROUGH)
    assert.ok(report.queue>0&&report.queue<=3)
    if(method<2)assert.equal(report.strength,0)
    result.push({method,...report})
    console.log(JSON.stringify(result.at(-1)))
    await writeFile('.cache/'+LABEL+'.json', JSON.stringify({device,pose:VIEWPOINT,control:PASSTHROUGH,result},null,2))
  }
})

