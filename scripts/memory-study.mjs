/** Local renderer inventory. Only inspects this test's own page and the
 * processes it launches. The chart does not include driver-internal caches.
 * Run from an isolated test profile, never collect counters in the game. */
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile,readFile} from 'node:fs/promises'
const {LABEL='working-set',SETTLE='1340',CFG='{}',COLLECT='0'}=process.env
const reports=[]
async function footprint(){
  const seen=new Set(),rss={pss:0,anon:0,swap:0,private:0}
  async function inspectProcess(pid){
    if(!pid||seen.has(pid))return
    seen.add(pid)
    const stat=await readFile('/proc/'+pid+'/smaps_rollup','utf8').catch(()=>'')
    const at=n=>Number(stat.match(new RegExp('^'+n+': +([0-9]+)','m'))?.[1]||0)
    rss.pss+=at('Pss')
    rss.anon+=at('Pss_Anon')
    rss.swap+=at('SwapPss')
    rss.private+=at('Private_Dirty')+at('Private_Clean')
    const p=await readFile('/proc/'+pid+'/task/'+pid+'/children','utf8').catch(()=>'')
    for(const child of p.split(' '))await inspectProcess(+child)
  }
  await inspectProcess(process.pid)
  return {count:seen.size,...Object.fromEntries(Object.entries(rss).map(([k,v])=>[k,Math.round(v/1024)]))}
}
await inspect(async(page)=>{
  const c=await page.context().newCDPSession(page)
  await page.evaluate(settings=>{
    const w=window.mirage
    Object.assign(w.settings,settings)
    w.budget.resize(true)
  },JSON.parse(CFG))
  for(const name of process.argv.slice(2)){
    if(!views[name])throw Error('Missing pose '+name)
    await move(page,views[name])
    await page.waitForTimeout(552)
    await page.waitForFunction(()=>window.mirage.city.streaming===0)
    await page.waitForFunction(()=>!window.mirage.venues.loading&&!window.mirage.residences.loading,null,{timeout:45000})
    await page.waitForTimeout(+SETTLE)
    if(COLLECT==='1')await c.send('HeapProfiler.collectGarbage')
    const heap=await c.send('Runtime.getHeapUsage')
    const report=await page.evaluate(()=>{
      const w=window.mirage
      const {scene,city,renderer,architecture,streets}=w
      const geometry=new Map(),buffers=new Set()
      const textures=new Map(),classes=new Map()
      const mib=n=>Math.round(n/(1024*1024)*100)/100
      const amount=(name,kind,n)=>{
        const q=classes.get(name)||{vertex:0,index:0,support:0,objects:0}
        q[kind]+=n;classes.set(name,q)
      }
      function charge(obj,name,k){
        const b=obj?.buffer
        if(!b||buffers.has(b))return
        buffers.add(b)
        amount(name,k,b.byteLength)
      }
      function picture(texture){
        if(!texture?.isTexture||textures.has(texture.uuid))return
        const im=texture.image||{}
        const i=Array.isArray(im)?im[0]?.image||im[0]||{}:im
        const depth=Array.isArray(im)?im.length:i.depth??1
        const channels={1028:1,1029:1,1030:2,1031:2,1023:4,1026:1,1027:1}[texture.format]||4
        const bytes={1009:1,1010:1,1011:2,1012:2,1013:4,1014:4,1015:4,1016:2,1020:4}[texture.type]||1
        const storage=texture.isCompressedTexture?texture.userData.gpuBytes??texture.mipmaps.reduce((a,m)=>a+m.data.byteLength,0):im.data?.byteLength||depth*(i.width||0)*(i.height||0)*channels*bytes
        const size=storage*(texture.generateMipmaps?4/3:1)
        textures.set(texture.uuid,{name:texture.name||(texture.isRenderTargetTexture?'target':'dynamic'),width:i.width,height:i.height,depth,
          channels,bytes,size:mib(size)})
      }
      function group(obj){
        const label=obj.name||obj.parent?.name||obj.material?.name||'other'
        let a=obj
        while(a.parent&&a.parent!==scene)a=a.parent
        return ((a===obj?'':a.name||'')+' '+label).replaceAll(/[0-9]+/g,'#').trim().slice(0,53)
      }
      scene.traverse(obj=>{
        if(!obj.geometry)return
        const g=obj.geometry
        const name=group(obj)
        amount(name,'objects',1)
        if(!geometry.has(g)){
          for(const a of Object.values(g.attributes))charge(a.isInterleavedBufferAttribute?a.data.array:a.array,name,'vertex')
          charge(g.index?.array,name,'index')
          charge(g.userData.lights,name,'support')
          geometry.set(g,name)
        }
        for(const u of Object.values(obj.material?.uniforms??{}))picture(u.value)
      })
      const categories={}
      for(const [name,row] of classes)categories[name]={
        m:mib(row.vertex+row.index+row.support),v:mib(row.vertex),i:mib(row.index),n:row.objects}
      const ranked=Object.entries(categories).sort((a,b)=>b[1].m-a[1].m)
      const layers=[...textures.values()].sort((a,b)=>b.size-a.size)
      const sum=w=>+w.toFixed(2)
      const rooms=[...w.venues.active].map(([id,r])=>[id,Number(r.mesh.visible),Math.round(r.latency)])
      return {rooms,t:performance.now(),programs:renderer.info.programs?.length,renderer:renderer.info.memory,geometry:sum(ranked.reduce((n,[,q])=>n+q.m,0)),
        categories:ranked,textures:sum(layers.reduce((n,q)=>n+q.size,0)),layers,program:w.budget.fps,cells:city.cells.size,
        faces:city.details.size,yards:city.housing?.loaded.size,sites:architecture.group.children.length,
        blocks:city.loaded.size,streetBlocks:streets.group.children.length,boots:w.budget.start}
    })
    const processMemory=await footprint()
    const entry={name,processMemory,heap:Object.fromEntries(Object.entries(heap).map(([k,v])=>[k,Math.round(v/1048576)])),...report}
    console.log(name,JSON.stringify({processMemory,heap:entry.heap,geometry:report.geometry,textures:report.textures,rooms:report.rooms,fps:report.program}))
    reports.push(entry)
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(reports,null,2)+'\n')
  }
})
