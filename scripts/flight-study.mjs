// Compare the same moving route in both orders, at constant settings.
import {writeFile,readFile} from 'node:fs/promises'
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
const {MS=3420,ORDER='0110',LABEL='route',LOCK=712,DETAIL=.82,WAIT=910,MODE='faces',FX=1,STILL}=process.env
const rows=[]
const metric=async path=>+(await readFile('/sys/'+path,'utf8').catch(()=>NaN))
const intel='class/drm/card1/gt/gt0/'
const clock=async()=>[
  await metric(intel+'rps_act_freq_mhz'),
  await metric('devices/system/cpu/cpu0/cpufreq/scaling_cur_freq')*.001,
  await metric('class/thermal/thermal_zone13/temp')*.001
]
await inspect(async page=>{
  await page.evaluate(([lock,detail,mode,fx])=>{
    const {budget,architecture,settings,climate}=window.mirage
    settings.detail=detail
    settings.effects=fx
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.detailFactor=1
    budget.cooldown=1e5
    budget.apply()
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=184.43
    update(0,true)
    if(mode==='faces'){
      const view=architecture.faces,select=view.update.bind(view)
      let enabled=false
      view.update=(...args)=>{
        if(!enabled)return
        const t=performance.now()
        select(...args)
        window.cost+=performance.now()-t
        window.calls++
      }
      window.setTest=k=>{
        enabled=!!k
        view.version=-1
        for(const {source,face} of view.entries){
          source.layers.set(enabled?1:0)
          face.visible=enabled&&!!face.geometry.drawRange.count
          const target=enabled?face:source
          const shell=(enabled?source:face).children.find(child=>child.userData.early)
          if(shell){shell.geometry=target.geometry;target.add(shell)}
        }
      }
    }else if(mode==='plain'){
      window.setTest=()=>{}
    }else throw new Error('Unknown mode '+mode)
  },[+LOCK,+DETAIL,MODE,+FX])
  for(const pose of process.argv.slice(2)){
    for(const [i,k] of [...ORDER].entries()){
      const mode=+k
      await move(page,views[pose])
      await page.evaluate(n=>window.setTest(n),mode)
      await page.waitForTimeout(i?+WAIT:Math.max(2710,+WAIT))
      await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:17100})
      await page.evaluate(()=>{window.calls=window.cost=0})
      const samples=[]
      const timer=setInterval(async()=>samples.push(await clock()),280)
      if(!STILL)await page.keyboard.down('w')
      const stats=await page.evaluate(sampleColor,{ms:+MS,full:true})
      if(!STILL)await page.keyboard.up('w')
      clearInterval(timer)
      const cost=await page.evaluate(()=>+(window.cost/Math.max(1,window.calls)).toFixed(3))
      const avg=j=>Math.round(samples.reduce((s,v)=>s+v[j],0)/samples.length)
      const gpuClock=avg(0),cpuClock=avg(1),temp=avg(2)
      console.log(pose,mode,stats.fps,stats.p95,stats.tris,stats.gpu50,stats.gpu90,cost,gpuClock,cpuClock,temp)
      rows.push({pose,mode,...stats,cost,gpuClock,cpuClock,temp})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
