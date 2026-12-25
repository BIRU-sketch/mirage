/** Send the actual V key to all advertised terraces and entrances. */
import {createServer} from 'vite'
import {Entrances} from '../src/flight/entrances.ts'
import {publicDoors} from '../src/world/publicDoors.ts'
import {relief} from './world/sample.mjs'

const {LABEL='public-flight',STEPS,SCREEN}=process.env
const names=process.argv.slice(2)
const server=await createServer({cacheDir:'.cache/test-flight',server:{port:5179,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
process.env.W??='904'
process.env.H??='509'
const {inspect}=await import('./view.mjs')
const failed=[]
const registry=new Entrances(relief)
try{
  await inspect(async(page,shot)=>{
    await page.evaluate(()=>{
      const {climate,settings,budget,drone}=window.mirage
      drone.setFov(69)
      climate.hour=10.784;climate.preset='clear';climate.update(0,true)
      Object.assign(settings,{adaptive:false,resolution:91,detail:1,density:1})
      budget.resize(true)
    })
    const counts=new Map()
    for(const g of registry.gates){
      const i=counts.get(g.key)??0
      counts.set(g.key,i+1)
      const id=g.key+'-'+i
      if((names.length?!names.includes(id)&&!names.includes(g.key):!publicDoors[g.key])||STEPS!=='all'&&!g.first&&!names.includes(id))continue
      await page.evaluate(({p,f,base,key})=>{
        const {drone:d,city,venues,streets,renderer}=window.mirage
        d.set(p)
        window.inspectDoor=()=>{
          const {x,y,z}=d.position
          const g=d.doors.nearest
          return {u:+((x-f.x)*f.c+(z-f.z)*f.s).toFixed(2),v:+((z-f.z)*f.c-(x-f.x)*f.s).toFixed(2),
            y:+(y-base).toFixed(2),hint:g?.key,ready:!!g&&d.doors.ready(g),title:d.interior,flight:d.entering,contact:d.space.contacts,error:renderer.getContext().getError()}
        }
        window.loaded=()=>city.ready&&!city.streaming&&!streets.waiting.size&&window.inspectDoor().ready
      },{p:registry.pose(g),f:g.f,base:g.base,key:g.key})
      await page.waitForTimeout(305)
      await page.waitForFunction(()=>window.loaded(),null,{timeout:15600}).catch(()=>{})
      const before=await page.evaluate(()=>window.inspectDoor())
      if(SCREEN)await shot(LABEL+'-'+id+'-approach',230)
      await page.keyboard.press('v')
      await page.waitForTimeout(591)
      await page.waitForFunction(()=>!window.mirage.drone.entering,null,{timeout:16800}).catch(()=>{})
      await page.waitForTimeout(200)
      const after=await page.evaluate(()=>window.inspectDoor())
      const ok=before.hint===g.key&&after.title===g.label&&after.v<-.837&&Math.abs(after.u)<.619&&!after.error
      console.log(ok?'PASS':'FAIL',id,JSON.stringify(before),JSON.stringify(after))
      if(!ok)failed.push(id)
      if(SCREEN||!ok)await shot(LABEL+'-'+id+'-arrival',220)
    }
  })
}finally{await server.close()}
if(failed.length){console.log(failed);process.exitCode=1}
