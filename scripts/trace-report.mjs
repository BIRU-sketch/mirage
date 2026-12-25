import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('.cache/'+(process.argv[2]??'trace')+'.json'))
for(const {track,frames,loop,tasks,extended} of data.scenes){
  const draws=frames.slice(1).filter((f,j)=>f.serial!==frames[j].serial)
  const elapsed=frames.at(-1).raf-frames[0].raf
  const mean=key=>(draws.reduce((sum,f)=>sum+(f.duration[key]??0),0)/draws.length).toFixed(2)
  console.log(track,'submitted',(1000*draws.length/elapsed).toFixed(1),'fps over',Math.round(elapsed),
    'ms. Mean CPU ms per draw',Object.fromEntries(['render','traffic','people','city','districts','sight','shadows','lighting','hud'].map(k=>[k,mean(k)])))
  if(data.config.details){
    const peak=new Map()
    for(const f of frames.slice(1)){
      for(const [k,v] of Object.entries(f.duration))if(v>(peak.get(k)??0))peak.set(k,v)
    }
    console.log('Peak ms (nested)',Object.fromEntries(peak))
  }
  const sorted=frames.slice(1).sort((a,b)=>b.dt-a.dt)
  const max=key=>Math.max(...frames.slice(2).map(f=>f.duration[key]??0)).toFixed(1)
  console.log(track,'GPU timers',extended,'render',max('render'),'HUD',max('hud'),'traffic',max('traffic'),'people',max('people'),'shadows',max('shadows'))
  for(const frame of sorted.slice(0,5)){
    const {t,dt,late,wait,duration,gpu}=frame
    const first=t-dt,last=t
    const host=data.host.filter(h=>h.time>=first-300+data.boot.clock&&h.time<=last+200+data.boot.clock)
    const delta=k=>host.length>0?Math.round((host.at(-1)[k]-host[0][k])*.001):0
    const diff=host.map((h,i)=>i?h.time-host[i-1].time:200)
    const overlap=([u,d])=>u+d>first&&u<last
    const event=loop.filter(overlap).map(e=>e[1]).join('/')||'-'
    const cost=['people','traffic','city','districts','sight','shadows','groves','clouds','streets','lighting','render','hud','ready','attach','roadAttach','probe']
      .reduce((s,k)=>s+(duration[k]||0),0).toFixed(1)
    console.log(t.toFixed(0),'gap',dt,'latency',late,'JS',cost,'GPU',gpu??'-','timer',event,'node',Math.max(...diff)-200,'IO/MEM/CPU',delta('io'),delta('mem'),delta('queue'),
      'Ghz',(Math.min(...host.map(h=>h.cpu))*.001).toFixed(2),'gpuMHz',Math.max(...host.map(h=>h.gpu)))
    if(dt>72&&cost>35)console.log(duration)
  }
}

