// Optional Linux diagnostics for an isolated Playwright process tree.
// Only the test browser is counted. fdinfo engine times avoid attributing
// another application's GPU work to this renderer in wall-clock queries.
import {readFile,readdir} from 'node:fs/promises'
const safe=async path=>readFile(path,'utf8').catch(()=>'')
const n=async p=>+(await safe('/sys/'+p)).trim()||0
export async function clocks(){
  const [mhz,cpu,temp]=await Promise.all([
    n('class/drm/card1/gt/gt0/rps_act_freq_mhz'),
    n('devices/system/cpu/cpu0/cpufreq/scaling_cur_freq'),
    n('class/thermal/thermal_zone13/temp'),
  ])
  return [mhz,cpu*.001,temp*.001]
}
export async function gpuCounters(){
  const seen=new Set(),engines=new Map()
  async function local(pid){
    if(!pid||seen.has(pid))return
    seen.add(pid)
    const root='/proc/'+pid+'/'
    const kids=await safe(root+'task/'+pid+'/children')
    await Promise.all(kids.trim().split(' ').map(child=>local(+child)))
    const fdroot=root+'fdinfo/'
    const fds=await readdir(fdroot).catch(()=>[])
    for(let i=0;i<fds.length;i+=48){
      const info=await Promise.all(fds.slice(i,i+48).map(x=>safe(fdroot+x)))
      for(const entry of info){
        const id=entry.match(/^drm-client-id:\s*(\d+)/m)?.[1]
        if(!id||engines.has(id))continue
        const task=Object.fromEntries([...entry.matchAll(/^drm-engine-([-\w]+):\s*(\d+) ns/gm)].map(m=>[m[1],Number(m[2])]))
        if(Object.keys(task).length)engines.set(id,task)
      }
    }
  }
  await local(process.pid)
  return engines
}
export function elapsed(a,b,frames){
  const totals={}
  for(const [id,end] of b){
    const start=a.get(id)
    if(!start)continue
    for(const [name,ns] of Object.entries(end))totals[name]=(totals[name]||0)+ns-start[name]
  }
  return Object.fromEntries(Object.entries(totals).filter(([,v])=>v>0).map(([k,v])=>[k,+(v*1e-6/frames).toFixed(3)]))
}
