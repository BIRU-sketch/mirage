import {inspect} from './view.mjs'
const {PREFIX='kinf',WAIT=925}=process.env
// Local camera offsets in the deck frame, looking at the selected craft.
// For the underside and tower views the target stays at the gate.
const positions={
  jet:[0,8,13,4.68,8,true],
  pad:[0,8,-28,18,34,true],
  rail:[0,9,3.5,2.35,9.1,true],
  body:[0,6.3,8.23,3.2,5.631,true],
  lift:[0,22,15,7,13,true],
  tower:[0,23.1,38,-17.91,37,false],
  exit:[0,29,24,8,26,true],
  boarding:[0,3,2.6,1.8,-6.4,true],
  wing:[0,12,-8.76,4,5.65,true],
  banking:[9,47,9.585,6.13,13.871,true],
  night:[2,6,14.512,9.5,23.68,true,19.6],
  nightLift:[4,21,-18,12.19,21.3,true,19.92],
  aerial:[1,7,32,66,24,true],
  cruise:[0,58,-8,5,17,true,17.61],
  sky:[6,50.8,13,3,12,true,7.92],
  sign:[0,7,1,3.2,3.539,false],
}
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async conf=>{
    const w=window.mirage
    Object.assign(w.settings,{adaptive:false},conf)
    w.budget.resize(true)
    const state=w.traffic.kinf
    const base=state.update.bind(state)
    state.update=(pos,t,view,shadows)=>base(pos,window.airClock??t,view,shadows)
  },JSON.parse(process.env.CFG||'{}'))
  for(const key of process.argv.slice(2)){
    const pose=positions[key]
    if(!pose)throw Error(key)
    const actual=await page.evaluate(([i,time,x,y,z,follow,hour=9.26])=>{
      const {traffic,drone,climate}=window.mirage
      const network=traffic.kinf.line
      window.airClock=network.legs[i].start+time
      const f=network.sample(0,window.airClock)
      const origin=follow?f:network.stops[i]
      const a=follow?f.heading:origin.angle,c=Math.cos(a),s=Math.sin(a)
      const u=origin.x+x*c-z*s,v=origin.z+x*s+z*c
      const heading=(a+Math.atan2(-x,z))*180/Math.PI
      const pitch=Math.atan2(1.527-y,Math.hypot(x,z))*180/Math.PI
      drone.set({x:u,y:origin.y+y,z:v,heading,pitch})
      climate.hour=hour;climate.update(0,true)
      return [u,v,origin.y+y-drone.terrain.at(u,v),heading,pitch].map(a=>+a.toFixed(2))
    },pose)
    await page.waitForTimeout(190)
    await page.waitForFunction(()=>!window.mirage.city.streaming,null,{timeout:6000}).catch(()=>{})
    await shot(PREFIX+key,+WAIT)
    console.log(key,actual,await page.evaluate(()=>[window.mirage.traffic.kinf.count,Math.round(window.mirage.budget.fps)]))
  }
})

