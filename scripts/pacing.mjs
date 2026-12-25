import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
const {SCENE='garden2',LABEL='pacing',MS=4125,TRIALS='[[.8,0],[.8,3],[.8,2],[.62,0],[.62,3],[.8,0]]'.replaceAll('[.','[0.')}=process.env
const results=[]
await inspect(async page=>{
  await move(page,views[SCENE])
  await page.waitForTimeout(4100)
  for(const [res,max,mode='balanced',detail=.82] of JSON.parse(TRIALS)){
    const output=await page.evaluate(async ({res,max,mode,detail,ms})=>{
      const {renderer,settings,budget,optics,shadows,clouds}=window.mirage
      if(budget.submissions)budget.submissions.limit=0
      const {presets}=await import('/src/flight/settings.ts')
      Object.assign(settings,presets[mode],{preset:mode,resolution:100*res,adaptive:false,detail})
      budget.resize(true)
      // Pin the resolution while retaining the lighter postprocess pass.
      Object.defineProperty(budget,'fastLens',{value:true,configurable:true})
      const gl=renderer.getContext()
      await new Promise(r=>setTimeout(r,1370))
      const draw=optics.draw,begin=shadows.update,sky=clouds.update
      const deltas=[],ticks=[],backlog=[],fences=[],age=[]
      let lastFrame=0,lastTick=0,skip=false
      shadows.update=function(...args){
        const now=performance.now()
        if(lastTick)ticks.push(now-lastTick)
        lastTick=now
        while(fences.length){
          const [sync,t]=fences[0]
          if(gl.getSyncParameter(sync,gl.SYNC_STATUS)!==gl.SIGNALED)break
          age.push(now-t)
          gl.deleteSync(sync);fences.shift()
        }
        backlog.push(fences.length)
        skip=max<0||max>0&&fences.length>=max
        if(!skip)begin.apply(this,args)
      }
      clouds.update=function(...args){if(!skip)sky.apply(this,args)}
      optics.draw=function(...args){
        if(skip)return
        const time=performance.now()
        draw.apply(this,args)
        if(lastFrame)deltas.push(time-lastFrame)
        lastFrame=time
        fences.push([gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),time])
      }
      await new Promise(r=>setTimeout(r,ms))
      delete optics.draw;delete shadows.update;delete clouds.update;delete budget.fastLens
      for(const [sync] of fences)gl.deleteSync(sync)
      const stats=v=>{
        const sorted=v.slice().sort((a,b)=>a-b)
        return [sorted.reduce((s,t)=>s+t,0)/sorted.length,sorted[sorted.length>>1],sorted[Math.floor(sorted.length*.95)],sorted.at(-1)].map(n=>+n?.toFixed(1)||0)
      }
      return {res,max,mode,detail,ticks:stats(ticks),frames:stats(deltas),backlog:stats(backlog),age:stats(age),fps:+(deltas.length*1000/deltas.reduce((a,b)=>a+b,0)).toFixed(1),hitches:deltas.filter(x=>x>52).length}
    },{res,max,mode,detail,ms:+MS})
    console.log(JSON.stringify(output))
    results.push(output)
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(results,null,2))
  }
})

