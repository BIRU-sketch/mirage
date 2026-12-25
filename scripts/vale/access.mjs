import {inspect} from '../view.mjs'
import {move,views} from '../survey.mjs'
import assert from 'node:assert/strict'
const {LABEL='entries',VERBOSE,REAL,VERIFY}=process.env
const sites=process.argv.slice(2)
await inspect(async(page,shot)=>{
  for(const site of sites.length?sites:['headquarters','dashen','awash','zemen','wegagen','nib']){
    const start=await page.evaluate(id=>{
      const {drone:d,climate}=window.mirage
      const g=d.doors.gates.find(g=>g.key===id&&g.first)
      const p=d.doors.pose(g)
      d.set(p)
      climate.hour=10.1;climate.preset='clear';climate.update(0,true)
      return p
    },site)
    await page.waitForTimeout(1771)
    await page.waitForFunction(id=>{
      const {drone:d}=window.mirage
      const g=d.doors.gates.find(g=>g.key===id&&g.first)
      return d.doors.ready(g)
    },site,{timeout:13000}).catch(()=>console.log('not resident'))
    await page.keyboard.press('j')
    await page.waitForFunction(()=>window.mirage.adrian&&!document.querySelector('.identity-switch.busy'))
    await page.waitForTimeout(543)
    const logs=await page.evaluate(async({site,start,verbose})=>{
      const {adrian:a,drone:d}=window.mirage
      const g=d.doors.gates.find(g=>g.key===site&&g.first),f=g.f
      const q=a.ground
      const position=()=>{
        const p=a.walker.position
        return [f.u(p.x,p.z),f.v(p.x,p.z),p.y].map(x=>+x.toFixed(2))
      }
      const lines=[]
      const line=(...msg)=>lines.push(msg.map(k=>typeof k==='number'?+k.toFixed(3):k).join(' '))
      line(site,JSON.stringify(start),'pos',position(),'gate',d.doors.crossing?.key,'ready',d.doors.ready(g),'interior',d.interior)
      if(verbose){
        const {standingHeight}=await import('/src/vale/ground.ts')
        line('v terra floor water room stable')
        for(let i=-3;i<27;i++){
          const v=g.depth+g.length+(g.site?3.68:0)-.5*i
          const [x,z]=f.at(0,v),base=q.base(x,z)
          const y=q.floor(x,z,start.y+.05,base-.035)
          line(v,base,y,d.waterline(x,z)??'-',q.fits({x,y,z},standingHeight),q.stand(x,start.y,z)?.y??'-')
        }
      }
      return lines
    },{site,start,verbose:!!VERBOSE})
    console.log(logs.join('\n'))
    if(!await page.evaluate(()=>window.mirage.drone.pilot!=null))continue
    if(REAL){
      await shot(LABEL+'-'+site+'-door')
      await page.keyboard.press('v')
      await page.waitForTimeout(77)
      if(!await page.evaluate(()=>window.mirage.drone.entering))await page.keyboard.press('v')
      await shot(LABEL+'-'+site+'-steps',2094)
      await page.waitForFunction(()=>!window.mirage.drone.entering,null,{timeout:43000}).catch(()=>{})
      await shot(LABEL+'-'+site+'-lobby',1131)
    }
    const state=await page.evaluate(({site,real})=>{
      const {adrian:a,drone:d}=window.mirage
      const g=d.doors.gates.find(g=>g.key===site&&g.first),f=g.f,w=a.walker
      const info=()=>{
        const p=w.position
        return [f.u(p.x,p.z),f.v(p.x,p.z),p.y].map(n=>+n.toFixed(2))
      }
      const path=[info()]
      if(!real){
        d.enter()
        if(!d.entering)d.enter()
        for(let i=0;i<1481;i++){
          a.drive(1/60,0,0,new Set())
          if(i%60===0)path.push(info())
        }
      }
      return {end:info(),path,inside:d.interior}
    },{site,real:!!REAL})
    console.log(site,JSON.stringify(state))
    if(VERIFY)assert(state.end[1]<-1,site+' entrance')
  }
})
