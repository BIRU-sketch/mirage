// Staged model inspection on the real East-West street. Only the QA
// camera and traffic placement are overridden, never shipped to players.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import assert from 'node:assert/strict'

const {LABEL='fleet',MS=0,SCALE=98,TURN='012',HOUR=9.13,FOV=33,LEVEL=10,WAIT=630,WEATHER='broken',TIME=38.2,ROAD=16002,AT=71,SIDE=1.575}=process.env
const choices=process.argv.slice(2).map(Number)
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async([hour,preset,scale,time,fov,road,at,side])=>{
    const {traffic,climate,drone,settings,budget}=window.mirage
    const {positionAlong}=await import('/src/world/network.ts')
    Object.assign(settings,{adaptive:false,resolution:scale,upscale:0,contacts:1,reflections:2})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.hour=hour;climate.preset=preset;climate.elapsed=time
    update(0,true)
    const r=traffic.network.routes[road]
    const {x,z,dx,dz}=positionAlong(r,at,side)
    const surface=(x,z)=>drone.terrain.at(x,z)
    const y=surface(x,z)+.094+r.kind*.022
    const rise=(surface(x+2*dx,z+2*dz)-surface(x-2*dx,z-2*dz))*.25
    const bank=(surface(x-dz,z+dx)-surface(x+dz,z-dx))*.5
    drone.setFov(fov)
    const marker={slot:0,bus:false,body:0x7d1d19}
    traffic.kinf.hide()
    traffic.air.batch.mesh.visible=false
    traffic.update=()=>{
      const b=marker.bus
      traffic.agents[marker.slot].put(x,y,z,dx,dz,rise,1,marker.body,0xf4b73c,403+bank,0,.48)
      traffic.shadow.put(x,y+.046,z,dx,dz,rise,1,b?7:3.18,b?1.81:1.36,climate.uniforms.uLighting.value*5.3)
      for(const batch of traffic.agents)batch.commit()
      traffic.shadow.commit()
    }
    window.focusCar=([i,j,level])=>{
      const bus=i===3,van=i===2
      marker.slot=(traffic.agents.length>level+i?level:0)+i
      marker.bus=bus
      marker.body=[0x912c23,0xc6cace,0x155fae,0xa4251a,0x1159aa][i]
      const angles=[.74,1.63,2.62,-.36,-1.21,.1,1.1,1.6,-2.27,-1.01]
      const c=Math.cos(angles[j]),s=Math.sin(angles[j])
      const d=(bus?12.5:van?6.82:5.81)*([.96,1,1.03,.92,1,.75,.586,2.8,1,.716][j]??1)
      const a=d*(c*dx-s*dz),b=d*(c*dz+s*dx)
      const alt=(bus?1.99:1.526)+([1,3,4,8].includes(j)?(j===4||j===8?d*.47:1.05):0)
      const height=surface(x+a,z+b)+alt
      const target=y+(bus?1.71:van?1.21:.832)
      drone.set({x:x+a,y:height,z:z+b,heading:Math.atan2(-a,b)*180/Math.PI,pitch:Math.atan2(target-height,d)*180/Math.PI})
      return {slot:marker.slot,rise,bank,x,z}
    }
  },[+HOUR,WEATHER,+SCALE,+TIME,+FOV,+ROAD,+AT,+SIDE])
  let first=true
  for(const id of choices.length?choices:[0,1,2,3]){
    for(const angle of [...TURN].map(Number)){
      const placement=await page.evaluate(args=>window.focusCar(args),[id,angle,+LEVEL])
      if(first){
        console.log(placement)
        await page.waitForTimeout(1420)
        await page.waitForFunction(()=>!window.mirage.city.streaming)
        first=false
      }
      const code=LABEL+'-'+id+angle
      await shot(code,+WAIT)
      const desc=await page.evaluate(slot=>{
        const {traffic,renderer,budget}=window.mirage
        const item=traffic.agents[slot].mesh
        return [item.name,item.geometry.index.count/3,item.visible,budget.triangles,renderer.getContext().getError()]
      },placement.slot)
      console.log(code,desc)
      assert.ok(desc[2]&&desc[4]===0)
      if(+MS)console.log(await page.evaluate(sampleColor,+MS))
    }
  }
})
