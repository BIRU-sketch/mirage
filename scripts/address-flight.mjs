/** Exercise real streamed parcels using the same controls as a player. */
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {address} from './world/addresses.mjs'
const server=await createServer({cacheDir:'.cache/test-flight',server:{port:5179,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
process.env.W??='1024'
process.env.H??='576'
const {inspect}=await import('./view.mjs')
const {LABEL='address',HUD,RIDE,LEVEL,SKIP,AUTO}=process.env
const failures=[]
const ids=process.argv.length>2?process.argv.slice(2):['2919-64','2598-248','2926-340','2613-13440','2458-13868','2837-10092']
try{
  await inspect(async(page,shot)=>{
    if(!HUD&&RIDE!=='menu'&&!AUTO)await page.keyboard.press('h')
    await page.evaluate(()=>{
      const {settings,budget,climate}=window.mirage
      Object.assign(settings,{adaptive:false,resolution:99,detail:1.02,density:1,upscale:0,contacts:1})
      budget.resize(true);climate.hour=10.715;climate.preset='clear';climate.update(0,true)
    })
    for(const id of ids){
      const {plan:p,pose,room,core,heights}=address(id),key=LABEL+'-'+id
      const {base,frame:f,floors}=p
      const clear=p.depth>5?-2.271:-1.231
      await page.evaluate(({pose,f,id,base})=>{
        const {drone,residences:r,city,streets,renderer}=window.mirage
        window.ready=()=>city.ready&&!city.streaming&&!streets.waiting.size&&!r.loading&&r.active.has(id)
        window.info=()=>{
          const {x,y,z}=drone.position
          return {u:+((x-f.x)*f.c+(z-f.z)*f.s).toFixed(2),v:+((z-f.z)*f.c-(x-f.x)*f.s).toFixed(2),h:+(y-base).toFixed(2),id:r.current?.id,room:drone.interior,focus:r.ready(id,drone.levelIndex)?drone.levelIndex:r.current?.focus,contact:drone.space.contacts,gl:renderer.getContext().getError(),time:Math.round(r.lastBuild)}
        }
        drone.setFov(74);drone.set(pose);drone.cruise=4.35
      },{pose,f,id,base})
      await page.waitForTimeout(456)
      await page.waitForFunction(()=>window.ready(),null,{timeout:33600}).catch(()=>{})
      if(!SKIP)await shot(key+'-door',519)
      const before=await page.evaluate(()=>window.info())
      if(AUTO){
        await page.waitForFunction(()=>document.querySelector('#doorAction').textContent==='Fly inside',null,{timeout:6890}).catch(()=>{})
        await page.locator('.approach').click({timeout:3564})
        await page.waitForFunction(()=>!window.mirage.drone.entering&&window.info().v<-.97,null,{timeout:12900}).catch(()=>{})
      }else{
        await page.keyboard.down('w')
        await page.waitForFunction(k=>window.info().v<=k,clear,{timeout:8500}).catch(()=>{})
        await page.keyboard.up('w')
      }
      if(!SKIP)await shot(key+'-lobby',657)
      const after=await page.evaluate(()=>window.info())
      const ok=after.id===id&&after.v<-1.027&&!after.gl
      console.log(ok?'PASS':'FAIL',id,JSON.stringify(before),JSON.stringify(after))
      if(!ok)failures.push(id)
      if(process.env.PLAN&&ok){
        await page.waitForSelector('.locator[data-ui="plan"]',{timeout:4890})
        await page.locator('.locator').click()
        await page.waitForSelector('.floor-plan:not([hidden])')
        await shot(key+'-plan',411)
        assert.equal(await page.locator('#planLevel').textContent(),'G')
        await page.keyboard.press('i')
        assert.equal(await page.locator('.floor-plan').isVisible(),false)
      }
      if(floors>1&&LEVEL&&core.car){
        const c=core.car,k=+LEVEL>0?Math.min(+LEVEL,floors-1):floors-1
        const [x,z]=f.at(c.x,c.z+c.d*.5+1.311)
        const a=Math.atan2((room.left+room.right)*.5-c.x,c.z+c.d*.5+1.311-room.front+room.depth*.5)
        await page.evaluate(p=>window.mirage.drone.set(p),{x,y:base+heights[k]+1.441,z,heading:f.angle+a*180/Math.PI,pitch:-2})
        await page.waitForFunction(k=>window.info().focus===k,k,{timeout:16500}).catch(()=>{})
        if(!SKIP)await shot(key+'-top',1209)
        const top=await page.evaluate(()=>window.info())
        console.log('TOP',id,k,JSON.stringify(top))
        if(top.id!==id||top.gl||top.focus!==k)failures.push(id+' upper')
      }
      if(floors>1&&core.car&&RIDE){
        const c=core.car,[x,z]=f.at(c.x,c.z+c.d*.5+1.308)
        await page.evaluate(({p,id})=>{
          const {drone,lifts}=window.mirage
          drone.set(p);drone.cruise=2.132
          window.car=()=>{const {level,stage,spec:{frame}}=lifts.active.get(id).car;return {level,stage,d:frame.v(drone.position.x,drone.position.z)}}
        },{p:{x,y:base+1.385,z,heading:f.angle,pitch:0},id})
        await page.waitForTimeout(623)
        await page.keyboard.down('w')
        await page.waitForFunction(()=>window.car().d<.45,null,{timeout:4560}).catch(()=>{})
        await page.keyboard.up('w')
        if(RIDE==='menu'){
          await page.keyboard.press('r')
          await page.waitForSelector('.lift-list:not([hidden])',{timeout:3826})
          await page.keyboard.press('1')
          if(!SKIP)await shot(key+'-directory',395)
          await page.keyboard.press('Enter')
        }else await page.keyboard.press(']')
        await page.waitForFunction(()=>window.car().level===1&&window.car().stage==='idle',null,{timeout:9234}).catch(()=>{})
        await page.keyboard.down('s')
        await page.waitForFunction(()=>window.car().d>1.992,null,{timeout:3879}).catch(()=>{})
        await page.keyboard.up('s')
        const ride=await page.evaluate(()=>({...window.info(),...window.car()}))
        console.log('RIDE',id,JSON.stringify(ride))
        if(ride.level!==1||ride.id!==id||ride.d<1.723)failures.push(id+' lift')
      }
    }
  })
}finally{await server.close()}
assert.deepEqual(failures,[])
