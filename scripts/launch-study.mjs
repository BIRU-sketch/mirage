// Start with a fresh browser profile and sample only the loading period.
// Optional GL timing records CPU stalls in driver entry points. It can
// disturb the measurement, so leave it off for the final wall clock test.
import {inspect} from './view.mjs'
import {writeFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'

const {LABEL='launch',PROFILE,GL,SERIAL,SHOT,RELOAD=0}=process.env
const runs=[]
let session
async function before(page){
  if(PROFILE){
    session=await page.context().newCDPSession(page)
    await session.send('Profiler.enable')
    await session.send('Profiler.setSamplingInterval',{interval:1500})
    await session.send('Profiler.start')
  }
  await page.addInitScript(([enabled,serial])=>{
    const boot=window.bootMetrics={gl:{},long:[],links:[],coverage:0}
    performance.setResourceTimingBufferSize(10000)
    const observer=new PerformanceObserver(list=>{
      for(const entry of list.getEntries())boot.long.push([Math.round(entry.startTime),Math.round(entry.duration)])
    })
    observer.observe({type:'longtask',buffered:true})
    if(!enabled&&!serial)return
    const gl=WebGL2RenderingContext.prototype
    const events=new WeakMap()
    if(serial){
      const compile=gl.compileShader,link=gl.linkProgram
      const programs=boot.programsBySource=[]
      let queriedAt=0
      gl.compileShader=function(shader){
        if(!queriedAt)queriedAt=performance.now()
        return compile.call(this,shader)
      }
      gl.linkProgram=function(program){
        const before=performance.now()
        link.call(this,program)
        const status=this.getProgramParameter(program,this.LINK_STATUS)
        const now=performance.now()
        const shaders=this.getAttachedShaders(program)
        const body={status,ms:Math.round(now-before),total:Math.round(now-(queriedAt||before)),stamp:Math.round(now)}
        for(const shader of shaders){
          const which=this.getShaderParameter(shader,this.SHADER_TYPE)===this.VERTEX_SHADER?'vs':'fs'
          body[which]=this.getShaderSource(shader)
        }
        programs.push(body)
        queriedAt=0
      }
    }
    for(const key of ['shaderSource','compileShader','linkProgram','getProgramParameter','getShaderParameter','texImage2D','texImage3D','texSubImage2D','texSubImage3D','bufferData','bufferSubData','generateMipmap','getUniformLocation','getActiveUniform','readPixels','checkFramebufferStatus','getError']){
      const call=gl[key]
      const m=boot.gl[key]={calls:0,total:0,worst:0,slow:[]}
      gl[key]=function(...args){
        const t=performance.now()
        const result=call.apply(this,args)
        const elapsed=performance.now()-t
        m.calls++
        m.total+=elapsed
        if(elapsed>m.worst)m.worst=elapsed
        if(elapsed>18)m.slow.push([Math.round(t),Math.round(elapsed)])
        if(key==='linkProgram'){
          const e=[Math.round(t),0,0]
          boot.links.push(e);events.set(args[0],e)
        }
        if(key==='getProgramParameter'){
          const e=events.get(args[0])
          if(e&&result&&args[1]===0x91B1&&!e[1])e[1]=Math.round(t+elapsed)
          if(e&&result&&args[1]===this.LINK_STATUS)e[2]=Math.round(t+elapsed)
        }
        return result
      }
    }
  },[!!GL,!!SERIAL])
}
function cpuSummary(profile){
  const {nodes,samples,timeDeltas}=profile
  const id=new Map(nodes.map(n=>[n.id,n.callFrame]))
  const callers=new Map()
  for(const n of nodes)for(const child of n.children||[])callers.set(child,n.id)
  const functions={},files={}
  for(let i=0;i<samples.length;i++){
    const ms=timeDeltas[i]/1000
    let ptr=samples[i],n=id.get(ptr)
    const path=n.url.split('?')[0].split('/').at(-1)
    const key=(n.functionName||'(top)')+' '+path
    functions[key]=(functions[key]||0)+ms
    while(ptr&&!n.url&&callers.has(ptr)){
      ptr=callers.get(ptr);n=id.get(ptr)
    }
    const file=n.url?n.url.split('?')[0].split('/').at(-1):n.functionName
    files[file]=(files[file]||0)+ms
  }
  const top=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,32).map(([k,v])=>[k,Math.round(v)]))
  return {functions:top(functions),files:top(files)}
}
function status(){
  try{return readFileSync('/sys/class/power_supply/BAT0/status','utf8').trim()}catch{return 'unknown'}
}
await inspect(async page=>{
  for(let i=0;i<=+RELOAD;i++){
    if(i){
      if(session)await session.send('Profiler.start')
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForSelector('#boot.done',{state:'attached',timeout:85000})
    }
    const sample=await page.evaluate(()=>{
      const info=window.mirage
      const resources=performance.getEntriesByType('resource')
      const marks=performance.getEntriesByType('mark').filter(e=>e.name.startsWith('boot:')).map(e=>[e.name.slice(6),Math.round(e.startTime)])
      const byKind={}
      for(const {name,startTime:t,duration:d,encodedBodySize:size} of resources){
        const path=new URL(name).pathname
        const key=path.startsWith('/world/')?'world':path.split('.').at(-1)
        const g=byKind[key]??={n:0,bytes:0,first:Infinity,last:0}
        g.n++;g.bytes+=size;g.first=Math.min(g.first,Math.round(t));g.last=Math.max(g.last,Math.round(t+d))
      }
      return {...window.bootMetrics,marks,byKind,ms:Math.round(performance.now()),programs:info?.renderer.info.programs.length,keys:info?.renderer.info.programs.map(p=>[p.id,p.name,p.cacheKey]),
        blocks:info?.city.active,heap:Math.round(performance.memory.usedJSHeapSize/1048576)}
    })
    if(session){
      const {profile}=await session.send('Profiler.stop')
      sample.cpu=cpuSummary(profile)
      await writeFile('.cache/'+LABEL+i+'.cpuprofile',JSON.stringify(profile))
    }
    if(SHOT)await page.screenshot({path:'.cache/shots/'+LABEL+i+'.jpg',quality:95})
    if(sample.programsBySource){
      const programs=sample.programsBySource
      await writeFile('.cache/'+LABEL+i+'-programs.json',JSON.stringify(programs))
      sample.programsBySource=programs.map(({fs,vs,...e},i)=>({...e,id:i,size:fs.length+vs.length,defines:[...fs.matchAll(/^#define ([A-Z][A-Z0-9_]+) 1$/gm)].map(m=>m[1]),main:fs.slice(-93)}))
    }
    sample.power=status()
    runs.push(sample)
    console.log(i,sample.power,sample.ms,sample.blocks,sample.programs,sample.heap,sample.marks.map(x=>x[1]).join(','))
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(runs))
  }
},{},before)
