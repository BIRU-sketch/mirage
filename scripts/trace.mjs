import {readFileSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'

// Low-overhead timing experiment. Render work, JS scheduling, RAF pacing
// and a separate Node clock are recorded on comparable timelines. On
// Linux the host samples use read-only counters, never power overrides.
const {MS=8600,SETTLE=3600,LABEL='trace',CFG='{}'}=process.env
const read=file=>{try{return readFileSync(file,'utf8')}catch{return ''}}
const number=(file,regex)=>parseFloat(read(file).match(regex)?.[1])||0
const pressure=k=>number('/proc/pressure/'+k,/some .*total=(\d+)/)
const records={host:[],scenes:[],config:JSON.parse(CFG),date:new Date().toISOString()}
const sample=()=>records.host.push({
  time:Math.round(performance.timeOrigin+performance.now()),
  cpu:number('/proc/cpuinfo',/cpu MHz\s*:\s*([\d.]+)/),
  gpu:Number(read('/sys/class/drm/card1/gt_act_freq_mhz')),
  free:number('/proc/meminfo',/MemAvailable:\s*(\d+)/),
  io:pressure('io'),mem:pressure('memory'),queue:pressure('cpu'),
  ac:Number(read('/sys/class/power_supply/AC/online')),
})
const interval=setInterval(sample,200)
try{
  await inspect(async page=>{
    const config=records.config
    records.boot=await page.evaluate(async config=>{
      const w=window.mirage,gl=w.renderer.getContext()
      const {presets}=await import('/src/flight/settings.ts')
      Object.assign(w.settings,presets[config.preset]||{},config)
      w.budget.resize(true)
      if(config.unculled)w.city.districts.enabled=w.city.sight.enabled=false
      for(const omit of config.omit??[]){
        const scene=w[omit]
        if(scene?.group)scene.group.visible=false
        if(scene?.update)scene.update=()=>{}
      }
      if(config.blank){
        w.optics.draw=()=>{}
        w.shadows.update=()=>{}
        w.clouds.update=()=>{}
      }
      let sample={}
      w.instrument=()=>{
        const t=sample
        sample={}
        return t
      }
      const time=(obj,method,name)=>{
        const orig=obj[method]
        obj[method]=function(...args){
          const now=performance.now()
          const res=orig.apply(this,args)
          const elapsed=performance.now()-now
          if(elapsed>=.15)sample[name]=+(elapsed+(sample[name]||0)).toFixed(2)
          return res
        }
      }
      for(const unit of ['people','traffic','city','shadows','groves','clouds','streets','lighting'])time(w[unit],'update',unit)
      time(w.city.districts,'update','districts')
      time(w.city.sight,'update','sight')
      time(w.optics,'draw','render')
      time(w.deck,'tick','hud')
      if(config.details){
        // These timings nest inside "render". Use them to attribute large
        // gaps. Do not sum parent and child times in an aggregate.
        const geometry=w.scene.children.find(c=>c.geometry?.computeBoundingSphere).geometry
        let proto=Object.getPrototypeOf(geometry)
        while(proto&&!Object.hasOwn(proto,'computeBoundingSphere'))proto=Object.getPrototypeOf(proto)
        if(proto)time(proto,'computeBoundingSphere','bounds')
        for(const k of ['bufferData','bufferSubData','texImage2D','texStorage2D','drawElementsInstanced'])time(gl,k,k)
        let scope='outside the scene'
        const draw=w.renderer.renderBufferDirect
        w.renderer.renderBufferDirect=function(...args){
          const object=args[4]
          scope=object?.name||object?.parent?.name||'unnamed pass'
          try{return draw.apply(this,args)}
          finally{scope='outside the scene'}
        }
        const upload=gl.texSubImage2D
        gl.texSubImage2D=function(...args){
          const source=args.at(-1),start=performance.now()
          const result=upload.apply(this,args)
          const elapsed=performance.now()-start
          if(elapsed>=.15){
            const label='upload '+scope+' '+(source?.width??args[4])+'x'+(source?.height??args[5])
            sample[label]=+(elapsed+(sample[label]||0)).toFixed(2)
          }
          return result
        }
        for(const [i,c] of ['inner','outer','moving'].entries())time(w.shadows[c],'render','cascade'+i)
        time(w.probe,'update','probe')
        time(w.budget.submissions,'ready','ready')
        time(w.city,'receive','attach')
        time(w.streets,'attach','roadAttach')
        time(w.people,'setup','crowd')
        time(w.traffic,'gather','routes')
      }
      return {adapter:w.budget.adapter,clock:performance.timeOrigin,webgl:gl.getParameter(gl.VERSION)}
    },config)
    for(const track of process.argv.slice(2).length?process.argv.slice(2):['garden2','hallNight','dawn-flight']){
      const scene=track.split('-')[0]
      await move(page,views[scene])
      await page.waitForTimeout(+SETTLE)
      if(track.endsWith('-flight'))await page.keyboard.down('w')
      const data=await page.evaluate(async ms=>{
        const w=window.mirage
        const gl=w.renderer.getContext()
        const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
        const frames=[],loop=[],tasks=[],pending=[]
        w.instrument()
        const observer=new PerformanceObserver(entries=>{
          for(const e of entries.getEntries())tasks.push([+e.startTime.toFixed(2),+e.duration.toFixed(2)])
        })
        observer.observe({entryTypes:['longtask']})
        let last=performance.now(),checking=null
        const interval=setInterval(()=>{
          const t=performance.now()
          if(t-last>41)loop.push([+last.toFixed(1),+(t-last).toFixed(1)])
          last=t
        },10)
        let start=0
        await new Promise(done=>{
          function frame(raf){
            const now=performance.now()
            const duration=w.instrument()
            if(!start)start=now
            const prior=frames.at(-1)
            if(checking){
              gl.endQuery(ext.TIME_ELAPSED_EXT)
              pending.push([frames.length,checking])
              checking=null
            }
            while(pending.length&&gl.getQueryParameter(pending[0][1],gl.QUERY_RESULT_AVAILABLE)){
              const [i,q]=pending.shift()
              if(frames[i])frames[i].gpu=+(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6).toFixed(3)
              gl.deleteQuery(q)
            }
            frames.push({t:+now.toFixed(2),raf:+raf.toFixed(2),dt:+(prior?now-prior.t:0).toFixed(2),late:+(now-raf).toFixed(2),
              width:w.renderer.domElement.width,heap:Math.round(performance.memory.usedJSHeapSize/1048576),calls:w.budget.calls,wait:w.city.streaming,
              serial:w.budget.submissions?.serial,pending:w.budget.submissions?.pending,
              duration})
            if(now-start>=ms){
              for(const [,q] of pending)gl.deleteQuery(q)
              done()
            }else{
              if(ext&&frames.length%3===1){
                checking=gl.createQuery()
                gl.beginQuery(ext.TIME_ELAPSED_EXT,checking)
              }
              requestAnimationFrame(frame)
            }
          }
          requestAnimationFrame(frame)
        })
        clearInterval(interval);observer.disconnect()
        return {frames,loop,tasks,extended:Boolean(ext)}
      },+MS)
      if(track.endsWith('-flight'))await page.keyboard.up('w')
      records.scenes.push({track,...data})
      const delta=data.frames.slice(1).map(f=>f.dt)
      console.log(track,'frames',delta.length,'fps',(1000*delta.length/delta.reduce((a,b)=>a+b)).toFixed(1),
        'max',Math.max(...delta),'delays',delta.filter(t=>t>50).length,'late timers',data.loop.length,'long JS',data.tasks.length)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(records)+'\n')
    }
  })
}finally{clearInterval(interval)}

