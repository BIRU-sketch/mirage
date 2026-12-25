import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

const {PREFIX='geese',WAIT=820}=process.env
const test={
  wade:[0,6.1,1.89,1.35,102,12.7,41],
  profile:[0,16.5,1.65,1.36,-85,9.05,28],
  paddle:[0,2.6,4,1.75,148,16.9,29],
  wide:[0,2.6,10,1.95,135,15.2,49],
  light:[1,8.4,5,1.65,-120,17.61,45],
  fly:[14,.4,2.4,.32,-110,12.51,44],
  bank:[14,2.83,6,3.96,29,10.6,42],
  wings:[14,5.48,12,4.82,159,11,54],
  arc:[13,9.75,8,1.4,79,17.38,45],
  flock:[13,3.66,18,2.44,-110,16.22,55],
  glide:[15,16.91,14,2.86,22,7.61,46],
}
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async()=>{
    const {climate,budget,settings}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    Object.assign(settings,{adaptive:false,resolution:100,upscale:0})
    budget.resize(true)
  })
  for(const k of process.argv.length>2?process.argv.slice(2):Object.keys(test)){
    if(!test[k]&&views[k])await move(page,views[k])
    else console.log(k,await page.evaluate(async([id,time,d,yawY,angle,hour,lens])=>{
      const {fowl,drone,climate,settings,renderer,lakes}=window.mirage
      const {orbit}=await import('/src/world/fowl.ts')
      const g=fowl.families[id]
      climate.elapsed=time
      const s=orbit(g,0,time)
      const a=s.yaw+angle*Math.PI/180
      const x=s.x+Math.sin(a)*d,z=s.z+Math.cos(a)*d
      const heading=Math.atan2(-Math.sin(a),Math.cos(a))*180/Math.PI
      const pitch=Math.atan2((g.air?0:.112)-yawY,d)*180/Math.PI
      settings.lens=lens
      drone.setFov(lens)
      drone.set({x,z,y:s.y+yawY,heading,pitch})
      climate.hour=hour
      climate.preset='broken'
      climate.update(0,true)
      lakes.mirror.valid=false
      return [x,z,s.y+yawY,heading,pitch,lens].map(x=>+x.toFixed(3))
    },test[k]))
    await page.waitForTimeout(450)
    await page.waitForFunction(()=>!window.mirage.city.streaming)
    await shot(PREFIX+k,+WAIT)
    const counts=await page.evaluate(()=>{
      const {fowl,drone,renderer}=window.mirage
      return [renderer.getContext().getError(),fowl.count,drone.fov]
    })
    console.log('counts',counts)
    assert.equal(counts[0],0)
    if(test[k])assert.ok(counts[1]>0)
  }
  await page.evaluate(()=>window.mirage.settings.population=0)
  await page.waitForTimeout(412)
  assert.ok(await page.evaluate(()=>window.mirage.fowl.count===0&&window.mirage.fowl.wakes.uWakeCount.value===0&&window.mirage.fowl.group.children.every(o=>!o.visible)))
  console.log('No birds or wakes with population off')
})
