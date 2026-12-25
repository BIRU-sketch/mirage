import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
import {cpus,totalmem} from 'node:os'
for(const id of process.argv.slice(2))if(!views[id.split('-')[0]])throw Error('Unknown survey view '+id)
const results={date:new Date().toISOString(),cpu:cpus()[0].model,memory:totalmem(),metrics:[]}
const {MS=3200,SETTLE=2300,LABEL='profile',CFG='{}'}=process.env
await inspect(async (page,shot)=>{
  const conf=JSON.parse(CFG)
  results.build=await page.evaluate(async conf=>{
    const w=window.mirage
    const {renderer,shadows,city,streets,groves}=w
    if(conf.preset){
      const {presets}=await import('/src/flight/settings.ts')
      if(!presets[conf.preset])throw new Error('Unknown preset '+conf.preset)
      Object.assign(w.settings,presets[conf.preset])
    }
    Object.assign(w.settings,conf)
    w.budget.resize(true)
    if(conf.ratio&&w.settings){w.settings.adaptive=false;w.settings.resolution=100*conf.ratio;w.budget.resize(true)}
    if(conf.shadows!==undefined)shadows.enabled=conf.shadows
    if(conf.density!==undefined)groves.density=conf.density
    for(const c of conf.omit||[])w[c].group.visible=false
    const gl=renderer.getContext()
    const boot=performance.getEntriesByType('mark').filter(e=>e.name.startsWith('boot:')).map(e=>[e.name.slice(6),Math.round(e.startTime)])
    return {gpu:w.budget.adapter,userAgent:navigator.userAgent,width:innerWidth,height:innerHeight,reverse:renderer.capabilities.reversedDepthBuffer,config:conf,boot}
  },conf)
  console.log(results.build)
  for(const name of process.argv.slice(2).length?process.argv.slice(2):['centre','merkato','hills','night']){
    const key=name.split('-')[0]
    await move(page,views[key])
    await page.waitForTimeout(+SETTLE)
    if(name.endsWith('-flight'))await page.keyboard.down('w')
    const res=await page.evaluate(async (ms)=>{
      const {renderer,city,groves}=window.mirage
      const times=[],cpu=[],calls=[],tris=[],long=[]
      const observer=new PerformanceObserver(events=>{
        for(const e of events.getEntries())long.push([Math.round(e.startTime),Math.round(e.duration)])
      })
      observer.observe({entryTypes:['longtask']})
      const flow=window.mirage.budget.submissions
      const deferred0=flow?.deferred??0
      const queue=[],ages=[]
      let t0,last,serial=flow?.serial
      await new Promise(resolve=>{
        function frame(t){
          if(flow&&serial===flow.serial){
            if(t0&&t-t0>ms+5000){resolve();return}
            requestAnimationFrame(frame)
            return
          }
          if(flow){serial=flow.serial;queue.push(flow.pending);ages.push(flow.age)}
          if(!t0)t0=t
          if(last)times.push(t-last)
          last=t
          const info=window.mirage.budget
          calls.push(info.calls)
          tris.push(info.triangles)
          cpu.push(performance.now()-t)
          if(t-t0<ms)requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      })
      const avg=a=>+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(2)
      const quantile=(a,p)=>+(a.slice().sort((a,b)=>a-b)[Math.floor(a.length*p)]||0).toFixed(1)
      observer.disconnect()
      return {fps:+(1000/avg(times)).toFixed(1),median:quantile(times,.5),p95:quantile(times,.95),p99:quantile(times,.99),long,
        deferred:(flow?.deferred??0)-deferred0,maxQueued:Math.max(0,...queue),completionMsP95:quantile(ages,.95),
        worst:quantile(times,.99999),hitches:times.filter(t=>t>50).length,calls:avg(calls),triangles:avg(tris),
        buffers:[window.mirage.budget.sampleWidth,window.mirage.budget.sampleHeight],
        output:[renderer.domElement.width,renderer.domElement.height],temporal:window.mirage.budget.reconstruct,
        heap:Math.round(performance.memory.usedJSHeapSize/1048576),resident:city.active}
    },+MS)
    if(name.endsWith('-flight'))await page.keyboard.up('w')
    if(process.env.CAPTURE){
      await page.keyboard.press('h')
      await shot(LABEL+'-'+name,337)
      await page.keyboard.press('h')
      console.log('Camera',await page.evaluate(()=>{
        const {drone,people,venues}=window.mirage
        return {at:drone.position.toArray().map(v=>+v.toFixed(2)),people:people.residents,halls:[...venues.active].map(([k,v])=>[k,Math.round(v.latency),v.mesh.geometry.drawRange.count/3])}
      }))
    }
    if(!res.maxQueued&&!conf.unpaced)throw new Error('Frame pacing unavailable, cannot compare queue timings')
    results.metrics.push({name,...res})
    console.log(name,JSON.stringify(res))
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(results,null,2)+'\n')
  }
  if(process.env.VERIFY){
    await move(page,views.dawn)
    const {verify}=await import('./verify-ui.mjs')
    await verify(page,shot)
    console.log('UI checks passed')
  }
})
