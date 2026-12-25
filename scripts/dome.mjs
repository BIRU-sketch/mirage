/** Play a full exhibition loop on a private, HMR-free preview. */
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'

const label=process.env.LABEL||'dome'
const server=await createServer({cacheDir:'.cache/plate-server',server:{port:5178,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
const {inspect}=await import('./view.mjs')
const {move,views}=await import('./survey.mjs')
try{
  await inspect(async(page,shot)=>{
    await page.keyboard.press('h')
    await move(page,views[process.env.SPOT||'dmOrbit'])
    await page.waitForTimeout(420)
    await page.waitForFunction(()=>mirage.venues.current?.key==='planetarium'&&!mirage.venues.loading&&mirage.city.ready)
    await page.waitForTimeout(1700)
    await page.evaluate(()=>{
      const {climate,renderer,budget}=mirage
      climate.elapsed=0
      climate.update(0,true)
      window.records=[]
      const draw=renderer.render
      let last,serial=-1
      renderer.render=function(scene,c){
        if(scene===mirage.scene&&c===mirage.drone.camera&&budget.submissions.serial!==serial){
          const t=performance.now()
          if(last)window.records.push([climate.elapsed,t-last,budget.triangles,budget.sampleWidth,budget.calls])
          last=t
          serial=budget.submissions.serial
        }
        return draw.call(renderer,scene,c)
      }
    })
    for(const cue of [3,19,35,52,64,72,83,96,109,119.8,120.22,132.1]){
      await page.waitForFunction(t=>mirage.climate.elapsed>=t,cue,{timeout:32000})
      await shot(label+'-'+Math.round(cue*10),0)
      const [t,fps,width,error]=await page.evaluate(()=>[mirage.climate.elapsed,mirage.budget.fps,mirage.budget.sampleWidth,mirage.renderer.getContext().getError()])
      if(error)throw Error('WebGL error '+error)
      console.log('Cue',t.toFixed(1),Math.round(fps),'fps',width)
    }
    const records=await page.evaluate(()=>window.records)
    await writeFile('.cache/'+label+'-loop.json',JSON.stringify(records))
    const ms=records.map(r=>r[1]).sort((a,b)=>a-b)
    console.log('Measured with 12 screenshots',ms.length,(1000*ms.length/ms.reduce((a,b)=>a+b,0)).toFixed(1),'fps',
      'median, p95, p99, max',...[.5,.95,.99,.999999].map(p=>ms[Math.floor(p*ms.length)].toFixed(2)))
  })
}finally{await server.close()}
