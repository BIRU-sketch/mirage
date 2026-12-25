/** Measure the active game. A submitted frame must have advanced the GPU
 * queue serial. Counting all animation callbacks hides skipped draws. */
import {inspect} from '../view.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {LABEL='vale',MS=4400,SETTLE=1760,NO_SHADOW,FULL,STUDIO,STATIC}=process.env
const data={date:new Date().toISOString(),metrics:[]}
await inspect(async(page,shot)=>{
  page.setDefaultTimeout(40000)
  const key=k=>page.keyboard.press(k)
  data.build=await page.evaluate(()=>{
    const {budget}=window.mirage
    return {gpu:budget.adapter,css:[innerWidth,innerHeight],preset:window.mirage.settings.preset,adaptive:window.mirage.settings.adaptive}
  })
  console.log(JSON.stringify(data.build))
  const save=async()=>writeFile('.cache/'+LABEL+'.json',JSON.stringify(data,null,2)+'\n')
  async function measure(id,ms=+MS,settle=+SETTLE){
    await page.waitForTimeout(settle)
    const sample=await page.evaluate(async ms=>{
      const {drone,settings,adrian:a,budget:b,renderer:r}=window.mirage
      const queue=b.submissions,age=[],times=[],speeds=[],counts=[],calls=[],meshFrames={}
      let last=0,start=0,serial=queue.serial
      const at=drone.position.clone()
      const first=queue.deferred
      await new Promise(resolve=>{
        const frame=t=>{
          if(queue.serial!==serial){
            if(last)times.push(t-last)
            if(!start)start=t
            serial=queue.serial
            age.push(queue.age)
            speeds.push(a?.walker.speed??0)
            if(a?.inspecting||drone.pilot){
              // Check the geometry in use. Adaptive quality can hold a lower
              // mesh at close range or change levels during the interval.
              const group=a.inspecting?a.studio.suit.group:a.street.group
              const size=group.children.reduce((n,o)=>n+o.geometry.index.count/3,0)
              meshFrames[size]=(meshFrames[size]||0)+1
            }
            if(a?.inspecting){
              const visible=a.studio.suit.group.children.filter(o=>o.visible)
              counts.push(visible.reduce((n,o)=>n+o.geometry.index.count/3,0))
              calls.push(visible.length)
            }else{
              counts.push(b.triangles)
              calls.push(b.calls)
            }
            last=t
          }
          if(start&&t-start>ms)resolve()
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
      const mean=v=>+(v.reduce((s,k)=>s+k,0)/v.length).toFixed(3)
      const q=(a,x)=>+(a.slice().sort((a,b)=>a-b)[Math.floor(a.length*x)]??0).toFixed(2)
      return {fps:+(1000/mean(times)).toFixed(1),median:q(times,.5),p95:q(times,.95),p99:q(times,.99),frames:times.length,
        skipped:queue.deferred-first,gpuAge:q(age,.95),over50:times.filter(t=>t>50.1).length,
        meshFrames,output:[r.domElement.width,r.domElement.height],sample:a?.inspecting?[r.domElement.width,r.domElement.height]:[b.sampleWidth,b.sampleHeight],
        speed:mean(speeds),moved:+drone.position.distanceTo(at).toFixed(2),indoor:drone.interior,
        triangles:Math.round(mean(counts)),calls:Math.round(mean(calls)),mb:Math.round(performance.memory.usedJSHeapSize/1048576)}
    },ms)
    console.log(id,JSON.stringify(sample))
    data.metrics.push({id,...sample})
    await save()
  }
  if(!STUDIO){
    await page.evaluate(()=>{
      const {drone:d,climate}=window.mirage
      const gate=d.doors.gates.find(g=>g.key==='headquarters'&&g.first)
      d.set(d.doors.pose(gate))
      climate.hour=10.1;climate.preset='clear';climate.update(0,true)
    })
    await page.waitForTimeout(2831)
    assert(!await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/vale/'))))
    const start=Date.now()
    await key('j')
    await page.waitForFunction(()=>!!window.mirage.drone.pilot)
    data.deploymentMs=Date.now()-start
    await measure('cbe-exterior')
    if(FULL){
      await page.evaluate(()=>window.mirage.adrian.lens.distance=1.45)
      await page.waitForFunction(()=>window.mirage.adrian.lens.close<=1.46)
      await measure('cbe-close')
      await page.evaluate(()=>window.mirage.adrian.lens.distance=3.37)
      await page.waitForTimeout(891)
    }
    await key('v')
    await page.waitForFunction(()=>window.mirage.drone.entering)
    await measure('cbe-step',7333,292)
    await page.waitForFunction(()=>!window.mirage.drone.entering)
    await measure('cbe-lobby')
    assert(await page.evaluate(()=>window.mirage.drone.interior.includes('CBE')))
  }
  if(!STATIC){
    const start=Date.now()
    await key('o')
    await page.waitForFunction(()=>window.mirage.adrian?.inspecting)
    data.studioMs=Date.now()-start
    if(process.env.NO_CROP)await page.evaluate(()=>{
      const {studio}=window.mirage.adrian
      studio.crop=undefined
      studio.keyLight.crop={set(){}}
      for(const obj of studio.suit.group.children)obj.visible=true
      for(const obj of studio.keyLight.scene.children)obj.visible=true
    })
    if(NO_SHADOW)await page.evaluate(()=>{
      const {studio}=window.mirage.adrian
      studio.keyLight=undefined
      for(const obj of studio.suit.group.children){
        delete obj.material.defines.STUDIO_LIGHT
        obj.material.needsUpdate=true
      }
    })
    await measure('portrait')
    await key('2')
    await measure('suit')
    await key('6')
    await measure('eyes')
    if(STUDIO){
      await key('Space')
      await page.waitForTimeout(406)
      const paused=await page.evaluate(()=>{
        const {adrian:a,renderer:r}=window.mirage
        return [a.studio.held,r.domElement.width,r.domElement.height]
      })
      console.log('Paused',paused)
      assert.equal(paused[0],true)
      assert.equal(paused[1],data.build.css[0])
      assert.equal(paused[2],data.build.css[1])
    }
    if(FULL&&!STUDIO){
      // Start from a settled, paused full-length view. A queued jump
      // must keep framing the floor even after the animation pauses.
      await key('Space')
      await key('2')
      await page.waitForFunction(()=>!window.mirage.adrian.studio.dirty)
      await page.evaluate(()=>{
        const button=name=>document.querySelector('#vale-studio [data-action="'+name+'"]')
        button('previous').click()
        button('previous').click()
        for(let i=0;i<66;i++)button('step').click()
      })
      await page.waitForFunction(()=>!window.mirage.adrian.studio.dirty)
      const apex=await page.evaluate(()=>{
        const s=window.mirage.adrian.studio
        return [s.rehearsal.name,s.held,s.rehearsal.elevation,s.floorLock]
      })
      console.log('Paused jump',apex)
      await shot(LABEL+'-apex',70)
      assert(apex[0]==='Run jump'&&apex[1]&&apex[2]>.8&&apex[3]>.999)
    }
    await key('Escape')
    await page.waitForFunction(()=>!window.mirage.adrian.inspecting)
  }
  if(!STUDIO){
    await measure('restored')
    await key('j')
    await page.waitForFunction(()=>!window.mirage.drone.pilot)
    await measure('drone')
  }
})
