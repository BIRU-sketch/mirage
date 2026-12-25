import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import {loadavg} from 'node:os'
const {SCENE='bank',LABEL='ab',SAMPLE='2100',TRIALS='[[1,1],[1,0],[0.76,0],[0.76,1],[1,1]]'}=process.env
const result=[]
const MHz=async path=>+(await readFile(path,'utf8').catch(()=>0))
await inspect(async page=>{
  await move(page,views[SCENE])
  await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:24000}).catch(()=>{})
  await page.waitForTimeout(1400)
  for(const [scale,effects,detail] of JSON.parse(TRIALS)){
    const prior=loadavg()[0]
    const metrics=await page.evaluate(async ({scale,effects,detail,sample})=>{
      const {renderer,settings,budget,optics}=window.mirage
      Object.assign(settings,{resolution:100*scale,adaptive:false,effects})
      if(detail)settings.detail=detail
      budget.resize(true)
      const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      await new Promise(r=>setTimeout(r,770))
      const timings=[],cpu=[],gc=[],gpu=[],queries=[]
      const draw=optics.draw
      let last=0
      optics.draw=function(...args){
        const a=performance.now()
        if(last)timings.push(a-last)
        last=a
        const q=ext&&gl.createQuery()
        if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
        draw.apply(this,args)
        cpu.push(performance.now()-a)
        if(q){
          gl.endQuery(ext.TIME_ELAPSED_EXT)
          queries.push(q)
          while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){
            const done=queries.shift()
            if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(done,gl.QUERY_RESULT)/1e6)
            gl.deleteQuery(done)
          }
        }
      }
      await new Promise(r=>setTimeout(r,sample))
      delete optics.draw
      for(const q of queries)gl.deleteQuery(q)
      const stats=a=>{
        if(!a.length)return null
        a.sort((a,b)=>a-b)
        const mean=a.reduce((s,t)=>s+t,0)/a.length
        return [mean,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]].map(v=>Math.round(v*100)/100)
      }
      const frames=stats(timings)
      return {scale,effects,width:renderer.domElement.width,height:renderer.domElement.height,
        fps:frames?+(1000/frames[0]).toFixed(1):0,ms:frames,submit:stats(cpu),gpu:stats(gpu),triangles:budget.triangles,samples:timings.length}
    },{scale,effects,detail,sample:+SAMPLE})
    const entry={...metrics,load:[prior,loadavg()[0]],cpu:Math.round(await MHz('/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq')/1000),gfx:await MHz('/sys/class/drm/card1/gt_act_freq_mhz')}
    console.log(JSON.stringify(entry))
    result.push(entry)
  }
})
await writeFile(`.cache/${LABEL}.json`,JSON.stringify({scene:SCENE,result},null,2))
