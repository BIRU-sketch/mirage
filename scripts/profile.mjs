import {inspect} from './view.mjs'
import {writeFile} from 'node:fs/promises'
await inspect(async (page)=>{
 await page.waitForTimeout(2500)
 const results=await page.evaluate(async (cfg)=>{
   const {renderer,city,groves,shadows,climate,streets,scene}=window.mirage
   const gl=renderer.getContext()
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
   let pending=[],out=[],times=[],prev=0,start=0,settled=0,changes=0
   const draws=[city.group,groves.group,streets.group]
   if(!ext)console.warn('no gpu timing')
   for(const [resolution,omit,count] of cfg){
    renderer.setPixelRatio(resolution)
    for(let i=0;i<draws.length;i++)draws[i].visible=!omit.includes('cgs'[i])
    for(const obj of scene.children)if(obj.isMesh&&obj.renderOrder===10)obj.visible=!omit.includes('t')
    shadows.enabled=omit.includes('smap')?0:2
    let deltas=[],stamp=[],gpu=[],latency=[],n=0,old
    await new Promise(resolve=>{
      function f(t){
        let now=performance.now()
        if(n===0) start=now
        if(n>6){
          deltas.push(now-prev)
          stamp.push(t-old)
          latency.push(now-t)
        }
        if(ext){
          if(n%3===0&&n>3){
            let q=gl.createQuery()
            gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
            pending.push(q)
          }else if(n%3===1&&n>4)gl.endQuery(ext.TIME_ELAPSED_EXT)
          while(pending.length>1&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
            const q=pending.shift();gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
          }
        }
        prev=now;old=t
        n++
        if(n<=count || (n-1)%3===0)requestAnimationFrame(f)
        else resolve()
      }
      requestAnimationFrame(f)
    })
    function stats(a){
      const b=a.slice().sort((a,b)=>a-b),mean=b.reduce((a,b)=>a+b,0)/b.length
      return [1000/mean,mean,b[b.length>>1],b[Math.floor(b.length*.95)],b.at(-1)].map(x=>+x?.toFixed(2))
    }
    const r={resolution,omit,delta:stats(deltas),raf:stats(stamp),latency:stats(latency),gpu:stats(gpu),tris:renderer.info.render.triangles}
    console.info(JSON.stringify(r));out.push({...r,deltas,stamp,gpuTimes:gpu,latencyList:latency})
   }
   return out
 },JSON.parse(process.env.PROFILE||'[[1,"",96],[0.8,"",90],[0.65,"",90],[1,"g",90],[1,"gs",85],[1,"c",90],[1,"t",90]]'))
 await writeFile('.cache/'+(process.env.LABEL||'perf')+'.json',JSON.stringify(results,null,2))
})
