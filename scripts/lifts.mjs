import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {move} from './survey.mjs'
const {PREFIX='car',SHOW}=process.env
const locations={'national-museum':[198.7136,-6425.5471,3.3579,-95.29,1,10.6,'clear'],headquarters:[-615.553,-4049.281,2.8376,18,5,10.6,'clear'],Abrehot:[256.42,-5566.06,4.4,-90,0,10.84,'clear'],'2458-13868':[9617.32,-5043.07,1.89,89,0,10.84,'clear']}
await inspect(async (page,shot)=>{
  const ready=async (id)=>{
    await move(page,locations[id])
    await page.waitForFunction(id=>window.mirage.lifts.active.has(id),id,{timeout:12400})
    await page.evaluate(id=>{
      const {lifts,drone}=window.mirage
      const car=lifts.active.get(id).car
      const {frame:f,depth,levels}=car.spec
      const [x,z]=f.at(0,depth*.5+1.53)
      drone.set({x,y:levels[car.spec.ground??0]+1.33,z,heading:f.angle,pitch:0})
      drone.setFov(72);drone.cruise=2.04
      window.testLift=()=>{
        const {x,y,z}=drone.position
        return {x,y,z,slot:id,local:[f.u(x,z),y-car.height,f.v(x,z)].map(k=>+k.toFixed(3)),height:car.height,entrance:car.spec.ground??0,top:levels.at(-1),stage:car.stage,riding:car.riding,level:car.level,doors:car.doors,contacts:drone.space.contacts,bar:lifts.panel.innerText}
      }
    },id)
  }
  async function log(key){
    if(!SHOW)await page.waitForTimeout(249)
    else await shot(PREFIX+key,247)
    const r=await page.evaluate(()=>window.testLift())
    console.log(key,JSON.stringify(r))
    return r
  }
  for(const id of (process.argv.length>2?process.argv.slice(2):Object.keys(locations))){
    await ready(id)
    await page.waitForTimeout(573)
    if(id==='headquarters')await page.waitForFunction(()=>window.mirage.venues.active.has('headquarters@0'))
    const r=await log(id+'Door')
    assert.match(r.bar,/Fly inside/i)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.testLift().local[2]<.38,null,{timeout:4480}).catch(()=>{})
    await page.keyboard.up('w')
    const inside=await log(id+'In')
    assert.ok(Math.abs(inside.local[2])<.67,'unable to board')
    if(inside.entrance>0){
      await page.keyboard.press('[')
      await page.waitForFunction(()=>window.testLift().level===0&&window.testLift().stage==='idle',null,{timeout:8500})
      const below=await log(id+'Basement')
      assert.match(below.bar,/B1/)
      await page.keyboard.press('Home')
      await page.waitForFunction(()=>window.testLift().level===window.testLift().entrance&&window.testLift().stage==='idle',null,{timeout:8500})
      assert.match((await log(id+'Ground')).bar,/ G/)
    }
    await page.keyboard.press('End')
    await page.waitForFunction(()=>window.testLift().stage==='travel',null,{timeout:4064})
    const mid=await log(id+'Riding')
    assert.equal(mid.riding,true)
    if(id==='headquarters'){
      await page.waitForFunction(()=>window.testLift().height>231,null,{timeout:44000})
      await log(id+'Halfway')
    }
    await page.waitForFunction(()=>window.testLift().stage==='idle',null,{timeout:48500})
    const arrival=await log(id+'Reached')
    assert.ok(Math.abs(arrival.y-arrival.top-1.32)<.15)
    await page.keyboard.down('s')
    await page.waitForFunction(()=>window.testLift().local[2]>2.69,null,{timeout:4577}).catch(()=>{})
    await page.keyboard.up('s')
    const out=await log(id+'Out')
    assert.ok(out.local[2]>2.53,'exit is blocked')
    await page.evaluate(id=>{
      const {lifts,drone}=window.mirage
      const {frame:f,depth,levels}=lifts.active.get(id).car.spec
      const [x,z]=f.at(0,depth/2+1.306)
      drone.set({x,y:levels[0]+1.35,z,heading:f.angle,pitch:0})
    },id)
    const down=await log(id+'Call')
    assert.match(down.bar,/call/i)
    await page.keyboard.press('r')
    await page.waitForFunction(()=>{const s=window.testLift();return !s.level&&s.stage==='idle'},null,{timeout:49100})
    const again=await log(id+'Returned')
    assert.ok(Math.abs(again.y-down.y)<.14&&again.level===0&&again.doors===1)
  }
})
