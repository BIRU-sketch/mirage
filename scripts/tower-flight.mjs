/** Full streamed street approaches. W is held as in the live game, then
 * sweep the actual collision scene to the lift. Use STEPS=all for
 * auxiliary and rear entrances, RIDE=1 to board and travel one floor. */
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {publicSites} from '../src/world/venues.ts'
import {approachFlight,lobbyRoute} from '../src/world/arrivals.ts'
import {approachPose} from '../src/flight/entrances.ts'
import {relief} from './world/sample.mjs'
const args=process.argv.slice(2)
const {LABEL='tower-flight',STEPS,RIDE,SCREEN}=process.env
const server=await createServer({cacheDir:'.cache/test-flight',server:{port:5179,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
process.env.W??='1120'
process.env.H??='630'
const {inspect}=await import('./view.mjs')
const failed=[]
try{
  await inspect(async(page,shot)=>{
    await page.evaluate(()=>{
      const {climate,settings,budget}=window.mirage
      climate.hour=10.136;climate.preset='clear';climate.update(0,true)
      Object.assign(settings,{adaptive:false,resolution:90,detail:1.02,density:1})
      budget.resize(true)
    })
    const sites=publicSites.filter(s=>(s.key==='headquarters'||s.tower)&&(!args.length||args.includes(s.key)))
    assert.ok(sites.length)
    for(const s of sites){
      for(const [i,e] of s.entries.entries()){
        if(e.shared||i&&STEPS!=='all')continue
        const id=s.key+'-'+i
        const entry=approachFlight(s,i,relief)
        const p=approachPose({...entry,site:s},relief)
        const route=lobbyRoute(s,i).map(([x,z])=>s.frame.at(x,z))
        const test={p,key:s.key,base:s.base,f:entry.f,route}
        const result=await page.evaluate(test=>{
          const {drone,city,streets,venues,renderer}=window.mirage
          const {p,key,base,f,route}=test
          drone.setFov(62)
          drone.set(p)
          window.surveyEntry=()=>{
            const {x,y,z}=drone.position
            const u=(x-f.x)*f.c+(z-f.z)*f.s,v=(z-f.z)*f.c-(x-f.x)*f.s
            return {u,v,y:y-base,title:drone.interior,hint:drone.doors.nearest?.key,contact:drone.space.contacts,error:renderer.getContext().getError(),active:venues.active.has(key+'@0')}
          }
          window.surveyLanding=()=>{
            let prev=drone.position.clone(),miss=[]
            for(const [x,z] of route){
              const next=prev.clone().set(x,base+1.481,z),target=next.clone()
              drone.space.move(prev,target,next.clone().sub(prev))
              if(target.distanceTo(next)>.06)miss.push([x,z,target.x,target.z].map(n=>+n.toFixed(3)))
              prev=next
            }
            return miss
          }
          window.ready=()=>city.ready&&!city.streaming&&!streets.waiting.size&&venues.active.has(key+'@0')
          return window.surveyEntry()
        },test)
        await page.waitForTimeout(405)
        await page.waitForFunction(()=>window.ready(),null,{timeout:18500}).catch(()=>{})
        if(SCREEN)await shot(LABEL+'-'+id+'-outside',692)
        const before=await page.evaluate(()=>window.surveyEntry())
        await page.keyboard.down('w')
        await page.waitForFunction(()=>window.surveyEntry().v< -2.66,null,{timeout:9400}).catch(()=>{})
        await page.keyboard.up('w')
        await page.waitForTimeout(421)
        const [end,miss]=await page.evaluate(()=>[window.surveyEntry(),window.surveyLanding()])
        const ok=before.active&&end.active&&end.v< -2&&end.title===s.title&&Math.abs(end.u)<.62&&!miss.length&&!end.error
        console.log(ok?'PASS':'FAIL',id,'outside',JSON.stringify(before),'inside',JSON.stringify(end),'route',JSON.stringify(miss))
        if(!ok||SCREEN)await shot(LABEL+'-'+id+'-inside',215)
        if(!ok){failed.push(id);continue}
        if(process.env.PLAN&&i===0){
          await page.waitForFunction(()=>!!window.mirage.drone.section)
          await page.keyboard.press('i')
          await page.waitForSelector('.floor-plan:not([hidden])')
          await shot(LABEL+'-'+id+'-plan',311)
          assert.equal(await page.locator('#planLevel').textContent(),'G')
          await page.keyboard.press('Escape')
          assert.equal(await page.locator('.floor-plan').isVisible(),false)
        }
        if(RIDE&&i===0){
          await page.evaluate(key=>{
            const {drone,lifts}=window.mirage,car=lifts.active.get(key).car
            const {frame:f,levels,depth}=car.spec
            const [x,z]=f.at(0,depth/2+1.47)
            drone.set({x,y:levels[0]+1.395,z,heading:f.angle,pitch:0})
            drone.cruise=2.13
            window.ride=()=>[f.v(drone.position.x,drone.position.z),car.level,car.stage,drone.levelIndex,drone.interior]
          },s.key)
          await page.waitForTimeout(415)
          await page.keyboard.down('w')
          await page.waitForFunction(()=>window.ride()[0]<.59,null,{timeout:6000})
          await page.keyboard.up('w')
          await page.keyboard.press(']')
          await page.waitForFunction(()=>window.ride()[1]===1&&window.ride()[2]==='idle',null,{timeout:12000})
          await page.keyboard.down('s')
          await page.waitForFunction(()=>window.ride()[0]>2.66,null,{timeout:6000})
          await page.keyboard.up('s')
          const arrival=await page.evaluate(()=>window.ride())
          assert.equal(arrival[3],1)
          console.log('LIFT',s.key,...arrival)
          await page.evaluate(()=>{window.mirage.drone.cruise=32})
        }
      }
    }
  })
}finally{await server.close()}
assert.deepEqual(failed,[])
