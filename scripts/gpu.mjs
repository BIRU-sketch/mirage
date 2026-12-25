// GPU timings are diagnostic only. Never poll a query synchronously or
// include this observer in the player. See docs/PERFORMANCE.md.
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
const {MS=4400, SETTLE=2850, LABEL='gpu', CFG='{}', PER_GROUP, SITES, LOCK=0, FACTOR=0, FLY}=process.env
const result=[]
await inspect(async page=>{
  const info=await page.evaluate(([conf,lock,factor])=>{
    const {renderer,budget,settings}=window.mirage
    const gl=renderer.getContext()
    const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    Object.assign(settings,conf)
    budget.resize(true)
    if(lock)budget.ratio=lock/innerWidth
    if(factor)budget.detailFactor=factor
    if(lock||factor)budget.apply()
    return {timer:!!ext,adapter:budget.adapter,driver:gl.getParameter(gl.VERSION)}
  },[JSON.parse(CFG),+LOCK,+FACTOR])
  console.log(info)
  if(!info.timer){
    console.warn('GPU timer queries are unavailable on this Chromium configuration. Use bench.mjs for frame pacing.')
    return
  }
  for(const name of process.argv.slice(2)){
    await move(page,views[name])
    await page.evaluate(()=>window.mirage.budget.reset(300))
    await page.waitForTimeout(+SETTLE)
    if(FLY)await page.keyboard.down('w')
    const item=await page.evaluate(async ([ms,detailed,individual])=>{
      const {renderer,scene,optics,probe,clouds,budget}=window.mirage
      const gl=renderer.getContext()
      const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const original=renderer.render
      const draw=renderer.renderBufferDirect
      let inView=false,current=null
      const serial=budget.submissions.serial
      const queries=[],durations={}
      let invalid=0
      const names=new Map(Object.keys(optics).map(k=>[optics[k],k]))
      const classify=(obj,cam)=>{
        if(obj===scene)return cam.isOrthographicCamera?'shadow_'+renderer.getRenderTarget()?.width:'main'
        if(obj===clouds.scene)return 'clouds'
        if(obj===probe.view)return 'probe'
        return names.get(obj)||'other'
      }
      const group=o=>{
        if(o.parent?.parent?.name==='Architecture'&&o.parent.name===o.name)o=o.parent
        if(individual&&(o.parent?.name==='Architecture'||o.parent?.name==='Traffic'||o.parent?.name==='Public life'))return o.name
        const key=o.parent?.name==='Architecture'?'Landmarks':o.name||o.parent?.name||'Surface'
        if(/Walker|resident|furniture|Foot contact/.test(key))return 'Crowds'
        if(/LRT|route|traffic|Car|Minibus|contact|bus|rossover|aircraft|Fastback|Line taxi/.test(key))return 'Traffic'
        return key
      }
      const end=()=>{
        if(!current)return
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        queries.push(current)
        current=null
      }
      if(detailed)renderer.renderBufferDirect=function(cam,sc,g,m,o,p){
        if(inView){
          const key=group(o)
          if(current?.key!==key){
            end()
            const q=gl.createQuery()
            current={q,key}
            gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
          }
        }
        return draw.call(renderer,cam,sc,g,m,o,p)
      }
      renderer.render=function(obj,cam){
        const key=classify(obj,cam)
        if(detailed&&key==='main'){
          inView=true
          try{return original.call(renderer,obj,cam)}
          finally{end();inView=false}
        }
        const q=gl.createQuery()
        gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
        try{return original.call(renderer,obj,cam)}
        finally{gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push({q,key})}
      }
      function collect(){
        const bad=gl.getParameter(ext.GPU_DISJOINT_EXT)
        while(queries.length){
          const {q,key}=queries[0]
          if(!bad&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break
          if(bad)invalid++
          else (durations[key]??=[]).push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(q)
          queries.shift()
        }
      }
      const start=performance.now()
      try{
        await new Promise(resolve=>{
          function step(t){
            if(queries.length>14)collect()
            if(t-start>=ms)resolve()
            else requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        })
      }finally{renderer.render=original;renderer.renderBufferDirect=draw}
      const count=budget.submissions.serial-serial
      for(let i=0;i<90&&queries.length;i++){await new Promise(requestAnimationFrame);collect()}
      for(const {q} of queries)gl.deleteQuery(q)
      const pass={}
      const fmt=t=>Math.round(t*1000)/1000
      for(const [k,a] of Object.entries(durations)){
        a.sort((a,b)=>a-b)
        pass[k]={n:a.length,median:fmt(a[a.length>>1]),p95:fmt(a[Math.floor(a.length*.95)]),amortized:fmt(a.reduce((x,y)=>x+y,0)/count)}
      }
      return {count,invalid,dropped:queries.length,width:renderer.domElement.width,input:budget.sampleWidth,detail:budget.detail,fast:budget.fastLens,pass}
    },[+MS,!!PER_GROUP,!!SITES])
    if(FLY)await page.keyboard.up('w')
    result.push({name,...item})
    console.log(JSON.stringify(result.at(-1)))
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify({info,result},null,2))
  }
})

